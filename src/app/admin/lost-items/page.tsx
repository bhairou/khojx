"use client";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { AdminItemsManager } from "@/components/admin/AdminItemsManager";

export default function ManageLostItemsPage() {
  return (
    <DashboardShell
      mode="admin"
      title="Manage Lost Items"
      subtitle="Review all student lost reports, update recovery statuses, and record custody notes."
    >
      <AdminItemsManager type="lost" />
    </DashboardShell>
  );
}
