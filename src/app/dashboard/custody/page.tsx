"use client";

import * as React from "react";
import Link from "next/link";
import { History } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { CustodyTimeline, type CustodyEventItem } from "@/components/items/CustodyTimeline";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Button } from "@/components/ui/Button";
import type { PublicItemDTO } from "@/lib/serializers";

interface LedgerEntry extends CustodyEventItem {
  itemId: PublicItemDTO | string;
}

export default function CustodyHistoryPage() {
  const [events, setEvents] = React.useState<LedgerEntry[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch("/api/custody", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { events: [] }))
      .then((d) => setEvents(d.events ?? []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell
      mode="student"
      title="Custody History"
      subtitle="Tamper-evident ledger of every intake, vault transfer, and handover event for your items."
    >
      {loading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : events.length === 0 ? (
        <EmptyState
          icon={<History className="h-5 w-5" />}
          title="No custody records yet"
          description="Once you report an item or claim a found item, its full chain of custody appears here."
          action={
            <Link href="/dashboard/report-lost">
              <Button variant="primary" size="sm">
                Report an Item
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <Card>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ink">
                My Custody Events ({events.length})
              </h2>
            </div>
            <CustodyTimeline
              events={events.map((e) => ({
                ...e,
                notes:
                  typeof e.itemId === "object" && e.itemId?.title
                    ? `[${e.itemId.title}] ${e.notes || ""}`
                    : e.notes,
              }))}
            />
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
