"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ClipboardCheck } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, getClaimStatusTone } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { CLAIM_STATUS_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { PublicItemDTO } from "@/lib/serializers";

interface ClaimRow {
  _id: string;
  status: string;
  matchScore: number;
  handoverCode?: string;
  handoverLocation?: string;
  createdAt: string;
  itemId: PublicItemDTO | string;
}

export default function MyClaimsPage() {
  const [claims, setClaims] = React.useState<ClaimRow[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/claims", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { claims: [] }))
      .then((d) => setClaims(d.claims ?? []))
      .catch(() => setClaims([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      mode="student"
      title="My Claims"
      subtitle="Track ownership verification progress, review notes, and pickup codes."
      actions={
        <Link href="/items">
          <Button variant="outline" size="sm">
            Browse Items
          </Button>
        </Link>
      }
    >
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : claims.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-5 w-5" />}
          title="You haven't claimed any items yet"
          description="Search the lost and found directory and complete ownership verification to submit a claim."
          action={
            <Link href="/items">
              <Button variant="primary" size="sm">
                Browse Directory
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {claims.map((claim) => {
            const itemObj =
              typeof claim.itemId === "object" ? claim.itemId : null;
            return (
              <Card key={claim._id} padding="sm" className="p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={getClaimStatusTone(claim.status)} dot>
                        {CLAIM_STATUS_LABELS[claim.status] || claim.status}
                      </Badge>
                      <span className="font-mono text-xs text-ink-muted">
                        Match Score: {claim.matchScore}%
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-base font-semibold text-ink">
                      {itemObj?.title || "Campus Item Claim"}
                    </h2>
                    <p className="mt-1 text-xs text-ink-muted">
                      Submitted {formatDate(claim.createdAt)}
                      {claim.handoverLocation ? ` · Desk: ${claim.handoverLocation}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {claim.handoverCode && (
                      <span className="rounded-lg border border-royal-100 bg-royal-50 px-3 py-1.5 font-mono text-xs font-semibold text-royal-700">
                        Code: {claim.handoverCode}
                      </span>
                    )}
                    <Link href={`/dashboard/claims/${claim._id}`}>
                      <Button
                        variant="outline"
                        size="sm"
                        rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                      >
                        Claim Status
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
