"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  LockKeyhole,
  MapPin,
  Package,
  ShieldCheck,
  Tag,
  User,
} from "lucide-react";
import { PublicNavbar } from "@/components/layout/PublicNavbar";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { Badge, getItemStatusTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CustodyTimeline, type CustodyEventItem } from "@/components/items/CustodyTimeline";
import { ItemCard } from "@/components/items/ItemCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/components/providers/AppProviders";
import { ITEM_STATUS_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { PublicItemDTO } from "@/lib/serializers";

export default function ItemDetailsPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();

  const [item, setItem] = React.useState<PublicItemDTO | null>(null);
  const [custodyEvents, setCustodyEvents] = React.useState<CustodyEventItem[]>([]);
  const [relatedMatches, setRelatedMatches] = React.useState<PublicItemDTO[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!params?.id) return;
    setLoading(true);
    fetch(`/api/items/${params.id}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Item not found");
        setItem(data.item);
        setCustodyEvents(data.custodyEvents ?? []);
        setRelatedMatches(data.relatedMatches ?? []);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load item.");
      })
      .finally(() => setLoading(false));
  }, [params?.id]);

  const isReporter =
    Boolean(user && item?.reportedBy?._id && user._id === item.reportedBy._id);

  const canClaim =
    item &&
    !isReporter &&
    item.status !== "handed_over" &&
    item.status !== "closed";

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <PublicNavbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/items"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to campus directory
        </Link>

        {loading ? (
          <div className="mt-6 grid gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
              <Skeleton className="h-44 w-full rounded-2xl" />
            </div>
            <Skeleton className="h-80 w-full rounded-2xl" />
          </div>
        ) : error || !item ? (
          <Card className="mt-6 p-10 text-center">
            <Package className="mx-auto h-10 w-10 text-ink-subtle" />
            <h1 className="mt-4 font-display text-xl font-semibold text-ink">
              {error || "Item unavailable"}
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              This listing may have been removed or closed.
            </p>
            <div className="mt-6">
              <Link href="/items">
                <Button variant="primary">Browse active items</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <>
            <div className="mt-6 grid gap-8 lg:grid-cols-3">
              {/* Left 2 columns: photo, overview, custody ledger */}
              <div className="space-y-6 lg:col-span-2">
                <Card padding="none" className="overflow-hidden">
                  <div className="relative aspect-[16/10] w-full bg-canvas">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-canvas via-surface to-royal-50/70">
                        <Package className="h-14 w-14 text-royal/60" />
                        <p className="mt-3 text-sm font-medium text-ink-muted">
                          No photograph attached · {item.category}
                        </p>
                      </div>
                    )}
                    <div className="absolute left-4 top-4 flex gap-2">
                      <Badge tone={item.type === "lost" ? "lost" : "found"} dot>
                        {item.type === "lost" ? "Lost Item" : "Found Item"}
                      </Badge>
                      <Badge tone={getItemStatusTone(item.status)}>
                        {ITEM_STATUS_LABELS[item.status] || item.status}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-6 sm:p-8">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1 font-semibold text-royal-700">
                        <Tag className="h-3.5 w-3.5" />
                        {item.category}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        Reported {formatDate(item.dateReported)}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {item.location}
                        {item.building ? ` (${item.building})` : ""}
                      </span>
                    </div>

                    <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
                      {item.title}
                    </h1>

                    <p className="mt-4 text-sm leading-relaxed text-ink sm:text-base">
                      {item.description}
                    </p>

                    <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-line bg-canvas/60 p-4 sm:grid-cols-4">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                          Incident Date
                        </p>
                        <p className="mt-1 text-sm font-medium text-ink tabular-nums">
                          {formatDate(item.incidentDate)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                          Brand
                        </p>
                        <p className="mt-1 text-sm font-medium text-ink">
                          {item.brand || "Not specified"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                          Color
                        </p>
                        <p className="mt-1 text-sm font-medium text-ink">
                          {item.color || "Not specified"}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                          Custody Holder
                        </p>
                        <p className="mt-1 text-sm font-medium text-ink capitalize">
                          {item.custodyHolder.replace("_", " ")}
                        </p>
                      </div>
                    </div>

                    {item.detectedObjects && item.detectedObjects.length > 0 && (
                      <div className="mt-5 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-ink-muted">
                          AI Detected:
                        </span>
                        {item.detectedObjects.map((obj) => (
                          <Badge key={obj.label} tone="royal">
                            {obj.label} ({obj.confidence}%)
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                </Card>

                {/* Custody Chain */}
                <Card>
                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-lg font-semibold text-ink">
                        Custody Chain Ledger
                      </h2>
                      <p className="text-xs text-ink-muted">
                        Chronological record of item intake, verification, and handover.
                      </p>
                    </div>
                    <Badge tone="royal" dot>
                      {custodyEvents.length} events
                    </Badge>
                  </div>
                  <CustodyTimeline events={custodyEvents} />
                </Card>
              </div>

              {/* Right sidebar: Claim & Verification */}
              <div className="space-y-6">
                <Card>
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-royal">
                    <ShieldCheck className="h-4 w-4" />
                    Ownership &amp; Recovery
                  </div>

                  <h2 className="mt-3 font-display text-xl font-semibold text-ink">
                    {item.type === "found"
                      ? "Think this belongs to you?"
                      : "Have you found this item?"}
                  </h2>

                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {item.type === "found"
                      ? "Complete the ownership verification challenge. Our campus reviewers verify your proof before scheduling a supervised handover."
                      : "Submit a claim or log a matching found report so campus custody can verify and connect you safely."}
                  </p>

                  {item.questionCount > 0 && (
                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-royal-100 bg-royal-50/70 px-3.5 py-2.5 text-xs font-medium text-royal-700">
                      <LockKeyhole className="h-4 w-4 shrink-0" />
                      <span>
                        {item.questionCount} private verification{" "}
                        {item.questionCount === 1 ? "question" : "questions"} attached
                      </span>
                    </div>
                  )}

                  <div className="mt-6 space-y-2.5">
                    {item.status === "handed_over" ? (
                      <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        Returned to verified owner
                      </div>
                    ) : isReporter ? (
                      <Link href="/dashboard/reports" className="block">
                        <Button variant="navy" size="lg" className="w-full">
                          Manage My Report
                        </Button>
                      </Link>
                    ) : canClaim ? (
                      <Link
                        href={
                          user
                            ? `/dashboard/claims/verify/${item._id}`
                            : `/login?next=${encodeURIComponent(
                                `/dashboard/claims/verify/${item._id}`
                              )}`
                        }
                        className="block"
                      >
                        <Button variant="primary" size="lg" className="w-full">
                          {item.type === "found"
                            ? "Verify Ownership & Claim"
                            : "I Found This Item / Claim Match"}
                        </Button>
                      </Link>
                    ) : null}

                    {user?.role === "admin" && (
                      <Link href="/admin/verifications" className="block">
                        <Button variant="outline" size="md" className="w-full">
                          Open in Admin Queue
                        </Button>
                      </Link>
                    )}
                  </div>

                  {item.reportedBy && (
                    <div className="mt-6 flex items-center gap-3 border-t border-line pt-5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-canvas border border-line text-ink-muted">
                        <User className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {item.reportedBy.name}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {item.reportedBy.department || "Campus Community Member"}
                        </p>
                      </div>
                    </div>
                  )}
                </Card>

                <Card className="bg-navy text-white border-navy">
                  <h3 className="font-display text-base font-semibold">
                    Privacy &amp; Safety Guarantee
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Expected verification answers, serial digits, and claimant evidence are
                    never displayed publicly. All physical pickups occur at supervised
                    campus custody desks.
                  </p>
                </Card>
              </div>
            </div>

            {/* Potential Related Matches */}
            {relatedMatches.length > 0 && (
              <section className="mt-14">
                <h2 className="font-display text-xl font-semibold text-navy">
                  Potential {item.type === "lost" ? "Found" : "Lost"} Matches in{" "}
                  {item.category}
                </h2>
                <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {relatedMatches.map((m) => (
                    <ItemCard key={m._id} item={m} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
