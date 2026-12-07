"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CheckCircle2, GraduationCap, LockKeyhole, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { PageTransition } from "@/components/motion/MotionPrimitives";

export function PortalRoleTabs({
  value,
  onChange,
  layoutPrefix,
}: {
  value: "student" | "staff";
  onChange: (next: "student" | "staff") => void;
  layoutPrefix: string;
}) {
  return (
    <div
      role="tablist"
      aria-label="Account Portal"
      className="mb-6 grid grid-cols-2 rounded-xl border border-line bg-canvas p-1"
    >
      {[
        { id: "student" as const, label: "Student", icon: GraduationCap },
        { id: "staff" as const, label: "Campus Staff", icon: ShieldCheck },
      ].map((tab) => {
        const Icon = tab.icon;
        const active = value === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`relative flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
              active ? "text-white" : "text-ink-muted hover:text-ink"
            }`}
          >
            {active && (
              <motion.span
                layoutId={`auth-role-pill-${layoutPrefix}`}
                transition={{ type: "spring", stiffness: 440, damping: 34 }}
                className={`absolute inset-0 rounded-lg shadow-xs ${
                  tab.id === "staff" ? "bg-navy" : "bg-royal"
                }`}
              />
            )}
            <Icon className="relative z-10 h-3.5 w-3.5" />
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function AuthSplitLayout({
  children,
  topRightLink,
}: {
  children: React.ReactNode;
  topRightLink: { href: string; label: string };
}) {
  return (
    <div className="min-h-screen bg-canvas grid lg:grid-cols-12">
      {/* Left Midnight Navy Editorial Panel */}
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-navy p-10 text-white relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 opacity-20 [background-image:linear-gradient(to_right,rgba(255,255,255,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:36px_36px]" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-royal/30 blur-3xl" />

        <div className="relative z-10">
          <Logo dark />
        </div>

        <div className="relative z-10 space-y-6 my-auto">
          <span className="inline-flex items-center gap-2 rounded-full border border-royal-400/30 bg-royal/20 px-3 py-1 text-xs font-semibold text-royal-100">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Campus Custody Network
          </span>
          <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight">
            Report it. Find it. Claim it with proof. Hand it over on the record.
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Every lost and found report is protected by private ownership verification
            and an auditable campus custody ledger.
          </p>

          <div className="space-y-3 pt-2">
            {[
              {
                icon: LockKeyhole,
                color: "text-royal-200",
                text: "Private verification answers are hashed and never shown publicly",
              },
              {
                icon: CheckCircle2,
                color: "text-emerald-400",
                text: "Supervised desk handovers with one-time pickup verification codes",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.text}
                  className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5 text-xs text-slate-200"
                >
                  <Icon className={`h-4 w-4 shrink-0 mt-0.5 ${item.color}`} />
                  <span>{item.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          Protected by HTTP-only JWT authentication &amp; bcrypt hashing
        </p>
      </aside>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 flex flex-col justify-between p-4 sm:p-8">
        <div className="mx-auto w-full max-w-xl flex items-center justify-between">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="hidden lg:block" />
          <Link
            href={topRightLink.href}
            className="text-sm font-medium text-ink-muted hover:text-royal transition-colors"
          >
            {topRightLink.label}
          </Link>
        </div>

        <PageTransition className="my-8 flex items-center justify-center">
          {children}
        </PageTransition>

        <div className="mx-auto flex items-center gap-2 text-xs text-ink-muted lg:hidden">
          <ShieldCheck className="h-4 w-4 text-royal" />
          <span>HTTP-only JWT authentication &amp; bcrypt hashing</span>
        </div>
        <div className="hidden lg:block" />
      </div>
    </div>
  );
}
