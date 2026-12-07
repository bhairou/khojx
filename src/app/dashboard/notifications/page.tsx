"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  CheckCheck,
  ExternalLink,
  Radio,
  Trash2,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useNotifications } from "@/components/providers/NotificationProvider";
import { formatRelativeTime } from "@/lib/utils";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "unread", label: "Unread" },
  { key: "match", label: "AI Matches" },
  { key: "claim", label: "Claims" },
  { key: "handover", label: "Handover & Custody" },
] as const;

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    liveConnected,
    loading,
    markRead,
    markAllRead,
    deleteNotification,
    clearRead,
  } = useNotifications();

  const [filter, setFilter] = React.useState<(typeof FILTERS)[number]["key"]>("all");

  const filtered = notifications.filter((n) => {
    if (filter === "unread") return !n.isRead;
    if (filter === "handover") return n.type === "handover" || n.type === "custody";
    if (filter !== "all") return n.type === filter;
    return true;
  });

  const hasRead = notifications.some((n) => n.isRead);

  return (
    <DashboardShell
      mode="student"
      title="Notifications"
      subtitle="Live real-time stream for AI matches, ownership reviews, and supervised handovers."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              liveConnected
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-line bg-surface text-ink-muted"
            }`}
          >
            <Radio
              className={`h-3.5 w-3.5 ${liveConnected ? "animate-pulse text-emerald-600" : ""}`}
            />
            {liveConnected ? "Live Stream Connected" : "Connecting..."}
          </span>

          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={markAllRead}
              leftIcon={<CheckCheck className="h-4 w-4" />}
            >
              Mark all read ({unreadCount})
            </Button>
          )}

          {hasRead && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearRead}
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            >
              Clear read
            </Button>
          )}
        </div>
      }
    >
      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === f.key
                ? "bg-navy text-white"
                : "border border-line bg-surface text-ink-muted hover:text-ink"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title={
            filter === "unread"
              ? "All caught up!"
              : "No notifications in this view"
          }
          description="New matches, claim decisions, and custody updates arrive here instantaneously without refreshing."
        />
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {filtered.map((n) => (
              <motion.div
                key={n._id}
                layout
                initial={{ opacity: 0, y: -8, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                <Card
                  padding="sm"
                  className={`p-5 transition-colors ${
                    !n.isRead
                      ? "border-royal-200 border-l-4 border-l-royal bg-royal-50/35"
                      : ""
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        {!n.isRead && (
                          <span className="h-2 w-2 rounded-full bg-royal animate-pulse" />
                        )}
                        <Badge
                          tone={
                            n.type === "match"
                              ? "royal"
                              : n.type === "handover" || n.type === "custody"
                              ? "success"
                              : "neutral"
                          }
                        >
                          {n.type}
                        </Badge>
                        <span className="text-xs text-ink-subtle">
                          {formatRelativeTime(n.createdAt)}
                        </span>
                      </div>
                      <h2 className="mt-2 font-display text-sm font-semibold text-ink">
                        {n.title}
                      </h2>
                      <p className="mt-1 text-sm text-ink-muted">{n.message}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!n.isRead && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => markRead(n._id)}
                        >
                          Mark read
                        </Button>
                      )}
                      {n.link && (
                        <Link
                          href={n.link}
                          onClick={() => !n.isRead && markRead(n._id)}
                        >
                          <Button
                            variant="outline"
                            size="sm"
                            rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
                          >
                            Open
                          </Button>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteNotification(n._id)}
                        aria-label="Delete notification"
                        className="rounded-lg p-1.5 text-ink-subtle hover:bg-rose-50 hover:text-rose-600 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </DashboardShell>
  );
}
