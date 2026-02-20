"use client";

import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { cn } from "@/lib/utils";

type TimelineProps = {
  steps: string[];
  currentStep: number;
};

export function Timeline({ steps, currentStep }: TimelineProps) {
  return (
    <Panel className="relative overflow-hidden">
      <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-cyan-200">Onboarding Engine</h3>
      <div className="grid gap-3">
        {steps.map((step, idx) => {
          const active = idx + 1 <= currentStep;
          return (
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.03 }}
              className={cn(
                "flex items-center gap-3 rounded-xl border p-3",
                active ? "border-cyan-300/45 bg-cyan-300/10" : "border-white/10 bg-white/5"
              )}
            >
              <CheckCircle2 className={cn("h-4 w-4", active ? "text-cyan-300" : "text-slate-500")} />
              <span className="text-sm">{idx + 1}. {step}</span>
            </motion.div>
          );
        })}
      </div>
    </Panel>
  );
}
