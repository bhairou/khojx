"use client";

import * as React from "react";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Filter, PackageSearch, RotateCcw, Search, Sparkles } from "lucide-react";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { ItemCard } from "@/components/items/ItemCard";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ItemCardSkeleton } from "@/components/ui/Skeleton";
import { StaggerContainer, StaggerItem } from "@/components/motion/MotionPrimitives";
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from "@/lib/constants";
import type { PublicItemDTO } from "@/lib/serializers";

function BrowseItemsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [q, setQ] = React.useState(searchParams.get("q") ?? "");
  const [type, setType] = React.useState(searchParams.get("type") ?? "all");
  const [category, setCategory] = React.useState(searchParams.get("category") ?? "all");
  const [location, setLocation] = React.useState(searchParams.get("location") ?? "all");
  const [status, setStatus] = React.useState(searchParams.get("status") ?? "all");
  const [sort, setSort] = React.useState(searchParams.get("sort") ?? "newest");
  const [semantic, setSemantic] = React.useState(searchParams.get("semantic") === "true");

  const [items, setItems] = React.useState<PublicItemDTO[]>([]);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(true);

  const loadItems = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (semantic && q.trim()) params.set("semantic", "true");
      if (type !== "all") params.set("type", type);
      if (category !== "all") params.set("category", category);
      if (location !== "all") params.set("location", location);
      if (status !== "all") params.set("status", status);
      if (sort !== "newest") params.set("sort", sort);

      const res = await fetch(`/api/items?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      setItems(data.items ?? []);
      setTotal(data.pagination?.total ?? 0);
    } catch {
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [q, semantic, type, category, location, status, sort]);

  React.useEffect(() => {
    loadItems();
  }, [loadItems]);

  const resetFilters = () => {
    setQ("");
    setType("all");
    setCategory("all");
    setLocation("all");
    setStatus("all");
    setSort("newest");
    router.replace("/items");
  };

  return (
    <main className="flex-1">
      <div className="border-b border-navy/10 bg-navy text-white">
        <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-royal-200">
                Campus Directory
              </p>
              <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                Browse Lost &amp; Found Items
              </h1>
              <p className="mt-1.5 text-sm text-slate-300">
                Filter active campus reports by category, zone, and recovery status.
              </p>
            </div>
            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-white tabular-nums">
              {loading ? "Loading..." : `${total} ${total === 1 ? "item" : "items"} found`}
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Filter Bar */}
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
        <div className="grid gap-3 md:grid-cols-6">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search title, color, brand, zone..."
              className="h-10 w-full rounded-xl border border-line bg-canvas pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:border-royal focus:bg-surface focus:outline-none"
            />
          </div>

          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            aria-label="Filter by type"
            className="h-10 rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-royal focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value="lost">Lost Only</option>
            <option value="found">Found Only</option>
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="h-10 rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-royal focus:outline-none"
          >
            <option value="all">All Categories</option>
            {ITEM_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            aria-label="Filter by campus zone"
            className="h-10 rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-royal focus:outline-none"
          >
            <option value="all">All Campus Zones</option>
            {CAMPUS_LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort items"
              className="h-10 flex-1 rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-royal focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
            <button
              type="button"
              onClick={resetFilters}
              title="Reset filters"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-canvas text-ink-muted hover:text-ink"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
              <Filter className="h-3.5 w-3.5" />
              Status:
            </span>
            {[
              { value: "all", label: "All Statuses" },
              { value: "open", label: "Open" },
              { value: "claim_pending", label: "Claim Pending" },
              { value: "verified", label: "Verified" },
              { value: "handed_over", label: "Returned" },
            ].map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setStatus(s.value)}
                className={`relative rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  status === s.value
                    ? "text-white"
                    : "bg-canvas text-ink-muted hover:text-ink"
                }`}
              >
                {status === s.value && (
                  <motion.span
                    layoutId="items-status-pill"
                    transition={{ type: "spring", stiffness: 440, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-navy"
                  />
                )}
                <span className="relative z-10">{s.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSemantic((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              semantic
                ? "border-royal-200 bg-royal-50 text-royal-700"
                : "border-line bg-canvas text-ink-muted hover:text-ink"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Semantic Search {semantic ? "On" : "Off"}
          </button>
        </div>
      </div>

      {/* Results Grid */}
      <div className="mt-8">
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <ItemCardSkeleton key={idx} />
            ))}
          </div>
        ) : items.length > 0 ? (
          <StaggerContainer className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <StaggerItem key={item._id}>
                <ItemCard item={item} />
              </StaggerItem>
            ))}
          </StaggerContainer>
        ) : (
          <EmptyState
            icon={<PackageSearch className="h-5 w-5" />}
            title="No matching items found"
            description="Try clearing your search filters or report the item so our campus network can watch for it."
            action={
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Reset all filters
              </Button>
            }
          />
        )}
      </div>
      </div>
    </main>
  );
}

export default function BrowseItemsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <PublicNavbar />
      <Suspense
        fallback={
          <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ItemCardSkeleton key={idx} />
              ))}
            </div>
          </main>
        }
      >
        <BrowseItemsContent />
      </Suspense>
      <PublicFooter />
    </div>
  );
}
