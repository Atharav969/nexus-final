"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { createUserWithEmailAndPassword, GoogleAuthProvider, signInWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { firebaseAuth } from "@/lib/firebase";

const roleDefaults = {
  student: { email: "student1@nexus.edu", password: "sumit@2435" },
  admin: { email: "admin1@nexus.edu", password: "sumit@2435" }
} as const;

type Role = keyof typeof roleDefaults;

const adminEmails = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || "admin1@nexus.edu")
  .split(",")
  .map((item) => item.trim().toLowerCase())
  .filter(Boolean);

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<Role>("student");
  const [email, setEmail] = useState<string>(roleDefaults.student.email);
  const [password, setPassword] = useState<string>(roleDefaults.student.password);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");

  const navigateToDashboard = (targetRole: Role) => {
    router.replace(`/${targetRole}`);
    if (typeof window !== "undefined") {
      window.location.href = `/${targetRole}`;
    }
  };

  const submit = async (targetRole: Role, targetEmail: string, targetPassword: string) => {
    setError(null);
    setLoading(true);
    try {
      const creds = await signInWithEmailAndPassword(firebaseAuth, targetEmail, targetPassword);
      const signedInEmail = (creds.user.email || "").toLowerCase();
      const inferredRole: Role = adminEmails.includes(signedInEmail) ? "admin" : "student";

      if (inferredRole !== targetRole) {
        throw new Error(`This account belongs to ${inferredRole}. Please choose the correct role.`);
      }

      navigateToDashboard(targetRole);
    } catch (err) {
      setError((err as Error).message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const registerWithEmail = async () => {
    setError(null);
    setLoading(true);
    try {
      const email = registerEmail.trim().toLowerCase();
      if (!email || !registerPassword) throw new Error("Enter email and password to register.");
      if (adminEmails.includes(email)) throw new Error("Admin email cannot be registered from student panel.");
      await createUserWithEmailAndPassword(firebaseAuth, email, registerPassword);
      navigateToDashboard("student");
    } catch (err) {
      setError((err as Error).message || "Student registration failed");
    } finally {
      setLoading(false);
    }
  };

  const registerWithGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const creds = await signInWithPopup(firebaseAuth, provider);
      const signedInEmail = (creds.user.email || "").toLowerCase();
      if (!signedInEmail) throw new Error("Google account email not found.");
      if (adminEmails.includes(signedInEmail)) throw new Error("Admin email cannot be registered from student panel.");
      navigateToDashboard("student");
    } catch (err) {
      setError((err as Error).message || "Google registration failed");
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await submit(role, email, password);
  };

  return (
    <main className="relative mx-auto flex min-h-screen w-full max-w-6xl items-center px-6 py-10">
      <div className="orb left-6 top-6 bg-indigo-500" />
      <div className="orb bottom-8 right-8 bg-cyan-400" />
      <motion.section initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="grid w-full gap-8 md:grid-cols-[1.25fr_0.9fr]">
        <div className="glass rounded-3xl p-8">
          <p className="text-xs uppercase tracking-[0.28em] text-cyan-200">Smart Student Onboarding Agent</p>
          <h1 className="mt-4 font-[var(--font-sora)] text-5xl font-semibold leading-tight">NEXUS</h1>
          <p className="mt-6 max-w-xl text-slate-300">
            AI-driven unified onboarding platform for engineering students with chatbot guidance, reminders, OCR-ready docs,
            and admin intervention workflows.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {["Unified 4-stage journey", "AI assistance + reminders", "Admin risk analytics"].map((item) => (
              <div key={item} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-200">
                {item}
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={onSubmit} className="glass rounded-3xl p-6">
          <h2 className="font-[var(--font-sora)] text-2xl font-semibold">Firebase Sign in</h2>
          <p className="mb-5 mt-2 text-sm text-slate-300">Sign in with Firebase email/password for Student or Admin role.</p>

          <div className="mb-4 grid grid-cols-2 gap-2">
            <Button type="button" disabled={loading} onClick={() => submit("student", roleDefaults.student.email, roleDefaults.student.password)} className="w-full">
              Student
            </Button>
            <Button type="button" disabled={loading} onClick={() => submit("admin", roleDefaults.admin.email, roleDefaults.admin.password)} variant="outline" className="w-full">
              Admin
            </Button>
          </div>

          <label className="mb-2 block text-xs uppercase tracking-wide text-slate-400">Role selection</label>
          <select
            value={role}
            onChange={(e) => {
              const selected = e.target.value as Role;
              setRole(selected);
              setEmail(roleDefaults[selected].email);
              setPassword(roleDefaults[selected].password);
            }}
            className="mb-4 w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2"
          >
            <option value="student" className="bg-slate-900">student</option>
            <option value="admin" className="bg-slate-900">admin</option>
          </select>

          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="mb-3 w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2" required />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="mb-4 w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2" required />

          {error ? <p className="mb-3 text-sm text-rose-300">{error}</p> : null}

          <Button disabled={loading} className="w-full">{loading ? "Please wait..." : "Continue to platform"}</Button>
          <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-3">
            <p className="mb-2 text-sm font-medium text-cyan-100">Student Register</p>
            <input
              type="email"
              value={registerEmail}
              onChange={(e) => setRegisterEmail(e.target.value)}
              placeholder="Student email"
              className="mb-2 w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2"
            />
            <input
              type="password"
              value={registerPassword}
              onChange={(e) => setRegisterPassword(e.target.value)}
              placeholder="Create password"
              className="mb-2 w-full rounded-xl border border-white/20 bg-white/5 px-3 py-2"
            />
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" disabled={loading} onClick={registerWithEmail}>
                Register Email
              </Button>
              <Button type="button" variant="outline" disabled={loading} onClick={registerWithGoogle}>
                Register Google
              </Button>
            </div>
          </div>
          <p className="mt-4 text-xs text-slate-400">Student: student1@nexus.edu / sumit@2435</p>
          <p className="text-xs text-slate-400">Admin: admin1@nexus.edu / sumit@2435</p>
        </form>
      </motion.section>
    </main>
  );
}
