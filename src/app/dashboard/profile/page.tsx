"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/components/providers/AppProviders";
import { useToast } from "@/components/ui/ToastProvider";
import { formatDate, getInitials } from "@/lib/utils";

export default function UserProfilePage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();

  const [name, setName] = React.useState("");
  const [studentId, setStudentId] = React.useState("");
  const [department, setDepartment] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (user) {
      setName(user.name || "");
      setStudentId(user.studentId || "");
      setDepartment(user.department || "");
      setPhone(user.phone || "");
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, studentId, department, phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      await refreshUser();
      toast({ type: "success", title: "Profile updated" });
    } catch (err) {
      toast({
        type: "error",
        title: "Could not save profile",
        description: err instanceof Error ? err.message : "Try again later.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      mode="student"
      title="User Profile"
      subtitle="Keep your campus identity details accurate for supervised custody handovers."
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="flex flex-col items-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-navy text-2xl font-semibold text-white">
            {getInitials(user?.name)}
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-ink">
            {user?.name}
          </h2>
          <p className="text-sm text-ink-muted">{user?.email}</p>
          <div className="mt-3 flex items-center gap-2">
            <Badge tone="royal" className="capitalize">
              {user?.role || "student"}
            </Badge>
            {user?.isVerified && (
              <Badge tone="success" dot>
                Verified Campus ID
              </Badge>
            )}
          </div>
          <div className="mt-6 w-full border-t border-line pt-4 text-xs text-ink-muted flex items-center justify-between">
            <span>Member since</span>
            <span className="font-medium text-ink">
              {formatDate(user?.createdAt)}
            </span>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-royal mb-4">
            <ShieldCheck className="h-4 w-4" />
            Campus Identity Details
          </div>

          <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Input
                label="Full Name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <Input
              label="Campus Email"
              value={user?.email || ""}
              disabled
              hint="Contact campus administration to change your registered email"
            />

            <Input
              label="Student / Staff ID"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="e.g., 2024CS042"
            />

            <Input
              label="Department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Computer Science"
            />

            <Input
              label="Contact Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Used only by desk supervisors for pickup coordination"
            />

            <div className="sm:col-span-2 pt-2 flex justify-end">
              <Button type="submit" variant="primary" size="md" isLoading={saving}>
                Save Changes
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </DashboardShell>
  );
}
