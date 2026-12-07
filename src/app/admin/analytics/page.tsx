"use client";

import * as React from "react";
import { BarChart3, MapPin, Package, TrendingUp } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { AnimatedBar } from "@/components/motion/MotionPrimitives";
import { ITEM_STATUS_LABELS } from "@/lib/constants";

interface AnalyticsPayload {
  stats: {
    totalUsers: number;
    totalItems: number;
    totalLost: number;
    totalFound: number;
    totalRecovered: number;
    recoveryRate: number;
    pendingClaimsCount: number;
    completedHandoversCount: number;
    custodyTotal: number;
  };
  analytics: {
    categories: Array<{ label: string; count: number }>;
    locations: Array<{ label: string; count: number }>;
    statuses: Array<{ label: string; count: number }>;
  };
}

export default function ReportsAndAnalyticsPage() {
  const [data, setData] = React.useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const maxCat = Math.max(
    1,
    ...(data?.analytics.categories.map((c) => c.count) ?? [1])
  );
  const maxLoc = Math.max(
    1,
    ...(data?.analytics.locations.map((l) => l.count) ?? [1])
  );

  return (
    <DashboardShell
      mode="admin"
      title="Reports & Analytics"
      subtitle="Live MongoDB aggregations across campus zones, categories, and recovery performance."
    >
      {loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card padding="sm" className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">Recovery Efficiency</p>
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-navy tabular-nums">
                {data?.stats.recoveryRate ?? 0}%
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {data?.stats.totalRecovered ?? 0} of {data?.stats.totalItems ?? 0} items
                returned
              </p>
            </Card>

            <Card padding="sm" className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">Lost vs. Found Split</p>
                <Package className="h-4 w-4 text-royal" />
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-navy tabular-nums">
                {data?.stats.totalLost ?? 0} / {data?.stats.totalFound ?? 0}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Lost alerts vs. Found intake reports
              </p>
            </Card>

            <Card padding="sm" className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">Custody Audit Volume</p>
                <BarChart3 className="h-4 w-4 text-royal" />
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-navy tabular-nums">
                {data?.stats.custodyTotal ?? 0}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Verified custody ledger events
              </p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h2 className="font-display text-lg font-semibold text-ink mb-4">
                Volume by Category
              </h2>
              {data?.analytics.categories.length ? (
                <div className="space-y-3.5">
                  {data.analytics.categories.map((cat) => (
                    <div key={cat.label}>
                      <div className="flex justify-between text-xs font-medium mb-1.5">
                        <span className="text-ink">{cat.label}</span>
                        <span className="font-mono text-ink-muted">{cat.count}</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-canvas overflow-hidden">
                        <AnimatedBar percent={(cat.count / maxCat) * 100} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-ink-muted">No category data recorded yet.</p>
              )}
            </Card>

            <Card>
              <div className="flex items-center gap-2 mb-4">
                <MapPin className="h-4 w-4 text-royal" />
                <h2 className="font-display text-lg font-semibold text-ink">
                  Top Campus Hotspots
                </h2>
              </div>
              {data?.analytics.locations.length ? (
                <div className="space-y-3.5">
                  {data.analytics.locations.map((loc) => (
                    <div key={loc.label}>
                      <div className="flex justify-between text-xs font-medium mb-1.5">
                        <span className="text-ink">{loc.label}</span>
                        <span className="font-mono text-ink-muted">{loc.count}</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-canvas overflow-hidden">
                        <AnimatedBar percent={(loc.count / maxLoc) * 100} className="bg-navy" delay={0.15} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-ink-muted">No campus hotspot data yet.</p>
              )}
            </Card>
          </div>

          <Card>
            <h2 className="font-display text-lg font-semibold text-ink mb-4">
              Item Lifecycle Breakdown
            </h2>
            {data?.analytics.statuses.length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {data.analytics.statuses.map((st) => (
                  <div
                    key={st.label}
                    className="rounded-xl border border-line bg-canvas/70 p-4"
                  >
                    <p className="text-xs font-medium text-ink-muted">
                      {ITEM_STATUS_LABELS[st.label] || st.label}
                    </p>
                    <p className="mt-1 font-display text-2xl font-semibold text-navy tabular-nums">
                      {st.count}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-ink-muted">
                Status breakdown will populate once items are logged.
              </p>
            )}
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
