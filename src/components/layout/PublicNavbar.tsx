"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  X,
} from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/components/providers/AppProviders";
import { cn, getInitials } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/items", label: "Browse Items" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/dashboard/report-lost", label: "Report Lost" },
  { href: "/dashboard/report-found", label: "Report Found" },
];

const MotionLink = motion.create(Link);

export function PublicNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const prefersReducedMotion = useReducedMotion();

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    await logout();
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b-8 border-navy glass-nav">
      <div className="mx-auto flex h-[60px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-4">
        <div className="flex items-center gap-8">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          >
            <Logo />
          </motion.div>
          <motion.nav
            initial={prefersReducedMotion ? false : "hidden"}
            animate="visible"
            variants={{
              hidden: {},
              visible: {
                transition: { staggerChildren: 0.07, delayChildren: 0.12 },
              },
            }}
            className="hidden md:flex items-center gap-1"
            aria-label="Main"
          >
            {NAV_LINKS.map((link) => {
              const active =
                pathname === link.href ||
                (link.href === "/items" && pathname.startsWith("/items"));
              return (
                <MotionLink
                  key={link.href}
                  href={link.href}
                  variants={{
                    hidden: { opacity: 0, y: 8 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] },
                    },
                  }}
                  whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                  transition={{ duration: 0.18 }}
                  className={cn(
                    "relative rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    active ? "text-royal-700" : "text-ink-muted hover:text-ink"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="public-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-royal-50"
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </MotionLink>
              );
            })}
          </motion.nav>
        </div>

        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="hidden md:flex items-center gap-2.5"
        >
          {loading ? (
            <div className="h-9 w-36 animate-pulse rounded-xl bg-line/70" />
          ) : user ? (
            <>
              {user.role === "admin" && (
                <Link href="/admin">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<ShieldCheck className="h-3.5 w-3.5 text-royal" />}
                  >
                    Admin Console
                  </Button>
                </Link>
              )}
              <Link href="/dashboard">
                <Button
                  variant="navy"
                  size="sm"
                  leftIcon={<LayoutDashboard className="h-3.5 w-3.5" />}
                >
                  Dashboard
                </Button>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:bg-canvas hover:text-ink"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
              <Link
                href="/dashboard/profile"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-royal-50 text-xs font-semibold text-royal-700 border border-royal-100"
                title={user.name}
              >
                {getInitials(user.name)}
              </Link>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link href="/register">
                <Button
                  variant="primary"
                  size="sm"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Get Started
                </Button>
              </Link>
            </>
          )}
        </motion.div>

        <motion.button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
          transition={{ duration: 0.15 }}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </motion.button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-line bg-surface md:hidden"
          >
            <div className="space-y-1 px-4 py-4">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "block rounded-xl px-3.5 py-2.5 text-sm font-medium",
                    pathname === link.href
                      ? "bg-royal-50 text-royal-700"
                      : "text-ink hover:bg-canvas"
                  )}
                >
                  {link.label}
                </Link>
              ))}
              <div className="pt-3 mt-3 border-t border-line flex flex-col gap-2">
                {user ? (
                  <>
                    <Link href="/dashboard">
                      <Button variant="navy" className="w-full" leftIcon={<LayoutDashboard className="h-4 w-4" />}>
                        Student Dashboard
                      </Button>
                    </Link>
                    {user.role === "admin" && (
                      <Link href="/admin">
                        <Button variant="outline" className="w-full" leftIcon={<ShieldCheck className="h-4 w-4" />}>
                          Admin Console
                        </Button>
                      </Link>
                    )}
                    <Button variant="ghost" className="w-full" onClick={handleLogout} leftIcon={<LogOut className="h-4 w-4" />}>
                      Sign out
                    </Button>
                  </>
                ) : (
                  <>
                    <Link href="/login">
                      <Button variant="outline" className="w-full">
                        Sign in
                      </Button>
                    </Link>
                    <Link href="/register">
                      <Button variant="primary" className="w-full" leftIcon={<PlusCircle className="h-4 w-4" />}>
                        Create Campus Account
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
