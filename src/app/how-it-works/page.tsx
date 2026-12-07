"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Handshake,
  History,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageTransition, ScrollReveal } from "@/components/motion/MotionPrimitives";

const STEPS = [
  {
    number: "01",
    icon: ClipboardList,
    title: "Log a Lost or Found Report",
    description:
      "Students and campus staff submit item details, campus zone, and photographs. For found items, finders attach private ownership verification questions whose answers are hashed immediately.",
    highlights: [
      "Automatic matching alerts across Lost & Found categories",
      "Private serial digits and identifying notes stay hidden from public views",
    ],
  },
  {
    number: "02",
    icon: LockKeyhole,
    title: "Submit Ownership Verification Proof",
    description:
      "When a student spots their item, they answer the private challenge questions and upload supporting proof (receipts, device screenshots, or ID confirmation).",
    highlights: [
      "Server-side normalized answer comparison generates a match score",
      "Zero leakage of expected answers to claimants or directory visitors",
    ],
  },
  {
    number: "03",
    icon: History,
    title: "Track the Campus Custody Chain",
    description:
      "Every physical transfer—from the finder to the Campus Security Desk or Student Affairs vault—is logged with handler identity, timestamp, and signature code.",
    highlights: [
      "Clear accountability across every custodian on campus",
      "Real-time notifications whenever custody stage advances",
    ],
  },
  {
    number: "04",
    icon: Handshake,
    title: "Supervised Handover & Sign-off",
    description:
      "Once verified by an administrator, Khojx issues a one-time handover code and scheduled desk slot. Both parties confirm the return under campus supervision.",
    highlights: [
      "One-time 6-character pickup verification code",
      "Permanent closure record stored in Custody History",
    ],
  },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <PublicNavbar />

      <PageTransition className="flex-1">
        <section className="border-b border-line bg-surface py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-2 rounded-full border border-royal-100 bg-royal-50 px-3.5 py-1 text-xs font-semibold text-royal-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Campus Custody Protocol
            </span>
            <h1 className="mt-5 font-display text-4xl font-semibold tracking-tight text-navy sm:text-5xl">
              How Khojx protects ownership from report to return.
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
              Every step is designed to reunite students with their belongings without
              exposing sensitive personal details or enabling false claims.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/items">
                <Button variant="navy" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Browse Active Listings
                </Button>
              </Link>
              <Link href="/dashboard/report-lost">
                <Button variant="outline" size="lg">
                  Report Lost Item
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="space-y-6">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <ScrollReveal key={step.number} delay={idx * 0.05}>
                  <Card className="p-6 sm:p-8">
                    <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                      <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:items-start">
                        <span className="font-mono text-xs font-semibold text-royal">
                          STEP {step.number}
                        </span>
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-royal-50 text-royal">
                          <Icon className="h-6 w-6" />
                        </div>
                      </div>
                      <div className="flex-1">
                        <h2 className="font-display text-xl font-semibold text-ink">
                          {step.title}
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-ink-muted sm:text-base">
                          {step.description}
                        </p>
                        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                          {step.highlights.map((h) => (
                            <li
                              key={h}
                              className="flex items-start gap-2 rounded-xl border border-line bg-canvas/70 px-3.5 py-2.5 text-xs font-medium text-ink"
                            >
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </Card>
                </ScrollReveal>
              );
            })}
          </div>

          <div className="mt-12 rounded-3xl bg-navy p-8 text-white sm:p-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-royal-200">
                <KeyRound className="h-4 w-4" />
                Ready to get started?
              </div>
              <h3 className="mt-2 font-display text-2xl font-semibold">
                Create your campus account in 30 seconds.
              </h3>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link href="/register">
                <Button variant="primary" size="lg">
                  Create Account
                </Button>
              </Link>
              <Link href="/login">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-white/20 bg-white/5 text-white hover:bg-white/10"
                >
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </PageTransition>

      <PublicFooter />
    </div>
  );
}
