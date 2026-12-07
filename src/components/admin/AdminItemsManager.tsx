"use client";

import * as React from "react";
import Link from "next/link";
import { ExternalLink, Package, Search, ShieldCheck, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, getItemStatusTone } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { Input, Select } from "@/components/ui/Input";
import { TableRowSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import { ITEM_STATUS_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { PublicItemDTO } from "@/lib/serializers";

export function AdminItemsManager({ type }: { type: "lost" | "found" }) {
  const { toast } = useToast();
  const [items, setItems] = React.useState<PublicItemDTO[]>([]);
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [loading, setLoading] = React.useState(true);

  const [custodyModalItem, setCustodyModalItem] = React.useState<PublicItemDTO | null>(
    null
  );
  const [custodyStage, setCustodyStage] = React.useState("intake_desk");
  const [custodyLocation, setCustodyLocation] = React.useState(
    "Campus Security & Custody Desk"
  );
  const [custodyNotes, setCustodyNotes] = React.useState("");
  const [savingCustody, setSavingCustody] = React.useState(false);

  const loadItems = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ type, all: "true", limit: "80" });
      if (query.trim()) params.set("q", query.trim());
      if (statusFilter !== "all") params.set("status", statusFilter);

      const res = await fetch(`/api/items?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      setItems(data.items ?? []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [type, query, statusFilter]);

  React.useEffect(() => {
    loadItems();
  }, [loadItems]);

  const handleStatusChange = async (id: string, status: string) => {
    const res = await fetch(`/api/items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast({ type: "success", title: "Item status updated" });
      loadItems();
    } else {
      toast({ type: "error", title: "Failed to update status" });
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/items/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ type: "success", title: "Item removed" });
      setItems((prev) => prev.filter((i) => i._id !== id));
    } else {
      toast({ type: "error", title: "Could not delete item" });
    }
  };

  const handleRecordCustody = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!custodyModalItem) return;
    setSavingCustody(true);
    try {
      const res = await fetch("/api/custody", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: custodyModalItem._id,
          stage: custodyStage,
          fromParty: custodyModalItem.custodyHolder.replace("_", " "),
          toParty:
            custodyStage === "security_vault"
              ? "Security Custody Vault"
              : custodyStage === "intake_desk"
              ? "Student Affairs Custody Desk"
              : "Custody Audit",
          location: custodyLocation,
          notes: custodyNotes,
        }),
      });
      if (!res.ok) throw new Error("Failed to record custody transfer");
      toast({ type: "success", title: "Custody transfer logged" });
      setCustodyModalItem(null);
      setCustodyNotes("");
      loadItems();
    } catch {
      toast({ type: "error", title: "Custody update failed" });
    } finally {
      setSavingCustody(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card padding="sm" className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${type} items...`}
              className="h-10 w-full rounded-xl border border-line bg-canvas pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:border-royal focus:bg-surface focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-royal focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="matched">Matched</option>
            <option value="claim_pending">Claim Pending</option>
            <option value="verified">Verified</option>
            <option value="handed_over">Handed Over</option>
            <option value="closed">Closed</option>
          </select>
        </div>
      </Card>

      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-canvas/80 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-4 py-3.5">Item</th>
                <th className="px-4 py-3.5">Category &amp; Zone</th>
                <th className="px-4 py-3.5">Custody</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Reported</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRowSkeleton key={i} cols={6} />
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6">
                    <EmptyState
                      icon={<Package className="h-5 w-5" />}
                      title={`No ${type} items match`}
                      description="Adjust filters or check back when new reports arrive."
                    />
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item._id} className="hover:bg-canvas/40">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-ink">{item.title}</p>
                      <p className="text-xs text-ink-muted">
                        By {item.reportedBy?.name || "Campus Member"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-muted">
                      <p className="font-medium text-ink">{item.category}</p>
                      <p>{item.location}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs capitalize text-ink-muted">
                      {item.custodyHolder.replace("_", " ")}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        value={item.status}
                        onChange={(e) => handleStatusChange(item._id, e.target.value)}
                        aria-label={`Change status for ${item.title}`}
                        className="h-8 rounded-lg border border-line bg-surface px-2 text-xs font-medium text-ink focus:border-royal focus:outline-none"
                      >
                        {Object.entries(ITEM_STATUS_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                      <div className="mt-1">
                        <Badge tone={getItemStatusTone(item.status)}>
                          {ITEM_STATUS_LABELS[item.status] || item.status}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-muted tabular-nums">
                      {formatDate(item.dateReported)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCustodyModalItem(item)}
                          leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
                        >
                          Custody
                        </Button>
                        <Link href={`/items/${item._id}`}>
                          <Button
                            variant="ghost"
                            size="sm"
                            leftIcon={<ExternalLink className="h-3.5 w-3.5" />}
                          >
                            View
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(item._id)}
                          className="text-rose-600 hover:bg-rose-50"
                          aria-label="Delete item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={Boolean(custodyModalItem)}
        onClose={() => setCustodyModalItem(null)}
        title="Log Custody Transfer"
        description={custodyModalItem?.title}
      >
        <form onSubmit={handleRecordCustody} className="space-y-4">
          <Select
            label="Custody Stage"
            value={custodyStage}
            onChange={(e) => setCustodyStage(e.target.value)}
          >
            <option value="intake_desk">Received at Campus Desk</option>
            <option value="security_vault">Secured in Custody Vault</option>
            <option value="audit_note">Custody Audit Note</option>
          </Select>

          <Input
            label="Desk / Vault Location"
            required
            value={custodyLocation}
            onChange={(e) => setCustodyLocation(e.target.value)}
          />

          <Input
            label="Transfer Notes"
            value={custodyNotes}
            onChange={(e) => setCustodyNotes(e.target.value)}
            placeholder="Tag ID, locker shelf, condition check..."
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCustodyModalItem(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={savingCustody}>
              Record Custody Event
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
