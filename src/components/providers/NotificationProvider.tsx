"use client";

import * as React from "react";
import { useAuth } from "@/components/providers/AppProviders";
import { useToast } from "@/components/ui/ToastProvider";
import type { LiveNotificationDTO } from "@/lib/notifications";

interface NotificationContextValue {
  notifications: LiveNotificationDTO[];
  unreadCount: number;
  liveConnected: boolean;
  loading: boolean;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearRead: () => Promise<void>;
  refresh: () => Promise<void>;
}

const NotificationContext = React.createContext<NotificationContextValue | null>(
  null
);

export function NotificationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [notifications, setNotifications] = React.useState<LiveNotificationDTO[]>(
    []
  );
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [liveConnected, setLiveConnected] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const refresh = React.useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications ?? []);
        setUnreadCount(data.unreadCount ?? 0);
      }
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [user]);

  React.useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      setLiveConnected(false);
      return;
    }

    let es: EventSource | null = null;
    setLoading(true);

    try {
      es = new EventSource("/api/notifications/stream");

      es.addEventListener("snapshot", (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data);
          setNotifications(data.notifications ?? []);
          setUnreadCount(data.unreadCount ?? 0);
          setLiveConnected(true);
          setLoading(false);
        } catch {
          // ignore
        }
      });

      es.addEventListener("notification", (event) => {
        try {
          const item = JSON.parse((event as MessageEvent).data) as LiveNotificationDTO;
          setNotifications((prev) => {
            if (prev.some((n) => n._id === item._id)) return prev;
            return [item, ...prev].slice(0, 50);
          });
          setUnreadCount((c) => c + (item.isRead ? 0 : 1));
          toast({
            type: item.type === "claim" || item.type === "handover" ? "success" : "info",
            title: item.title,
            description: item.message,
          });
        } catch {
          // ignore
        }
      });

      es.addEventListener("sync", (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data) as {
            unreadCount?: number;
            markAll?: boolean;
            readId?: string;
            deletedId?: string;
          };
          if (typeof data.unreadCount === "number") {
            setUnreadCount(data.unreadCount);
          }
          if (data.markAll) {
            setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
          } else if (data.readId) {
            setNotifications((prev) =>
              prev.map((n) =>
                n._id === data.readId ? { ...n, isRead: true } : n
              )
            );
          }
          if (data.deletedId) {
            setNotifications((prev) =>
              prev.filter((n) => n._id !== data.deletedId)
            );
          }
        } catch {
          // ignore
        }
      });

      es.onerror = () => {
        setLiveConnected(false);
        setLoading(false);
      };
    } catch {
      refresh();
    }

    return () => {
      es?.close();
      setLiveConnected(false);
    };
  }, [user, toast, refresh]);

  const markRead = React.useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      const data = await res.json();
      setUnreadCount(data.unreadCount ?? 0);
    }
  }, []);

  const markAllRead = React.useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    if (res.ok) {
      toast({ type: "success", title: "All notifications marked as read" });
    }
  }, [toast]);

  const deleteNotification = React.useCallback(async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    const res = await fetch(`/api/notifications?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = await res.json();
      setUnreadCount(data.unreadCount ?? 0);
    }
  }, []);

  const clearRead = React.useCallback(async () => {
    setNotifications((prev) => prev.filter((n) => !n.isRead));
    const res = await fetch("/api/notifications?clearRead=true", {
      method: "DELETE",
    });
    if (res.ok) {
      toast({ type: "info", title: "Cleared read notifications" });
    }
  }, [toast]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        liveConnected,
        loading,
        markRead,
        markAllRead,
        deleteNotification,
        clearRead,
        refresh,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const ctx = React.useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used inside NotificationProvider");
  }
  return ctx;
}
