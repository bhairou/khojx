"use client";

import * as React from "react";
import { CheckCircle2, HelpCircle, ShieldCheck, XCircle } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Badge, getClaimStatusTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import { CLAIM_STATUS_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import type { PublicItemDTO } from "@/lib/serializers";

interface VerificationClaim {
  _id: string;
  status: string;
  matchScore: number;
  additionalProof: string;
  proofImageUrl?: string;
  reviewerNotes?: string;
  answers: Array<{ question: string; answer: string; isMatched?: boolean }>;
  itemId: PublicItemDTO;
  claimant?: { name: string; email?: string; studentId?: string; department?: string };
  createdAt: string;
}

export default function VerificationManagementPage() {
  const { toast } = useToast();
  const [claims, setClaims] = React.useState<VerificationClaim[]>([]);
  const [notes, setNotes] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const loadQueue = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/claims?scope=all", { cache: "no-store" });
      const data = await res.json();
      const all = (data.claims ?? []) as VerificationClaim[];
      setClaims(
        all.filter((c) =>
          ["pending_review", "verification_requested"].includes(c.status)
        )
      );
    } catch {
      setClaims([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const decideClaim = async (
    claimId: string,
    status: "verified" | "verification_requested" | "rejected"
  ) => {
    setBusyId(claimId);
    try {
      const res = await fetch(`/api/claims/${claimId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          reviewerNotes: notes[claimId] || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Decision failed");

      toast({
        type: "success",
        title:
          status === "verified"
            ? "Ownership verified & pickup code issued"
            : status === "verification_requested"
            ? "Requested additional proof"
            : "Claim declined",
      });
      await loadQueue();
    } catch (err) {
      toast({
        type: "error",
        title: "Action failed",
        description: err instanceof Error ? err.message : "Could not process decision.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardShell
      mode="admin"
      title="Verification Management"
      subtitle="Evaluate claimant answers against hashed verification challenges and approve valid owners."
    >
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-2xl" />
          ))}
        </div>
      ) : claims.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" />}
          title="Verification queue is clear"
          description="All pending ownership verification requests have been reviewed."
        />
      ) : (
        <div className="space-y-5">
          {claims.map((claim) => (
            <Card key={claim._id} className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-line pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={getClaimStatusTone(claim.status)} dot>
                      {CLAIM_STATUS_LABELS[claim.status] || claim.status}
                    </Badge>
                    <span className="rounded-full bg-royal-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-royal-700">
                      Automated Match: {claim.matchScore}%
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-lg font-semibold text-navy">
                    {claim.itemId?.title || "Item"}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Claimant: <strong className="text-ink">{claim.claimant?.name}</strong>{" "}
                    ({claim.claimant?.studentId || claim.claimant?.email}) · Submitted{" "}
                    {formatDateTime(claim.createdAt)}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Challenge Responses
                  </p>
                  {claim.answers.length === 0 ? (
                    <p className="text-xs text-ink-muted">
                      No preset challenge questions on this item.
                    </p>
                  ) : (
                    claim.answers.map((ans, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-line bg-canvas/60 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-ink-muted">
                            {ans.question}
                          </span>
                          <Badge tone={ans.isMatched ? "success" : "neutral"}>
                            {ans.isMatched ? "Hash Match" : "Check Manually"}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-ink">
                          {ans.answer}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                    Supporting Evidence &amp; Decision Notes
                  </p>
                  <div className="rounded-xl border border-line bg-canvas/60 p-3.5">
                    <p className="text-sm text-ink">{claim.additionalProof}</p>
                    {claim.proofImageUrl && (
                      <a
                        href={claim.proofImageUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-block text-xs font-semibold text-royal hover:underline"
                      >
                        View attached evidence photo →
                      </a>
                    )}
                  </div>

                  <Textarea
                    label="Reviewer Notes (Sent to Claimant)"
                    value={notes[claim._id] ?? claim.reviewerNotes ?? ""}
                    onChange={(e) =>
                      setNotes((prev) => ({ ...prev, [claim._id]: e.target.value }))
                    }
                    placeholder="Add verification notes or instructions for more proof..."
                  />
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2.5 border-t border-line pt-4">
                <Button
                  variant="ghost"
                  size="sm"
                  isLoading={busyId === claim._id}
                  onClick={() => decideClaim(claim._id, "rejected")}
                  className="text-rose-600 hover:bg-rose-50"
                  leftIcon={<XCircle className="h-4 w-4" />}
                >
                  Decline Claim
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  isLoading={busyId === claim._id}
                  onClick={() => decideClaim(claim._id, "verification_requested")}
                  leftIcon={<HelpCircle className="h-4 w-4" />}
                >
                  Request More Proof
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  isLoading={busyId === claim._id}
                  onClick={() => decideClaim(claim._id, "verified")}
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                >
                  Approve Ownership
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
