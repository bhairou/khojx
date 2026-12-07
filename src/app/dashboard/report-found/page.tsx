"use client";

import { DashboardShell } from "@/components/layout/DashboardShell";
import { ReportItemForm } from "@/components/items/ReportItemForm";

export default function ReportFoundPage() {
  return (
    <DashboardShell
      mode="student"
      title="Report a Found Item"
      subtitle="Log a found item into campus custody with private ownership verification questions."
    >
      <ReportItemForm type="found" />
    </DashboardShell>
  );
}
