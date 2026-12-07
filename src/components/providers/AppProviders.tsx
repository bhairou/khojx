"use client";

import * as React from "react";
import { MotionConfig } from "framer-motion";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { NotificationProvider } from "@/components/providers/NotificationProvider";
import { KhojxAssistant } from "@/components/chat/KhojxAssistant";

export interface SessionUser {
  _id: string;
  name: string;
  email: string;
  role: "student" | "admin";
  studentId?: string;
  department?: string;
  phone?: string;
  avatarUrl?: string;
  isVerified: boolean;
  isSuspended: boolean;
  createdAt: string;
}

interface AuthContextValue {
  user: SessionUser | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<SessionUser | null>(null);
  const [loading, setLoading] = React.useState(true);

  const refreshUser = React.useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const logout = React.useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AuthProvider>
          <NotificationProvider>
            {children}
            <KhojxAssistant />
          </NotificationProvider>
        </AuthProvider>
      </ToastProvider>
    </MotionConfig>
  );
}
