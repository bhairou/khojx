"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Dumbbell,
  KeyRound,
  Laptop,
  LockKeyhole,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Shirt,
  Sparkles,
} from "lucide-react";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ItemCard } from "@/components/items/ItemCard";
import { ItemCardSkeleton } from "@/components/ui/Skeleton";
import {
  AnimatedCounter,
  ScrollReveal,
  StaggerContainer,
  StaggerItem,
} from "@/components/motion/MotionPrimitives";
import { CATEGORY_STYLES, ITEM_CATEGORIES } from "@/lib/constants";
import type { PublicItemDTO } from "@/lib/serializers";

interface StatsResponse {
  stats: {
    totalItems: number;
    lostCount: number;
    foundCount: number;
    recoveredCount: number;
    verifiedClaimsCount: number;
    custodyEventsCount: number;
    recoveryRate: number;
  };
  categories: Array<{ name: string; count: number }>;
  locations: Array<{ name: string; count: number }>;
  recentItems: PublicItemDTO[];
}

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Electronics: Laptop,
  "ID & Cards": CreditCard,
  "Keys & Wallets": KeyRound,
  "Bags & Accessories": Briefcase,
  "Books & Notes": BookOpen,
  Clothing: Shirt,
  "Sports & Gear": Dumbbell,
  Other: Package,
};

