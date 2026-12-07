"use client";

import * as React from "react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { AdminItemsManager } from "@/components/admin/AdminItemsManager";

export default function ManageAllItemsPage() {
  const [activeTab, setActiveTab] = React.useState<"lost" | "found">("found");

  return (
    <DashboardShell
      mode="admin"
      title="Manage Items"
      subtitle="Unified moderation console for all campus lost and found inventory and custody transfers."
    >
      <div className="mb-5 flex gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("found")}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === "found"
              ? "bg-navy text-white"
              : "border border-line bg-surface text-ink-muted hover:text-ink"
          }`}
        >
          Found Inventory
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("lost")}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === "lost"
              ? "bg-navy text-white"
              : "border border-line bg-surface text-ink-muted hover:text-ink"
          }`}
        >
          Lost Reports
        </button>
      </div>

      <AdminItemsManager key={activeTab} type={activeTab} />
    </DashboardShell>
  );
}
