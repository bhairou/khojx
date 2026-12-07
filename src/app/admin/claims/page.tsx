"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, FileSearch } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Badge, getClaimStatusTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { TableRowSkeleton } from "@/components/ui/Skeleton";
import { CLAIM_STATUS_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { PublicItemDTO } from "@/lib/serializers";

interface AdminClaimRow {
  _id: string;
  status: string;
  matchScore: number;
  additionalProof: string;
  reviewerNotes?: string;
  handoverCode?: string;
  answers: Array<{ question: string; answer: string; isMatched?: boolean }>;
  itemId: PublicItemDTO;
  claimant?: { name: string; email?: string; studentId?: string };
  createdAt: string;
}

export default function ManageClaimsPage() {
  const [claims, setClaims] = React.useState<AdminClaimRow[]>([]);
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [loading, setLoading] = React.useState(true);
  const [selected, setSelected] = React.useState<AdminClaimRow | null>(null);

  const loadClaims = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ scope: "all" });
      if (statusFilter !== "all") params.set("status", statusFilter);
      const res = await fetch(`/api/claims?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      setClaims(data.claims ?? []);
    } catch {
      setClaims([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  React.useEffect(() => {
    loadClaims();
  }, [loadClaims]);

  return (
    <DashboardShell
      mode="admin"
      title="Manage Claims"
      subtitle="Full directory of ownership claims across all verification and handover stages."
      actions={
        <Link href="/admin/verifications">
          <Button variant="primary" size="sm">
            Review Pending Queue
          </Button>
        </Link>
      }
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {[
          { val: "all", label: "All Claims" },
          { val: "pending_review", label: "Pending Review" },
          { val: "verification_requested", label: "More Proof Needed" },
          { val: "verified", label: "Verified" },
          { val: "handover_scheduled", label: "Handover Scheduled" },
          { val: "completed", label: "Completed" },
          { val: "rejected", label: "Declined" },
        ].map((tab) => (
          <button
            key={tab.val}
            type="button"
            onClick={() => setStatusFilter(tab.val)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              statusFilter === tab.val
                ? "bg-navy text-white"
                : "border border-line bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-canvas/80 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-4 py-3.5">Item</th>
                <th className="px-4 py-3.5">Claimant</th>
                <th className="px-4 py-3.5">Match Score</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Submitted</th>
                <th className="px-4 py-3.5 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRowSkeleton key={i} cols={6} />
                ))
              ) : claims.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6">
                    <EmptyState
                      icon={<FileSearch className="h-5 w-5" />}
                      title="No claims found"
                      description="No ownership claims match the selected status filter."
                    />
                  </td>
                </tr>
              ) : (
                claims.map((c) => (
                  <tr key={c._id} className="hover:bg-canvas/40">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-ink">
                        {c.itemId?.title || "Item"}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {c.itemId?.category} · {c.itemId?.location}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="font-medium text-ink">
                        {c.claimant?.name || "Student"}
                      </p>
                      <p className="text-ink-muted">
                        {c.claimant?.studentId || c.claimant?.email}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-navy">
                      {c.matchScore}%
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone={getClaimStatusTone(c.status)} dot>
                        {CLAIM_STATUS_LABELS[c.status] || c.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-muted tabular-nums">
                      {formatDate(c.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelected(c)}
                        leftIcon={<Eye className="h-3.5 w-3.5" />}
                      >
                        Inspect
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.itemId?.title || "Claim Inspection"}
        description={`Claimant: ${selected?.claimant?.name || "Unknown"} · Match Score: ${selected?.matchScore ?? 0}%`}
        maxWidth="lg"
      >
        {selected && (
          <div className="space-y-4">
            {selected.answers.map((ans, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-line bg-canvas/60 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink-muted">
                    {ans.question}
                  </p>
                  {typeof ans.isMatched === "boolean" && (
                    <Badge tone={ans.isMatched ? "success" : "neutral"}>
                      {ans.isMatched ? "Matched Hash" : "Manual Check"}
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-sm font-medium text-ink">{ans.answer}</p>
              </div>
            ))}

            <div className="rounded-xl border border-line bg-canvas/60 p-3.5">
              <p className="text-xs font-semibold text-ink-muted">Additional Proof</p>
              <p className="mt-1 text-sm text-ink">{selected.additionalProof}</p>
            </div>

            {selected.handoverCode && (
              <div className="rounded-xl border border-royal-200 bg-royal-50 p-3.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-royal-700">
                  Handover Verification Code
                </span>
                <span className="font-mono text-base font-bold text-navy">
                  {selected.handoverCode}
                </span>
              </div>
            )}
          </div>
        )}
      </Modal>
    </DashboardShell>
  );
}
