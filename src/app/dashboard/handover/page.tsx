"use client";

import * as React from "react";
import Link from "next/link";
import { Calendar, CheckCircle2, Handshake, MapPin, ShieldCheck } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Badge, getClaimStatusTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { CLAIM_STATUS_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import type { PublicItemDTO } from "@/lib/serializers";

interface HandoverClaim {
  _id: string;
  status: string;
  handoverCode?: string;
  handoverLocation?: string;
  handoverScheduledAt?: string;
  handoverCompletedAt?: string;
  supervisorName?: string;
  itemId: PublicItemDTO;
}

export default function SupervisedHandoverPage() {
  const [claims, setClaims] = React.useState<HandoverClaim[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/claims", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { claims: [] }))
      .then((d) => {
        const list = (d.claims ?? []) as HandoverClaim[];
        setClaims(
          list.filter((c) =>
            ["verified", "handover_scheduled", "completed"].includes(c.status)
          )
        );
      })
      .catch(() => setClaims([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      mode="student"
      title="Supervised Handover"
      subtitle="Present your campus ID and one-time pickup verification code at the assigned desk."
    >
      {loading ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : claims.length === 0 ? (
        <EmptyState
          icon={<Handshake className="h-5 w-5" />}
          title="No handovers scheduled"
          description="Once an ownership claim is verified by campus staff, your pickup pass and desk location will appear here."
          action={
            <Link href="/dashboard/claims">
              <Button variant="outline" size="sm">
                View My Claims
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {claims.map((claim) => (
            <Card key={claim._id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <Badge tone={getClaimStatusTone(claim.status)} dot>
                    {CLAIM_STATUS_LABELS[claim.status] || claim.status}
                  </Badge>
                  {claim.handoverCode && (
                    <span className="rounded-lg bg-navy px-3 py-1 font-mono text-sm font-bold tracking-widest text-white">
                      {claim.handoverCode}
                    </span>
                  )}
                </div>

                <h2 className="mt-4 font-display text-lg font-semibold text-ink">
                  {claim.itemId?.title || "Verified Item"}
                </h2>

                <div className="mt-4 space-y-2.5 text-sm text-ink-muted">
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-royal shrink-0" />
                    <span>
                      {claim.handoverLocation ||
                        "Campus Security & Custody Desk (Awaiting schedule)"}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-royal shrink-0" />
                    <span>
                      {claim.handoverCompletedAt
                        ? `Completed ${formatDateTime(claim.handoverCompletedAt)}`
                        : claim.handoverScheduledAt
                        ? `Scheduled ${formatDateTime(claim.handoverScheduledAt)}`
                        : "Admin will confirm pickup time shortly"}
                    </span>
                  </p>
                  {claim.supervisorName && (
                    <p className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-royal shrink-0" />
                      <span>Supervisor: {claim.supervisorName}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
                {claim.status === "completed" ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Signed off in Custody Ledger
                  </span>
                ) : (
                  <span className="text-xs text-ink-muted">
                    Bring student ID card
                  </span>
                )}
                <Link href={`/dashboard/claims/${claim._id}`}>
                  <Button variant="outline" size="sm">
                    Details
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
