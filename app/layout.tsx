import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Space_Grotesk, Sora } from "next/font/google";
import "./globals.css";

const space = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" });
const sora = Sora({ subsets: ["latin"], variable: "--font-sora" });

export const metadata: Metadata = {
  title: "NEXUS | Smart Student Onboarding Agent",
  description: "Premium AI-powered onboarding SaaS demo for engineering colleges"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${space.variable} ${sora.variable} min-h-screen bg-ink antialiased`}>{children}</body>
    </html>
  );
}
