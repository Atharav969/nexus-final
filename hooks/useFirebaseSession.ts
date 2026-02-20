"use client";

import { onAuthStateChanged, signOut } from "firebase/auth";
import { useEffect, useState } from "react";
import { firebaseAuth } from "@/lib/firebase";

type Session = {
  uid: string;
  email: string;
  token: string;
  role: "student" | "admin";
};

const adminEmails = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || "admin1@nexus.edu")
  .split(",")
  .map((item) => item.trim().toLowerCase())
  .filter(Boolean);

const resolveRole = (email: string) => (adminEmails.includes((email || "").toLowerCase()) ? "admin" : "student");

export function useFirebaseSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(firebaseAuth, async (user) => {
      if (!user || !user.email) {
        setSession(null);
        setLoading(false);
        return;
      }

      const token = await user.getIdToken();
      setSession({
        uid: user.uid,
        email: user.email,
        token,
        role: resolveRole(user.email)
      });
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const logout = async () => {
    await signOut(firebaseAuth);
    setSession(null);
  };

  return { session, loading, logout };
}