export default function LandingPage() {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [searchType, setSearchType] = React.useState<"all" | "lost" | "found">("all");
  const [data, setData] = React.useState<StatsResponse | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/stats", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (searchType !== "all") params.set("type", searchType);
    router.push(`/items${params.toString() ? `?${params.toString()}` : ""}`);
  };

  const categoryCountMap = new Map(
    (data?.categories ?? []).map((c) => [c.name, c.count])
  );
  const campusHotspots = data?.locations ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-navy/10 bg-navy text-white">
          <div className="pointer-events-none absolute inset-0 opacity-20 [background-image:linear-gradient(to_right,rgba(255,255,255,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.12)_1px,transparent_1px)] [background-size:42px_42px] [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_80%)]" />
          <motion.div
            animate={{ scale: [1, 1.07, 1], opacity: [0.45, 0.72, 0.45] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
            className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-royal/30 blur-3xl"
          />

          <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8 lg:pb-24">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto max-w-3xl text-center"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-royal-400/30 bg-royal/20 px-4 py-1.5 text-xs font-semibold text-royal-100">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Report it. Find it. Claim it with proof. Hand it over on the record.
              </span>

              <h1 className="mt-6 font-display text-4xl font-semibold tracking-tight text-white sm:text-6xl sm:leading-[1.06]">
                Lost something? Let&apos;s bring it back.
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Your campus community, one step closer to finding what matters — with
                verified ownership challenges and supervised custody tracking.
              </p>

              {/* Large Search Interface */}
              <form
                onSubmit={handleSearch}
                className="mx-auto mt-9 max-w-2xl rounded-2xl border border-white/15 bg-surface p-2 shadow-modal"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="flex items-center rounded-xl bg-canvas p-1 shrink-0">
                    {(["all", "lost", "found"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setSearchType(t)}
                        className={`relative rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                          searchType === t
                            ? "text-white"
                            : "text-ink-muted hover:text-ink"
                        }`}
                      >
                        {searchType === t && (
                          <motion.span
                            layoutId="hero-type-pill"
                            transition={{ type: "spring", stiffness: 440, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-navy shadow-xs"
                          />
                        )}
                        <span className="relative z-10">{t}</span>
                      </button>
                    ))}
                  </div>

                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search AirPods, student ID, library, black backpack..."
                      className="h-11 w-full bg-transparent pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    className="sm:shrink-0"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Search
                  </Button>
                </div>
              </form>

              {/* Lost and Found CTA Buttons */}
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <Link href="/dashboard/report-lost">
                  <Button
                    variant="primary"
                    size="lg"
                    className="bg-amber-500 hover:bg-amber-600 text-navy font-semibold shadow-card"
                  >
                    Report a Lost Item
                  </Button>
                </Link>
                <Link href="/dashboard/report-found">
                  <Button
                    variant="outline"
                    size="lg"
                    className="border-emerald-400/40 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25 hover:border-emerald-300/60"
                  >
                    I Found Something
                  </Button>
                </Link>
                <Link href="/items">
                  <Button
                    variant="ghost"
                    size="lg"
                    className="text-slate-200 hover:bg-white/10 hover:text-white"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Browse All Items
                  </Button>
                </Link>
              </div>
            </motion.div>

            {/* Campus Recovery Statistics (Live from MongoDB) */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto mt-14 grid max-w-5xl grid-cols-2 gap-4 lg:grid-cols-4"
            >
              {[
                {
                  label: "Total Items Logged",
                  num: data?.stats.totalItems ?? 0,
                  sub: `${data?.stats.lostCount ?? 0} lost · ${data?.stats.foundCount ?? 0} found`,
                  accent: "border-t-royal",
                  numColor: "text-royal-200",
                },
                {
                  label: "Items Recovered",
                  num: data?.stats.recoveredCount ?? 0,
                  sub: "Returned via supervised handover",
                  accent: "border-t-emerald-400",
                  numColor: "text-emerald-300",
                },
                {
                  label: "Verified Claims",
                  num: data?.stats.verifiedClaimsCount ?? 0,
                  sub: "Ownership challenge passed",
                  accent: "border-t-amber-400",
                  numColor: "text-amber-300",
                },
                {
                  label: "Custody Ledger Events",
                  num: data?.stats.custodyEventsCount ?? 0,
                  sub: `${data?.stats.recoveryRate ?? 0}% campus recovery rate`,
                  accent: "border-t-sky-400",
                  numColor: "text-sky-300",
                },
              ].map((stat, idx) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.35, delay: 0.14 + idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
                  className={`rounded-2xl border border-white/10 border-t-2 ${stat.accent} bg-white/5 p-5 text-left backdrop-blur-xs transition-colors hover:bg-white/10`}
                >
                  <p className="text-xs font-medium text-slate-300">{stat.label}</p>
                  <p className={`mt-2 font-display text-3xl font-semibold tracking-tight tabular-nums ${stat.numColor}`}>
                    {loading ? "—" : <AnimatedCounter value={stat.num} />}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{stat.sub}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Recently Reported Items */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-royal">
                  Live Campus Feed
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
                  Recently reported items
                </h2>
              </div>
              <Link href="/items">
                <Button
                  variant="outline"
                  size="sm"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  View all listings
                </Button>
              </Link>
            </div>
          </ScrollReveal>

          <div className="mt-8">
            {loading ? (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <ItemCardSkeleton key={idx} />
                ))}
              </div>
            ) : data?.recentItems && data.recentItems.length > 0 ? (
              <StaggerContainer className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {data.recentItems.map((item) => (
                  <StaggerItem key={item._id}>
                    <ItemCard item={item} />
                  </StaggerItem>
                ))}
              </StaggerContainer>
            ) : (
              <EmptyState
                icon={<Package className="h-5 w-5" />}
                title="No campus reports yet"
                description="When students or campus desks log lost or found items, they appear here in real time."
                action={
                  <div className="flex flex-wrap justify-center gap-2.5">
                    <Link href="/dashboard/report-lost">
                      <Button variant="navy" size="sm">
                        Report Lost Item
                      </Button>
                    </Link>
                    <Link href="/dashboard/report-found">
                      <Button variant="primary" size="sm">
                        Report Found Item
                      </Button>
                    </Link>
                  </div>
                }
              />
            )}
          </div>
        </section>

        {/* Popular Categories */}
        <section className="border-y border-line bg-surface py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="max-w-xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-royal">
                  Browse by Category
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
                  Popular campus categories
                </h2>
              </div>
            </ScrollReveal>

            <StaggerContainer className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {ITEM_CATEGORIES.map((category) => {
                const Icon = CATEGORY_ICONS[category] || Package;
                const count = categoryCountMap.get(category) ?? 0;
                const style = CATEGORY_STYLES[category] ?? CATEGORY_STYLES.Other;
                return (
                  <StaggerItem key={category}>
                    <Link
                      href={`/items?category=${encodeURIComponent(category)}`}
                      className={`group block rounded-2xl border border-line bg-gradient-to-br ${style.surface} p-5 transition-all hover:-translate-y-1 hover:border-line-strong hover:shadow-card`}
                    >
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl border shadow-xs transition-transform duration-200 group-hover:scale-105 ${style.iconWrap}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <p className="mt-4 font-display text-sm font-semibold text-ink">
                        {category}
                      </p>
                      <p className={`mt-1 text-xs font-medium tabular-nums ${style.iconColor}`}>
                        {count} {count === 1 ? "listing" : "listings"}
                      </p>
                    </Link>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          </div>
        </section>

        {/* Campus Hotspots */}
        <section className="border-y border-line bg-surface py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-xl">
                  <p className="text-xs font-semibold uppercase tracking-wider text-royal">
                    Explore by Location
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
                    Campus hotspots
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    Browse reports from the places where campus items are most often found or lost.
                  </p>
                </div>
                <Link href="/items">
                  <Button
                    variant="outline"
                    size="sm"
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                  >
                    Browse all reports
                  </Button>
                </Link>
              </div>
            </ScrollReveal>

            {loading ? (
              <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-20 animate-pulse rounded-2xl border border-line bg-canvas"
                  />
                ))}
              </div>
            ) : campusHotspots.length ? (
              <StaggerContainer className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {campusHotspots.map((location) => (
                  <StaggerItem key={location.name}>
                    <Link
                      href={`/items?location=${encodeURIComponent(location.name)}`}
                      className="group flex h-full items-center gap-3 rounded-2xl border border-line bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-royal/30 hover:shadow-card"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-royal-50 text-royal transition-colors group-hover:bg-royal group-hover:text-white">
                        <MapPin className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">
                          {location.name}
                        </span>
                        <span className="mt-1 block text-xs text-ink-muted">
                          {location.count} {location.count === 1 ? "report" : "reports"}
                        </span>
                      </span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-1 group-hover:text-royal" />
                    </Link>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            ) : (
              <div className="mt-8 rounded-2xl border border-dashed border-line-strong bg-white px-6 py-8 text-center">
                <MapPin className="mx-auto h-6 w-6 text-royal" />
                <p className="mt-3 font-semibold text-ink">
                  Campus hotspots will appear here
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  Once an item is reported, you can browse reports by campus location.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* How It Works */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-xl">
                <p className="text-xs font-semibold uppercase tracking-wider text-royal">
                  Structured Recovery
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
                  How Khojx verifies and returns items
                </h2>
              </div>
              <Link href="/how-it-works">
                <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Read full protocol
                </Button>
              </Link>
            </div>
          </ScrollReveal>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: "01",
                icon: Sparkles,
                title: "Report with Private Markers",
                desc: "Log lost or found belongings with campus zone, photos, and private challenge questions that are never shown publicly.",
              },
              {
                step: "02",
                icon: ClipboardCheck,
                title: "Verify Ownership Privately",
                desc: "Claimants submit challenge answers and proof. Server-side scoring assists campus admins without exposing secret details.",
              },
              {
                step: "03",
                icon: CheckCircle2,
                title: "Supervised Custody Handover",
                desc: "Every desk intake, vault transfer, and final pickup code is recorded in a tamper-evident campus custody ledger.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} className="relative overflow-hidden">
                  <span className="font-mono text-xs font-semibold text-royal">
                    STEP {item.step}
                  </span>
                  <div className="mt-4 flex h-11 w-11 items-center justify-center rounded-xl bg-royal-50 text-royal">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {item.desc}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Trust & Security */}
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
          <div className="overflow-hidden rounded-3xl bg-navy px-6 py-12 text-white shadow-card-hover sm:px-12 sm:py-16">
            <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-royal-200">
                  <LockKeyhole className="h-3.5 w-3.5" />
                  Zero-Leak Verification Architecture
                </div>
                <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                  Built for campus trust, not guesswork.
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
                  Unlike open bulletin boards where anyone can claim a valuable laptop or
                  wallet, Khojx separates public discovery from confidential ownership
                  verification and supervised desk pickup codes.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href="/register">
                    <Button variant="primary" size="md">
                      Create Campus Account
                    </Button>
                  </Link>
                  <Link href="/how-it-works">
                    <Button
                      variant="outline"
                      size="md"
                      className="border-white/20 bg-white/5 text-white hover:bg-white/10 hover:border-white/30"
                    >
                      Explore Custody Chain
                    </Button>
                  </Link>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  {
                    title: "Hashed Challenge Answers",
                    desc: "Verification answers are hashed server-side and stripped from all public endpoints.",
                  },
                  {
                    title: "Role-Based Moderation",
                    desc: "Campus administrators review claims, request additional proof, and issue pickup codes.",
                  },
                  {
                    title: "Auditable Custody Chain",
                    desc: "Track when an item moves from finder to campus security desk to verified owner.",
                  },
                  {
                    title: "One-Time Pickup Codes",
                    desc: "Supervised handovers require both campus ID verification and a unique handover code.",
                  },
                ].map((feat) => (
                  <div
                    key={feat.title}
                    className="rounded-2xl border border-white/10 bg-white/5 p-5"
                  >
                    <h3 className="font-display text-sm font-semibold text-white">
                      {feat.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                      {feat.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
