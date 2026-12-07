"use client";

import * as React from "react";
import { Search, Shield, ShieldAlert, Users } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { TableRowSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import { formatDate } from "@/lib/utils";

interface AdminUserRow {
  _id: string;
  name: string;
  email: string;
  role: "student" | "admin";
  studentId?: string;
  department?: string;
  isVerified: boolean;
  isSuspended: boolean;
  reportsCount: number;
  claimsCount: number;
  createdAt: string;
}

export default function ManageUsersPage() {
  const { toast } = useToast();
  const [users, setUsers] = React.useState<AdminUserRow[]>([]);
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(true);

  const loadUsers = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users", { cache: "no-store" });
      const data = await res.json();
      setUsers(data.users ?? []);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const updateUser = async (
    userId: string,
    payload: { role?: "student" | "admin"; isSuspended?: boolean }
  ) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...payload }),
    });
    const data = await res.json();
    if (res.ok) {
      toast({ type: "success", title: "User updated" });
      loadUsers();
    } else {
      toast({
        type: "error",
        title: "Update failed",
        description: data.error || "Could not update user.",
      });
    }
  };

  const filtered = users.filter((u) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.studentId || "").toLowerCase().includes(q)
    );
  });

  return (
    <DashboardShell
      mode="admin"
      title="Manage Users"
      subtitle="Review campus member accounts, roles, activity counts, and suspension status."
    >
      <Card padding="sm" className="mb-5 p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, email, or student ID..."
            className="h-10 w-full rounded-xl border border-line bg-canvas pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:border-royal focus:bg-surface focus:outline-none"
          />
        </div>
      </Card>

      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-canvas/80 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-4 py-3.5">Member</th>
                <th className="px-4 py-3.5">Campus ID &amp; Dept</th>
                <th className="px-4 py-3.5">Role</th>
                <th className="px-4 py-3.5">Activity</th>
                <th className="px-4 py-3.5">Joined</th>
                <th className="px-4 py-3.5 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRowSkeleton key={i} cols={6} />
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6">
                    <EmptyState
                      icon={<Users className="h-5 w-5" />}
                      title="No matching users"
                      description="Try clearing the search query."
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u._id} className="hover:bg-canvas/40">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-ink">{u.name}</p>
                      <p className="text-xs text-ink-muted">{u.email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-muted">
                      <p className="font-medium text-ink">{u.studentId || "—"}</p>
                      <p>{u.department || "Unassigned"}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <Badge tone={u.role === "admin" ? "royal" : "neutral"}>
                          {u.role}
                        </Badge>
                        {u.isSuspended && <Badge tone="danger">Suspended</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-muted tabular-nums">
                      {u.reportsCount} reports · {u.claimsCount} claims
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-muted tabular-nums">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            updateUser(u._id, {
                              role: u.role === "admin" ? "student" : "admin",
                            })
                          }
                          leftIcon={<Shield className="h-3.5 w-3.5" />}
                        >
                          {u.role === "admin" ? "Make Student" : "Make Admin"}
                        </Button>
                        <Button
                          variant={u.isSuspended ? "secondary" : "ghost"}
                          size="sm"
                          onClick={() =>
                            updateUser(u._id, { isSuspended: !u.isSuspended })
                          }
                          className={!u.isSuspended ? "text-rose-600 hover:bg-rose-50" : ""}
                          leftIcon={<ShieldAlert className="h-3.5 w-3.5" />}
                        >
                          {u.isSuspended ? "Restore" : "Suspend"}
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
    </DashboardShell>
  );
}
