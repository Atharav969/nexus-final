import { NextRequest } from "next/server";
import { adminAuth } from "./firebase-admin";

const adminEmails = (process.env.ADMIN_EMAILS || process.env.NEXT_PUBLIC_ADMIN_EMAILS || "admin1@nexus.edu")
  .split(",")
  .map((v) => v.trim().toLowerCase())
  .filter(Boolean);

export type UserContext = {
  uid: string;
  email: string;
  role: "student" | "admin";
};

export async function getUserFromRequest(req: NextRequest): Promise<UserContext> {
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) throw new Error("Missing bearer token");

  const decoded = await adminAuth().verifyIdToken(token);
  const email = (decoded.email || "").toLowerCase();
  const role: "student" | "admin" = adminEmails.includes(email) ? "admin" : "student";

  return {
    uid: decoded.uid,
    email,
    role
  };
}

export function jsonError(message: string, status = 400) {
  return new Response(JSON.stringify({ message }), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

export function jsonOk(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}
