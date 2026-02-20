import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { readFileSync } from "node:fs";

type ServiceAccountShape = {
  project_id?: string;
  client_email?: string;
  private_key?: string;
};

function normalizePrivateKey(value?: string) {
  if (!value) return "";
  const trimmed = value.trim().replace(/^"|"$/g, "").replace(/^'|'$/g, "");
  const normalized = trimmed.replace(/\\n/g, "\n");

  if (normalized.includes("-----BEGIN PRIVATE KEY-----")) return normalized;
  if (normalized.includes("BEGIN PRIVATE KEY-----")) {
    return `-----${normalized}`;
  }

  return normalized;
}

function resolveServiceAccount() {
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (serviceAccountJson) {
    const parsed = JSON.parse(serviceAccountJson) as ServiceAccountShape;
    return {
      projectId: parsed.project_id || process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      clientEmail: parsed.client_email || "",
      privateKey: normalizePrivateKey(parsed.private_key)
    };
  }

  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (serviceAccountPath) {
    const parsed = JSON.parse(readFileSync(serviceAccountPath, "utf8")) as ServiceAccountShape;
    return {
      projectId: parsed.project_id || process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      clientEmail: parsed.client_email || "",
      privateKey: normalizePrivateKey(parsed.private_key)
    };
  }

  return {
    projectId: process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL || "",
    privateKey: normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY)
  };
}

const init = () => {
  if (getApps().length) return;

  const { projectId, clientEmail, privateKey } = resolveServiceAccount();

  if (projectId && clientEmail && privateKey) {
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey })
    });
    return;
  }

  throw new Error(
    "Missing Firebase Admin credentials. Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_CLIENT_EMAIL/FIREBASE_PRIVATE_KEY"
  );
};

export const adminAuth = () => {
  init();
  return getAuth();
};

export const adminDb = () => {
  init();
  return getFirestore();
};
