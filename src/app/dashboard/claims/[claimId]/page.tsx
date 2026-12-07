"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  KeyRound,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, getClaimStatusTone } from "@/components/ui/Badge";
import { Textarea } from "@/components/ui/Input";
import { CustodyTimeline, type CustodyEventItem } from "@/components/items/CustodyTimeline";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import { CLAIM_STATUS_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import type { PublicItemDTO } from "@/lib/serializers";

interface ClaimDetail {
  _id: string;
  status: string;
  matchScore: number;
  additionalProof: string;
  reviewerNotes?: string;
  handoverCode?: string;
  handoverLocation?: string;
  handoverScheduledAt?: string;
  handoverCompletedAt?: string;
  supervisorName?: string;
  answers: Array<{
    question: string;
    answer: string;
    isMatched?: boolean;
  }>;
  itemId: PublicItemDTO;
  createdAt: string;
}

export default function ClaimStatusPage() {
  const params = useParams<{ claimId: string }>();
  const { toast } = useToast();

  const [claim, setClaim] = React.useState<ClaimDetail | null>(null);
  const [events, setEvents] = React.useState<CustodyEventItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [extraProof, setExtraProof] = React.useState("");
  const [updating, setUpdating] = React.useState(false);

  const loadClaim = React.useCallback(async () => {
    if (!params?.claimId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/claims/${params.claimId}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Unable to load claim");
      const data = await res.json();
      setClaim(data.claim);
      setEvents(data.custodyEvents ?? []);
      setExtraProof(data.claim?.additionalProof || "");
    } catch {
      setClaim(null);
    } finally {
      setLoading(false);
    }
  }, [params?.claimId]);

  React.useEffect(() => {
    loadClaim();
  }, [loadClaim]);

  const handleAction = async (action: "cancel" | "update_proof") => {
    if (!claim) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/claims/${claim._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "cancel"
            ? { action: "cancel" }
            : { action: "update_proof", additionalProof: extraProof }
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      toast({
        type: "success",
        title: action === "cancel" ? "Claim cancelled" : "Additional proof submitted",
      });
      await loadClaim();
    } catch (err) {
      toast({
        type: "error",
        title: "Action failed",
        description: err instanceof Error ? err.message : "Could not update claim.",
      });
    } finally {
      setUpdating(false);
    }
  };

  const progressSteps = [
    { key: "pending_review", label: "Submitted" },
    { key: "verified", label: "Verified" },
    { key: "handover_scheduled", label: "Handover Scheduled" },
    { key: "completed", label: "Completed" },
  ];

  const activeIdx =
    claim?.status === "completed"
      ? 3
      : claim?.status === "handover_scheduled"
      ? 2
      : claim?.status === "verified"
      ? 1
      : 0;

  return (
    <DashboardShell
      mode="student"
      title="Claim Status"
      subtitle="Live verification review status, handover code, and item custody history."
      actions={
        <Link href="/dashboard/claims">
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            All Claims
          </Button>
        </Link>
      }
    >
      {loading ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : !claim ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-ink-muted">Claim could not be found.</p>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Status Progress Header */}
          <Card>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2.5">
                  <Badge tone={getClaimStatusTone(claim.status)} dot>
                    {CLAIM_STATUS_LABELS[claim.status] || claim.status}
                  </Badge>
                  <span className="font-mono text-xs text-ink-muted">
                    Verification Match: {claim.matchScore}%
                  </span>
                </div>
                <h2 className="mt-2 font-display text-xl font-semibold text-navy">
                  {claim.itemId?.title || "Claimed Item"}
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Submitted {formatDateTime(claim.createdAt)}
                </p>
              </div>

              {claim.handoverCode && (
                <div className="rounded-2xl border border-royal-200 bg-royal-50 px-5 py-3 text-center">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-royal-700">
                    Handover Pickup Code
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-navy">
                    {claim.handoverCode}
                  </p>
                </div>
              )}
            </div>

            {claim.status !== "rejected" && claim.status !== "cancelled" && (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {progressSteps.map((s, idx) => {
                  const reached = idx <= activeIdx;
                  return (
                    <div
                      key={s.key}
                      className={`rounded-xl border p-3 ${
                        reached
                          ? "border-royal-200 bg-royal-50/70"
                          : "border-line bg-canvas/50"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          className={`h-4 w-4 ${
                            reached ? "text-royal" : "text-ink-subtle"
                          }`}
                        />
                        <span
                          className={`text-xs font-semibold ${
                            reached ? "text-navy" : "text-ink-muted"
                          }`}
                        >
                          {s.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              {claim.reviewerNotes && (
                <Card className="border-royal-200 bg-royal-50/40">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-royal-700">
                    <ShieldCheck className="h-4 w-4" />
                    Reviewer Feedback
                  </div>
                  <p className="mt-2 text-sm text-ink">{claim.reviewerNotes}</p>
                </Card>
              )}

              {claim.status === "verification_requested" && (
                <Card>
                  <h3 className="font-display text-base font-semibold text-ink">
                    Submit Requested Proof
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    Update your supporting evidence so the reviewer can re-evaluate.
                  </p>
                  <div className="mt-4 space-y-3">
                    <Textarea
                      value={extraProof}
                      onChange={(e) => setExtraProof(e.target.value)}
                      placeholder="Add serial digits, purchase details, or distinguishing features..."
                    />
                    <Button
                      variant="primary"
                      size="sm"
                      isLoading={updating}
                      onClick={() => handleAction("update_proof")}
                    >
                      Resubmit Verification Proof
                    </Button>
                  </div>
                </Card>
              )}

              <Card>
                <h3 className="font-display text-lg font-semibold text-ink mb-4">
                  Submitted Verification Answers
                </h3>
                <div className="space-y-3">
                  {claim.answers.map((ans, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-line bg-canvas/60 p-4"
                    >
                      <p className="text-xs font-semibold text-ink-muted">
                        {ans.question}
                      </p>
                      <p className="mt-1 text-sm font-medium text-ink">{ans.answer}</p>
                    </div>
                  ))}
                  <div className="rounded-xl border border-line bg-canvas/60 p-4">
                    <p className="text-xs font-semibold text-ink-muted">
                      Additional Proof Provided
                    </p>
                    <p className="mt-1 text-sm text-ink">{claim.additionalProof}</p>
                  </div>
                </div>
              </Card>

              <Card>
                <h3 className="font-display text-lg font-semibold text-ink mb-4">
                  Item Custody Timeline
                </h3>
                <CustodyTimeline events={events} />
              </Card>
            </div>

            <div className="space-y-6">
              <Card>
                <h3 className="font-display text-base font-semibold text-ink">
                  Handover Schedule
                </h3>
                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-start gap-2.5 text-ink-muted">
                    <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-royal" />
                    <div>
                      <p className="text-xs uppercase tracking-wider font-semibold">
                        Pickup Desk
                      </p>
                      <p className="text-ink font-medium">
                        {claim.handoverLocation || "Assigned after verification approval"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 text-ink-muted">
                    <Calendar className="h-4 w-4 shrink-0 mt-0.5 text-royal" />
                    <div>
                      <p className="text-xs uppercase tracking-wider font-semibold">
                        Scheduled Window
                      </p>
                      <p className="text-ink font-medium">
                        {claim.handoverScheduledAt
                          ? formatDateTime(claim.handoverScheduledAt)
                          : "Pending schedule"}
                      </p>
                    </div>
                  </div>

                  {claim.supervisorName && (
                    <div className="flex items-start gap-2.5 text-ink-muted">
                      <KeyRound className="h-4 w-4 shrink-0 mt-0.5 text-royal" />
                      <div>
                        <p className="text-xs uppercase tracking-wider font-semibold">
                          Desk Supervisor
                        </p>
                        <p className="text-ink font-medium">{claim.supervisorName}</p>
                      </div>
                    </div>
                  )}
                </div>

                {["pending_review", "verification_requested"].includes(claim.status) && (
                  <div className="mt-6 border-t border-line pt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      isLoading={updating}
                      onClick={() => handleAction("cancel")}
                      className="w-full text-rose-600 hover:bg-rose-50"
                    >
                      Withdraw Claim
                    </Button>
                  </div>
                )}
              </Card>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
