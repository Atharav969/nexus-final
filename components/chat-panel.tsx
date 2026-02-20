"use client";

import { FormEvent, useState } from "react";
import { motion } from "framer-motion";
import { Send } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { Button } from "@/components/ui/button";

type Msg = { id: string; role: "assistant" | "student"; text: string };

type ChatPanelProps = {
  chat: Msg[];
  onSend: (text: string) => Promise<void>;
};

export function ChatPanel({ chat, onSend }: ChatPanelProps) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    await onSend(text.trim());
    setText("");
    setSending(false);
  };

  return (
    <Panel className="flex h-[420px] flex-col">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-indigo-200">AI Assistant</h3>
      <div className="mb-3 flex-1 space-y-2 overflow-y-auto pr-1">
        {chat.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, x: item.role === "assistant" ? -8 : 8 }}
            animate={{ opacity: 1, x: 0 }}
            className={`max-w-[92%] rounded-xl px-3 py-2 text-sm ${
              item.role === "assistant" ? "bg-indigo-500/20 text-indigo-100" : "ml-auto bg-cyan-400/20 text-cyan-50"
            }`}
          >
            {item.text}
          </motion.div>
        ))}
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask Nexus assistant..."
          className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-cyan-300/70"
        />
        <Button disabled={sending} className="px-3">
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </Panel>
  );
}
