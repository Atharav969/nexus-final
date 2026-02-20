import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "outline";
};

export function Button({ className, variant = "primary", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "rounded-xl px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-cyan-300/70 disabled:opacity-50",
        variant === "primary" && "bg-gradient-to-r from-indigo-500 to-cyan-400 text-white shadow-glow hover:scale-[1.02]",
        variant === "ghost" && "bg-transparent text-slate-200 hover:bg-white/10",
        variant === "outline" && "border border-white/20 bg-white/5 text-slate-100 hover:bg-white/10",
        className
      )}
      {...props}
    />
  );
}
