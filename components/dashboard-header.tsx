"use client";

import { motion } from "framer-motion";
import { Bell, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

type HeaderProps = {
  title: string;
  subtitle: string;
  role: string;
  onLogout: () => Promise<void>;
  onAlertsClick?: () => void;
  alertCount?: number;
};

export function DashboardHeader({ title, subtitle, role, onLogout, onAlertsClick, alertCount = 0 }: HeaderProps) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass relative flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4"
    >
      <div>
        <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Nexus Command Center</p>
        <h1 className="font-[var(--font-sora)] text-2xl font-semibold">{title}</h1>
        <p className="text-sm text-slate-300">{subtitle}</p>
      </div>
      <div className="flex items-center gap-2">
        <Badge className="capitalize">{role}</Badge>
        {onAlertsClick ? (
          <Button variant="outline" className="gap-2" onClick={onAlertsClick}>
            <Bell className="h-4 w-4" />
            Alerts
            {alertCount > 0 ? <span className="ml-1 rounded-full bg-cyan-400/25 px-2 py-0.5 text-xs">{alertCount}</span> : null}
          </Button>
        ) : null}
        <Button variant="ghost" onClick={onLogout} className="gap-2"><LogOut className="h-4 w-4" />Logout</Button>
      </div>
    </motion.header>
  );
}
