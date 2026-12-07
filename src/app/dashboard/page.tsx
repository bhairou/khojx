"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  FolderKanban,
  Package,
  Plus,
  Sparkles,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { useAuth } from "@/components/providers/AppProviders";
import { useNotifications } from "@/components/providers/NotificationProvider";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, getClaimStatusTone, getItemStatusTone } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { ItemCard } from "@/components/items/ItemCard";
import { AnimatedBar, AnimatedCounter } from "@/components/motion/MotionPrimitives";
import { CLAIM_STATUS_LABELS, CUSTODY_STAGE_LABELS, ITEM_STATUS_LABELS } from "@/lib/constants";
import { formatDate, formatRelativeTime } from "@/lib/utils";
import type { PublicItemDTO } from "@/lib/serializers";

interface DashboardPayload {
  stats: {
    totalReports: number;
    lostReports: number;
    foundReports: number;
    activeClaims: number;
    recoveredCount: number;
    recoveryProgress: number;
    unreadNotifications: number;
  };
  myReports: PublicItemDTO[];
  myClaims: Array<{
    _id: string;
    status: string;
    matchScore: number;
    createdAt: string;
    itemId: PublicItemDTO | string;
  }>;
  potentialMatches: PublicItemDTO[];
  recentActivities: Array<{
    _id: string;
    stage: string;
    fromParty: string;
    toParty: string;
    location: string;
    timestamp: string;
    itemTitle?: string;
  }>;
  notifications: Array<{
    _id: string;
    title: string;
    message: string;
    isRead: boolean;
    link?: string;
    createdAt: string;
  }>;
}

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const { notifications: liveNotifications, unreadCount: liveUnread } = useNotifications();
  const [data, setData] = React.useState<DashboardPayload | null>(null);
  const [loading, setLoading] = React.useState(true);

  const displayedNotifications =
    liveNotifications.length > 0 ? liveNotifications : data?.notifications ?? [];

  React.useEffect(() => {
    fetch("/api/dashboard", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      mode="student"
      title={`Welcome back${user?.name ? `, ${user.name.split(" ")[0]}` : ""}`}
      subtitle="Track your lost & found reports, ownership verifications, and supervised handovers."
      actions={
        <>
          <Link href="/dashboard/report-lost">
            <Button variant="navy" size="sm" leftIcon={<Plus className="h-4 w-4" />}>
              Report Lost
            </Button>
          </Link>
          <Link href="/dashboard/report-found">
            <Button variant="primary" size="sm" leftIcon={<Plus className="h-4 w-4" />}>
              Report Found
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
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Statistics Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card padding="sm" className="p-5 border-t-2 border-t-royal">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">My Reports</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-royal-50 text-royal">
                  <FolderKanban className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-navy tabular-nums">
                <AnimatedCounter value={data?.stats.totalReports ?? 0} />
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {data?.stats.lostReports ?? 0} lost · {data?.stats.foundReports ?? 0} found
              </p>
            </Card>

            <Card padding="sm" className="p-5 border-t-2 border-t-amber-500">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">Active Claims</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <ClipboardCheck className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-navy tabular-nums">
                <AnimatedCounter value={data?.stats.activeClaims ?? 0} />
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                In verification or handover queue
              </p>
            </Card>

            <Card padding="sm" className="p-5 border-t-2 border-t-emerald-500">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">Recovered Items</p>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-navy tabular-nums">
                <AnimatedCounter value={data?.stats.recoveredCount ?? 0} />
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Completed supervised returns
              </p>
            </Card>

            {/* Recovery Progress Card */}
            <Card padding="sm" className="p-5 border-t-2 border-t-navy">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">Recovery Progress</p>
                <span className="rounded-full bg-royal-50 px-2 py-0.5 font-mono text-xs font-semibold text-royal tabular-nums">
                  <AnimatedCounter value={data?.stats.recoveryProgress ?? 0} suffix="%" />
                </span>
              </div>
              <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-canvas">
                <AnimatedBar percent={data?.stats.recoveryProgress ?? 0} />
              </div>
              <p className="mt-2.5 text-xs text-ink-muted">
                {liveUnread || data?.stats.unreadNotifications || 0} unread notification(s)
              </p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* My Reported Items & Pending Claims */}
            <div className="space-y-6 lg:col-span-2">
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-ink">
                      My Reported Items
                    </h2>
                    <p className="text-xs text-ink-muted">
                      Your latest lost and found submissions
                    </p>
                  </div>
                  <Link href="/dashboard/reports">
                    <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                      View all
                    </Button>
                  </Link>
                </div>

                {data?.myReports && data.myReports.length > 0 ? (
                  <div className="divide-y divide-line">
                    {data.myReports.map((item) => (
                      <Link
                        key={item._id}
                        href={`/items/${item._id}`}
                        className="flex items-center justify-between gap-4 py-3.5 hover:bg-canvas/50 -mx-2 px-2 rounded-xl transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <Badge tone={item.type === "lost" ? "lost" : "found"}>
                              {item.type === "lost" ? "Lost" : "Found"}
                            </Badge>
                            <p className="truncate text-sm font-semibold text-ink">
                              {item.title}
                            </p>
                          </div>
                          <p className="mt-1 text-xs text-ink-muted">
                            {item.category} · {item.location} · {formatDate(item.dateReported)}
                          </p>
                        </div>
                        <Badge tone={getItemStatusTone(item.status)}>
                          {ITEM_STATUS_LABELS[item.status] || item.status}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={<Package className="h-5 w-5" />}
                    title="No reports submitted yet"
                    description="Report a lost belonging or log a found item to begin tracking."
                    action={
                      <Link href="/dashboard/report-lost">
                        <Button variant="primary" size="sm">
                          Create First Report
                        </Button>
                      </Link>
                    }
                  />
                )}
              </Card>

              <Card>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-ink">
                      Pending &amp; Active Claims
                    </h2>
                    <p className="text-xs text-ink-muted">
                      Verification status and scheduled pickup handovers
                    </p>
                  </div>
                  <Link href="/dashboard/claims">
                    <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                      All claims
                    </Button>
                  </Link>
                </div>

                {data?.myClaims && data.myClaims.length > 0 ? (
                  <div className="divide-y divide-line">
                    {data.myClaims.map((claim) => {
                      const itemObj =
                        typeof claim.itemId === "object" ? claim.itemId : null;
                      return (
                        <Link
                          key={claim._id}
                          href={`/dashboard/claims/${claim._id}`}
                          className="flex items-center justify-between gap-4 py-3.5 hover:bg-canvas/50 -mx-2 px-2 rounded-xl transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-ink">
                              {itemObj?.title || "Claimed Item"}
                            </p>
                            <p className="mt-0.5 text-xs text-ink-muted">
                              Verification match: {claim.matchScore}% · Submitted{" "}
                              {formatRelativeTime(claim.createdAt)}
                            </p>
                          </div>
                          <Badge tone={getClaimStatusTone(claim.status)}>
                            {CLAIM_STATUS_LABELS[claim.status] || claim.status}
                          </Badge>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <EmptyState
                    icon={<ClipboardCheck className="h-5 w-5" />}
                    title="No ownership claims yet"
                    description="Browse campus listings and verify ownership if you spot your item."
                    action={
                      <Link href="/items">
                        <Button variant="outline" size="sm">
                          Browse Directory
                        </Button>
                      </Link>
                    }
                  />
                )}
              </Card>
            </div>

            {/* Right Column: Recent Activities & Notifications */}
            <div className="space-y-6">
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-base font-semibold text-ink">
                    Notifications
                  </h2>
                  <Link
                    href="/dashboard/notifications"
                    className="text-xs font-semibold text-royal hover:underline"
                  >
                    See all
                  </Link>
                </div>

                {displayedNotifications.length > 0 ? (
                  <div className="space-y-3">
                    {displayedNotifications.slice(0, 4).map((n) => (
                      <Link
                        key={n._id}
                        href={n.link || "/dashboard/notifications"}
                        className="block rounded-xl border border-line bg-canvas/60 p-3 hover:border-royal-200 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-ink truncate">
                            {n.title}
                          </p>
                          {!n.isRead && (
                            <span className="h-2 w-2 rounded-full bg-royal shrink-0" />
                          )}
                        </div>
                        <p className="mt-1 text-xs text-ink-muted line-clamp-2">
                          {n.message}
                        </p>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-3 rounded-xl border border-dashed border-line p-4 text-xs text-ink-muted">
                    <Bell className="h-4 w-4 shrink-0" />
                    <span>You&apos;re all caught up.</span>
                  </div>
                )}
              </Card>

              <Card>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-base font-semibold text-ink">
                    Recent Custody Activity
                  </h2>
                  <Link
                    href="/dashboard/custody"
                    className="text-xs font-semibold text-royal hover:underline"
                  >
                    Ledger
                  </Link>
                </div>

                {data?.recentActivities && data.recentActivities.length > 0 ? (
                  <div className="space-y-3">
                    {data.recentActivities.map((act) => (
                      <div
                        key={act._id}
                        className="rounded-xl border border-line bg-canvas/50 p-3"
                      >
                        <p className="text-xs font-semibold text-ink">
                          {CUSTODY_STAGE_LABELS[act.stage] || act.stage}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {act.itemTitle ? `${act.itemTitle} · ` : ""}
                          {act.toParty}
                        </p>
                        <p className="mt-1 text-[11px] text-ink-subtle">
                          {formatRelativeTime(act.timestamp)}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-ink-muted">
                    Custody transfer updates for your items will appear here.
                  </p>
                )}
              </Card>
            </div>
          </div>

          {/* Potential Matches */}
          <Card>
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-royal" />
                <div>
                  <h2 className="font-display text-lg font-semibold text-ink">
                    Potential Campus Matches
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Opposite-type listings matching your reported categories
                  </p>
                </div>
              </div>
              <Link href="/dashboard/smart-matches">
                <Button variant="outline" size="sm">
                  Smart Matches Dashboard
                </Button>
              </Link>
            </div>

            {data?.potentialMatches && data.potentialMatches.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {data.potentialMatches.map((m) => (
                  <ItemCard key={m._id} item={m} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-ink-muted">
                No automatic category matches found yet. We&apos;ll notify you as soon as a
                matching item is logged.
              </p>
            )}
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
