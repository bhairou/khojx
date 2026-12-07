"use client";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { AdminItemsManager } from "@/components/admin/AdminItemsManager";

export default function ManageFoundItemsPage() {
  return (
    <DashboardShell
      mode="admin"
      title="Manage Found Items"
      subtitle="Oversee found inventory held by campus security, student affairs, and finders."
    >
      <AdminItemsManager type="found" />
    </DashboardShell>
  );
}
