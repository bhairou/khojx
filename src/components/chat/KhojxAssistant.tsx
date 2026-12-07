"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Bot,
  MessageSquareText,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type { PublicItemDTO } from "@/lib/serializers";

interface ChatAction {
  label: string;
  href: string;
}

interface MatchedPreview extends PublicItemDTO {
  semanticScore?: number;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  steps?: string[];
  actions?: ChatAction[];
  matchedItems?: MatchedPreview[];
}

const STARTER_PROMPTS = [
  "How do I report a lost item?",
  "How do I report a found item?",
  "How does ownership verification work?",
  "Check my active claims & handover status",
];

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  text: "Hi! I'm Khojx AI Guide. Ask me anything — I'll guide you step by step or search live campus items for you.",
  steps: [
    "Ask how to report a lost or found item.",
    "Ask about ownership verification or supervised handover codes.",
    "Describe a lost belonging (e.g., 'Black backpack near library') to find live matches.",
  ],
};

export function KhojxAssistant() {
  const [open, setOpen] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const scrollRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, open]);

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: query,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput("");
    setSending(true);

    try {
      const history = messages
        .filter((m) => m.id !== "welcome")
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: query, history }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to get response");
      }

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.reply || "Here is how I can help:",
        steps: Array.isArray(data.steps) ? data.steps : [],
        actions: Array.isArray(data.actions) ? data.actions : [],
        matchedItems: Array.isArray(data.matchedItems) ? data.matchedItems : [],
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: "Sorry, I ran into a temporary issue. Please try asking again in a moment.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  const resetChat = () => {
    setMessages([INITIAL_MESSAGE]);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Khojx AI Support Chatbot"
            className="mb-3 flex h-[540px] max-h-[78vh] w-[calc(100vw-2rem)] sm:w-[400px] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-modal"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-navy px-4 py-3.5 text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-royal text-white shadow-xs">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-semibold leading-tight">
                    Khojx AI Guide
                  </h2>
                  <p className="text-[11px] text-slate-300">
                    Step-by-step campus support
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={resetChat}
                  title="Reset conversation"
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI assistant"
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages Area */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto bg-canvas/60 px-4 py-4 space-y-4"
            >
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "bg-royal text-white rounded-br-sm"
                        : "border border-line bg-surface text-ink rounded-bl-sm shadow-xs"
                    }`}
                  >
                    <p className="font-medium">{msg.text}</p>

                    {msg.steps && msg.steps.length > 0 && (
                      <ol className="mt-2.5 space-y-2 border-t border-line/70 pt-2.5">
                        {msg.steps.map((step, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-royal-50 text-[10px] font-bold text-royal-700">
                              {idx + 1}
                            </span>
                            <span className="text-ink-muted">{step}</span>
                          </li>
                        ))}
                      </ol>
                    )}

                    {msg.matchedItems && msg.matchedItems.length > 0 && (
                      <div className="mt-3 space-y-2 border-t border-line/70 pt-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-royal">
                          Live AI Matches
                        </p>
                        {msg.matchedItems.map((item) => (
                          <Link
                            key={item._id}
                            href={`/items/${item._id}`}
                            onClick={() => setOpen(false)}
                            className="flex items-center justify-between gap-2 rounded-xl border border-line bg-canvas/70 p-2.5 hover:border-royal-200 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <Badge tone={item.type === "lost" ? "lost" : "found"}>
                                  {item.type}
                                </Badge>
                                {typeof item.semanticScore === "number" && (
                                  <span className="font-mono text-[10px] font-semibold text-royal">
                                    {item.semanticScore}%
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 truncate text-xs font-semibold text-ink">
                                {item.title}
                              </p>
                              <p className="truncate text-[10px] text-ink-muted">
                                {item.location}
                              </p>
                            </div>
                            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-royal" />
                          </Link>
                        ))}
                      </div>
                    )}

                    {msg.actions && msg.actions.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line/70 pt-2.5">
                        {msg.actions.map((act) => (
                          <Link
                            key={act.href + act.label}
                            href={act.href}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1 rounded-lg border border-royal-100 bg-royal-50 px-2.5 py-1 text-[11px] font-semibold text-royal-700 hover:bg-royal-100 transition-colors"
                          >
                            {act.label}
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}

              {sending && (
                <div className="flex justify-start">
                  <div className="flex items-center gap-1.5 rounded-2xl border border-line bg-surface px-3.5 py-2.5 shadow-xs">
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        animate={{ y: [0, -4, 0] }}
                        transition={{
                          duration: 0.6,
                          repeat: Infinity,
                          delay: dot * 0.14,
                        }}
                        className="h-1.5 w-1.5 rounded-full bg-royal"
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Quick prompts on fresh conversation */}
              {messages.length <= 1 && !sending && (
                <div className="pt-1">
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                    Quick Questions
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className="rounded-xl border border-line bg-surface px-2.5 py-1.5 text-left text-[11px] font-medium text-ink hover:border-royal-200 hover:bg-royal-50/60 transition-colors"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-t border-line bg-surface p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a question..."
                className="h-10 flex-1 rounded-xl border border-line bg-canvas px-3 text-xs text-ink placeholder:text-ink-subtle focus:border-royal focus:bg-surface focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-royal text-white shadow-xs transition-colors hover:bg-royal-600 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Toggle Button */}
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileHover={{ y: -2, scale: 1.02 }}
        whileTap={{ scale: 0.96 }}
        aria-label={open ? "Close Khojx AI Guide" : "Open Khojx AI Guide"}
        className="inline-flex items-center gap-2.5 rounded-full border border-navy/10 bg-navy px-4 py-3 text-xs font-semibold text-white shadow-card-hover transition-colors hover:bg-navy-800 cursor-pointer"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-royal text-white">
          {open ? (
            <X className="h-3.5 w-3.5" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
        </span>
        <span className="hidden sm:inline">
          {open ? "Close Guide" : "Ask Khojx AI"}
        </span>
        {!open && (
          <MessageSquareText className="h-3.5 w-3.5 text-royal-200 sm:hidden" />
        )}
      </motion.button>
    </div>
  );
}
