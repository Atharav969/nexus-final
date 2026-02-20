"use client";

import { motion } from "framer-motion";

type ProgressRingProps = {
  value: number;
  label: string;
};

export function ProgressRing({ value, label }: ProgressRingProps) {
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="relative flex h-36 w-36 items-center justify-center">
      <svg className="h-full w-full -rotate-90">
        <circle cx="72" cy="72" r={radius} stroke="rgba(148,163,184,0.22)" strokeWidth="12" fill="none" />
        <motion.circle
          cx="72"
          cy="72"
          r={radius}
          stroke="url(#ringGradient)"
          strokeWidth="12"
          strokeLinecap="round"
          fill="none"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: "easeOut" }}
          strokeDasharray={circumference}
        />
        <defs>
          <linearGradient id="ringGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7c83ff" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <p className="text-2xl font-bold">{value}%</p>
        <p className="text-xs text-slate-300">{label}</p>
      </div>
    </div>
  );
}
