"use client";

import * as React from "react";
import { Calendar, CheckCircle2, Handshake, MapPin } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Badge, getClaimStatusTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import { CLAIM_STATUS_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import type { PublicItemDTO } from "@/lib/serializers";

interface HandoverRow {
  _id: string;
  status: string;
  handoverCode?: string;
  handoverLocation?: string;
  handoverScheduledAt?: string;
  handoverCompletedAt?: string;
  supervisorName?: string;
  itemId: PublicItemDTO;
  claimant?: { name: string; email?: string; studentId?: string };
}

export default function HandoverManagementPage() {
  const { toast } = useToast();
  const [claims, setClaims] = React.useState<HandoverRow[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [scheduleTarget, setScheduleTarget] = React.useState<HandoverRow | null>(
    null
  );
  const [location, setLocation] = React.useState(
    "Campus Security & Custody Desk (Main Quad)"
  );
  const [scheduledAt, setScheduledAt] = React.useState("");
  const [supervisorName, setSupervisorName] = React.useState("");
  const [completeTarget, setCompleteTarget] = React.useState<HandoverRow | null>(
    null
  );
  const [verifyCode, setVerifyCode] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const loadHandovers = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/claims?scope=all", { cache: "no-store" });
      const data = await res.json();
      const all = (data.claims ?? []) as HandoverRow[];
      setClaims(
        all.filter((c) =>
          ["verified", "handover_scheduled", "completed"].includes(c.status)
        )
      );
    } catch {
      setClaims([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadHandovers();
  }, [loadHandovers]);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleTarget) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/claims/${scheduleTarget._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "handover_scheduled",
          handoverLocation: location,
          handoverScheduledAt: scheduledAt || undefined,
          supervisorName,
        }),
      });
      if (!res.ok) throw new Error("Scheduling failed");
      toast({ type: "success", title: "Supervised handover scheduled" });
      setScheduleTarget(null);
      await loadHandovers();
    } catch {
      toast({ type: "error", title: "Could not schedule handover" });
    } finally {
      setBusy(false);
    }
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completeTarget) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/claims/${completeTarget._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "completed",
          handoverCode: verifyCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Completion failed");

      toast({
        type: "success",
        title: "Handover completed & logged",
        description: "Custody ledger updated to Verified Owner.",
      });
      setCompleteTarget(null);
      setVerifyCode("");
      await loadHandovers();
    } catch (err) {
      toast({
        type: "error",
        title: "Code verification failed",
        description: err instanceof Error ? err.message : "Check the 6-char code.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardShell
      mode="admin"
      title="Handover Management"
      subtitle="Schedule supervised desk pickups, verify one-time handover codes, and finalize custody sign-off."
    >
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
      ) : claims.length === 0 ? (
        <EmptyState
          icon={<Handshake className="h-5 w-5" />}
          title="No verified claims ready for handover"
          description="Approve ownership claims in the Verification Queue to schedule supervised pickups."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {claims.map((c) => (
            <Card key={c._id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone={getClaimStatusTone(c.status)} dot>
                    {CLAIM_STATUS_LABELS[c.status] || c.status}
                  </Badge>
                  {c.handoverCode && (
                    <span className="rounded-lg bg-canvas border border-line px-2.5 py-1 font-mono text-xs font-bold text-navy">
                      Code: {c.handoverCode}
                    </span>
                  )}
                </div>

                <h2 className="mt-3 font-display text-lg font-semibold text-ink">
                  {c.itemId?.title || "Verified Item"}
                </h2>
                <p className="text-xs text-ink-muted">
                  Owner: <strong className="text-ink">{c.claimant?.name}</strong> (
                  {c.claimant?.studentId || c.claimant?.email})
                </p>

                <div className="mt-4 space-y-1.5 text-xs text-ink-muted">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-royal" />
                    {c.handoverLocation || "Not scheduled yet"}
                  </p>
                  {c.handoverScheduledAt && (
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-royal" />
                      {formatDateTime(c.handoverScheduledAt)}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
                {c.status === "verified" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setScheduleTarget(c)}
                  >
                    Schedule Pickup
                  </Button>
                )}
                {c.status !== "completed" ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setCompleteTarget(c)}
                    leftIcon={<CheckCircle2 className="h-4 w-4" />}
                  >
                    Complete Handover
                  </Button>
                ) : (
                  <span className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                    <CheckCircle2 className="h-4 w-4" />
                    Returned {formatDateTime(c.handoverCompletedAt)}
                  </span>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(scheduleTarget)}
        onClose={() => setScheduleTarget(null)}
        title="Schedule Supervised Handover"
        description={scheduleTarget?.itemId?.title}
      >
        <form onSubmit={handleSchedule} className="space-y-4">
          <Input
            label="Campus Desk Location"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
          <Input
            label="Scheduled Date & Time"
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
          />
          <Input
            label="Desk Supervisor Name"
            value={supervisorName}
            onChange={(e) => setSupervisorName(e.target.value)}
            placeholder="Officer / Staff Member Name"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setScheduleTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={busy}>
              Confirm Schedule
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(completeTarget)}
        onClose={() => setCompleteTarget(null)}
        title="Verify Handover Code & Sign Off"
        description={`Confirm physical return of "${completeTarget?.itemId?.title}" to ${completeTarget?.claimant?.name}`}
      >
        <form onSubmit={handleComplete} className="space-y-4">
          <Input
            label="Claimant's 6-Character Handover Code"
            required
            value={verifyCode}
            onChange={(e) => setVerifyCode(e.target.value.toUpperCase())}
            placeholder="e.g., A4F9C2"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCompleteTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={busy}>
              Finalize Return &amp; Update Ledger
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardShell>
  );
}
