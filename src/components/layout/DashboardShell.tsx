"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileSearch,
  FolderKanban,
  Handshake,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageMinus,
  PackagePlus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  Users,
  X,
} from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { useAuth } from "@/components/providers/AppProviders";
import { useNotifications } from "@/components/providers/NotificationProvider";
import { Button } from "@/components/ui/Button";
import { PageTransition } from "@/components/motion/MotionPrimitives";
import { cn, getInitials } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}

const STUDENT_NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/smart-matches", label: "Smart Matches", icon: Sparkles },
  { href: "/dashboard/report-lost", label: "Report Lost", icon: PackageMinus },
  { href: "/dashboard/report-found", label: "Report Found", icon: PackagePlus },
  { href: "/dashboard/reports", label: "My Reports", icon: FolderKanban },
  { href: "/dashboard/claims", label: "My Claims", icon: ClipboardCheck },
  { href: "/dashboard/custody", label: "Custody History", icon: History },
  { href: "/dashboard/handover", label: "Supervised Handover", icon: Handshake },
  { href: "/dashboard/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard/profile", label: "Profile", icon: UserCircle2 },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Admin Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "Manage Users", icon: Users },
  { href: "/admin/items", label: "Manage Items", icon: FolderKanban },
  { href: "/admin/lost-items", label: "Lost Items", icon: PackageMinus },
  { href: "/admin/found-items", label: "Found Items", icon: PackagePlus },
  { href: "/admin/claims", label: "Manage Claims", icon: FileSearch },
  { href: "/admin/verifications", label: "Verification Queue", icon: CheckCircle2 },
  { href: "/admin/handovers", label: "Handover Desk", icon: Handshake },
  { href: "/admin/ml-analytics", label: "ML Analytics", icon: Sparkles },
  { href: "/admin/analytics", label: "Reports & Analytics", icon: BarChart3 },
];

export function DashboardShell({
  mode,
  title,
  subtitle,
  actions,
  children,
}: {
  mode: "student" | "admin";
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [quickQuery, setQuickQuery] = React.useState("");

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const navItems = mode === "admin" ? ADMIN_NAV : STUDENT_NAV;

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    router.push(trimmed ? `/items?q=${encodeURIComponent(trimmed)}` : "/items");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-royal border-t-transparent" />
          <p className="text-sm font-medium text-ink-muted">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-royal-50 text-royal">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-semibold text-ink">
            Sign in required
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Please sign in with your campus account to access your Khojx{" "}
            {mode === "admin" ? "administration console" : "student dashboard"}.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link href={`/login?next=${encodeURIComponent(pathname)}`}>
              <Button variant="primary" className="w-full sm:w-auto">
                Sign in
              </Button>
            </Link>
            <Link href="/register">
              <Button variant="outline" className="w-full sm:w-auto">
                Create account
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "admin" && user.role !== "admin") {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-line bg-surface p-8 text-center shadow-card">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-semibold text-ink">
            Administrator access only
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Your account ({user.email}) is registered as a student. Switch to your
            student portal or sign in with an administrator account.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/dashboard">
              <Button variant="primary">Go to Student Dashboard</Button>
            </Link>
            <Link href="/">
              <Button variant="outline">Home</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const sidebarContent = (isCollapsed: boolean) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-line px-4">
        <Logo compact={isCollapsed} href="/" />
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:bg-canvas hover:text-ink"
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        {!isCollapsed && (
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
            {mode === "admin" ? "Admin Console" : "Student Portal"}
          </p>
        )}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={isCollapsed ? item.label : undefined}
                className={cn(
                  "relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "text-white"
                    : "text-ink-muted hover:bg-canvas hover:text-ink",
                  isCollapsed && "justify-center px-2"
                )}
              >
                {active && (
                  <motion.span
                    layoutId={`sidebar-active-pill-${mode}-${isCollapsed ? "c" : "e"}`}
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-navy shadow-xs"
                  />
                )}
                <Icon
                  className={cn(
                    "relative z-10 h-4 w-4 shrink-0",
                    active ? "text-royal-300" : ""
                  )}
                />
                {!isCollapsed && (
                  <span className="relative z-10 truncate">{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-line pt-4">
          {!isCollapsed && (
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
              Switch Workspace
            </p>
          )}
          <div className="space-y-1">
            {mode === "student" && user.role === "admin" && (
              <Link
                href="/admin"
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-royal-700 bg-royal-50/70 hover:bg-royal-50 transition-colors",
                  isCollapsed && "justify-center px-2"
                )}
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                {!isCollapsed && <span>Admin Console</span>}
              </Link>
            )}
            {mode === "admin" && (
              <Link
                href="/dashboard"
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-canvas hover:text-ink transition-colors",
                  isCollapsed && "justify-center px-2"
                )}
              >
                <LayoutDashboard className="h-4 w-4 shrink-0" />
                {!isCollapsed && <span>Student Portal</span>}
              </Link>
            )}
            <Link
              href="/items"
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-muted hover:bg-canvas hover:text-ink transition-colors",
                isCollapsed && "justify-center px-2"
              )}
            >
              <Search className="h-4 w-4 shrink-0" />
              {!isCollapsed && <span>Public Directory</span>}
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-line p-3">
        <div
          className={cn(
            "flex items-center gap-3 rounded-xl bg-canvas p-2.5",
            isCollapsed && "justify-center p-2"
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white">
            {getInitials(user.name)}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink">{user.name}</p>
              <p className="truncate text-[11px] text-ink-muted capitalize">
                {user.role} {user.studentId ? `· ${user.studentId}` : ""}
              </p>
            </div>
          )}
          {!isCollapsed && (
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="rounded-lg p-1.5 text-ink-muted hover:bg-surface hover:text-ink"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas flex">
      {/* Desktop collapsible sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 76 : 264 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="hidden lg:block shrink-0 border-r border-line bg-surface sticky top-0 h-screen"
      >
        {sidebarContent(collapsed)}
      </motion.aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-navy-950/45 backdrop-blur-xs"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-72 bg-surface border-r border-line h-full"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close sidebar"
                className="absolute right-3 top-4 rounded-lg p-1.5 text-ink-muted hover:bg-canvas"
              >
                <X className="h-4 w-4" />
              </button>
              {sidebarContent(false)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-surface/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <form onSubmit={handleSearch} className="hidden sm:flex items-center relative">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-ink-subtle" />
              <input
                type="search"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder="Search campus items..."
                className="h-9 w-64 md:w-80 rounded-xl border border-line bg-canvas pl-9 pr-3 text-sm text-ink placeholder:text-ink-subtle focus:border-royal focus:bg-surface focus:outline-none"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5">
            <Link href="/dashboard/report-lost" className="hidden sm:inline-flex">
              <Button variant="outline" size="sm">
                Report Lost
              </Button>
            </Link>
            <Link href="/dashboard/report-found" className="hidden sm:inline-flex">
              <Button variant="primary" size="sm">
                Report Found
              </Button>
            </Link>
            <Link
              href="/dashboard/notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-muted hover:bg-canvas hover:text-ink"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 24 }}
                  className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-royal px-1 text-[10px] font-semibold text-white"
                >
                  {unreadCount > 9 ? "9+" : unreadCount}
                </motion.span>
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>
              )}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
          </div>

          <PageTransition key={pathname}>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
