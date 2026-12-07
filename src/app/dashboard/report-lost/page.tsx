"use client";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { ReportItemForm } from "@/components/items/ReportItemForm";

export default function ReportLostPage() {
  return (
    <DashboardShell
      mode="student"
      title="Report a Lost Item"
      subtitle="Publish a campus-wide lost alert and start automatic match detection."
    >
      <ReportItemForm type="lost" />
    </DashboardShell>
  );
}
