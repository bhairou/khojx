"use client";

import * as React from "react";
import Link from "next/link";
import { ExternalLink, FolderKanban, Plus, Trash2 } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge, getItemStatusTone } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import { ITEM_STATUS_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { PublicItemDTO } from "@/lib/serializers";

export default function MyReportsPage() {
  const { toast } = useToast();
  const [items, setItems] = React.useState<PublicItemDTO[]>([]);
  const [filterType, setFilterType] = React.useState<"all" | "lost" | "found">("all");
  const [loading, setLoading] = React.useState(true);

  const loadReports = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/items?mine=true&limit=50", { cache: "no-store" });
      const data = await res.json();
      setItems(data.items ?? []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleCloseToggle = async (item: PublicItemDTO) => {
    const nextStatus = item.status === "closed" ? "open" : "closed";
    const res = await fetch(`/api/items/${item._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      toast({
        type: "success",
        title: nextStatus === "closed" ? "Listing closed" : "Listing reopened",
      });
      loadReports();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/items/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ type: "success", title: "Report deleted" });
      setItems((prev) => prev.filter((i) => i._id !== id));
    } else {
      toast({ type: "error", title: "Unable to delete report" });
    }
  };

  const filtered = items.filter((i) =>
    filterType === "all" ? true : i.type === filterType
  );

  return (
    <DashboardShell
      mode="student"
      title="My Reports"
      subtitle="Manage every lost and found report you have submitted."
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
      <div className="mb-5 flex gap-2">
        {(["all", "lost", "found"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterType(t)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
              filterType === t
                ? "bg-navy text-white"
                : "bg-surface border border-line text-ink-muted hover:text-ink"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="No reports in this view"
          description="Submit a lost or found item report and manage its status right here."
          action={
            <Link href="/dashboard/report-lost">
              <Button variant="primary" size="sm">
                Report Lost Item
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <Card key={item._id} padding="sm" className="p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={item.type === "lost" ? "lost" : "found"} dot>
                      {item.type === "lost" ? "Lost" : "Found"}
                    </Badge>
                    <Badge tone={getItemStatusTone(item.status)}>
                      {ITEM_STATUS_LABELS[item.status] || item.status}
                    </Badge>
                    <span className="text-xs text-ink-muted">{item.category}</span>
                  </div>
                  <Link
                    href={`/items/${item._id}`}
                    className="mt-2 block font-display text-base font-semibold text-ink hover:text-royal"
                  >
                    {item.title}
                  </Link>
                  <p className="mt-1 text-xs text-ink-muted">
                    {item.location} · Reported {formatDate(item.dateReported)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link href={`/items/${item._id}`}>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<ExternalLink className="h-3.5 w-3.5" />}
                    >
                      View
                    </Button>
                  </Link>
                  {item.status !== "handed_over" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCloseToggle(item)}
                    >
                      {item.status === "closed" ? "Reopen" : "Close"}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(item._id)}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
