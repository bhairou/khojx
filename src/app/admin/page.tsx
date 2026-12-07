"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Handshake,
  Package,
  ShieldCheck,
  Users,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, getClaimStatusTone, getItemStatusTone } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { AnimatedCounter } from "@/components/motion/MotionPrimitives";
import { CLAIM_STATUS_LABELS, ITEM_STATUS_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { PublicItemDTO } from "@/lib/serializers";

interface AdminOverview {
  stats: {
    totalUsers: number;
    totalItems: number;
    totalLost: number;
    totalFound: number;
    totalRecovered: number;
    recoveryRate: number;
    pendingClaimsCount: number;
    scheduledHandoversCount: number;
    completedHandoversCount: number;
    custodyTotal: number;
  };
  recentItems: PublicItemDTO[];
  recentClaims: Array<{
    _id: string;
    status: string;
    matchScore: number;
    createdAt: string;
    itemId: PublicItemDTO;
    claimant?: { name: string; email?: string };
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = React.useState<AdminOverview | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      mode="admin"
      title="Admin Command Center"
      subtitle="Monitor campus recovery volume, verify ownership claims, and supervise handovers."
      actions={
        <>
          <Link href="/admin/verifications">
            <Button variant="primary" size="sm" leftIcon={<CheckCircle2 className="h-4 w-4" />}>
              Verification Queue
            </Button>
          </Link>
          <Link href="/admin/analytics">
            <Button variant="outline" size="sm" leftIcon={<BarChart3 className="h-4 w-4" />}>
              Analytics
            </Button>
          </Link>
        </>
      }
    >
      {loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card padding="sm" className="p-5 border-t-2 border-t-royal">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">Total Campus Items</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-royal-50 text-royal">
                  <Package className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-navy tabular-nums">
                <AnimatedCounter value={data?.stats.totalItems ?? 0} />
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {data?.stats.totalLost ?? 0} lost · {data?.stats.totalFound ?? 0} found
              </p>
            </Card>

            <Card padding="sm" className="p-5 border-t-2 border-t-amber-500">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">Pending Verifications</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <ClipboardCheck className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-navy tabular-nums">
                <AnimatedCounter value={data?.stats.pendingClaimsCount ?? 0} />
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Claims awaiting admin decision
              </p>
            </Card>

            <Card padding="sm" className="p-5 border-t-2 border-t-sky-500">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">Scheduled Handovers</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <Handshake className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-navy tabular-nums">
                <AnimatedCounter value={data?.stats.scheduledHandoversCount ?? 0} />
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {data?.stats.completedHandoversCount ?? 0} completed handovers
              </p>
            </Card>

            <Card padding="sm" className="p-5 border-t-2 border-t-emerald-500">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">Registered Members</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Users className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-navy tabular-nums">
                <AnimatedCounter value={data?.stats.totalUsers ?? 0} />
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {data?.stats.recoveryRate ?? 0}% overall recovery rate
              </p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold text-ink">
                    Recent Ownership Claims
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Latest verification submissions requiring action
                  </p>
                </div>
                <Link href="/admin/claims">
                  <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                    Manage all
                  </Button>
                </Link>
              </div>

              {data?.recentClaims && data.recentClaims.length > 0 ? (
                <div className="divide-y divide-line">
                  {data.recentClaims.map((c) => (
                    <div
                      key={c._id}
                      className="flex items-center justify-between gap-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {c.itemId?.title || "Item"}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {c.claimant?.name || "Student"} · Match {c.matchScore}% ·{" "}
                          {formatDate(c.createdAt)}
                        </p>
                      </div>
                      <Badge tone={getClaimStatusTone(c.status)}>
                        {CLAIM_STATUS_LABELS[c.status] || c.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-ink-muted py-6 text-center">
                  No claims submitted yet.
                </p>
              )}
            </Card>

            <Card>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold text-ink">
                    Latest Reported Items
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Newest lost and found entries across campus
                  </p>
                </div>
                <Link href="/admin/found-items">
                  <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                    View inventory
                  </Button>
                </Link>
              </div>

              {data?.recentItems && data.recentItems.length > 0 ? (
                <div className="divide-y divide-line">
                  {data.recentItems.map((item) => (
                    <Link
                      key={item._id}
                      href={`/items/${item._id}`}
                      className="flex items-center justify-between gap-4 py-3 hover:bg-canvas/50 -mx-2 px-2 rounded-xl"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <Badge tone={item.type === "lost" ? "lost" : "found"}>
                            {item.type}
                          </Badge>
                          <p className="truncate text-sm font-semibold text-ink">
                            {item.title}
                          </p>
                        </div>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {item.location} · {formatDate(item.dateReported)}
                        </p>
                      </div>
                      <Badge tone={getItemStatusTone(item.status)}>
                        {ITEM_STATUS_LABELS[item.status] || item.status}
                      </Badge>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-ink-muted py-6 text-center">
                  No campus items logged yet.
                </p>
              )}
            </Card>
          </div>

          <Card className="bg-navy text-white border-navy flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-6 w-6 text-royal-300 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-base font-semibold">
                  Custody Integrity Summary
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  {data?.stats.custodyTotal ?? 0} total custody ledger entries recorded
                  across campus security and student affairs desks.
                </p>
              </div>
            </div>
            <Link href="/admin/handovers">
              <Button variant="primary" size="sm">
                Open Handover Desk
              </Button>
            </Link>
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
