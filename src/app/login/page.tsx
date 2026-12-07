"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { AuthSplitLayout, PortalRoleTabs } from "@/components/layout/AuthSplitLayout";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/components/providers/AppProviders";
import { useToast } from "@/components/ui/ToastProvider";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();
  const { toast } = useToast();

  const initialPortal =
    searchParams.get("portal") === "staff" ? "staff" : "student";
  const [portal, setPortal] = React.useState<"student" | "staff">(initialPortal);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const isStaff = portal === "staff";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          portalRole: isStaff ? "admin" : "student",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Invalid credentials");
      }

      await refreshUser();
      toast({
        type: "success",
        title: `Welcome back, ${data.user.name}`,
        description:
          data.user.role === "admin"
            ? "Signed in to Khojx Campus Staff Console."
            : "Signed in to your Khojx student account.",
      });

      const nextUrl = searchParams.get("next");
      if (nextUrl && nextUrl.startsWith("/")) {
        router.push(nextUrl);
      } else if (data.user.role === "admin" && isStaff) {
        router.push("/admin");
      } else if (data.user.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-md p-7 sm:p-9 shadow-card-hover">
      <PortalRoleTabs
        value={portal}
        onChange={(next) => {
          setPortal(next);
          setError(null);
        }}
        layoutPrefix="login"
      />

      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-navy">
          {isStaff ? "Campus Staff Sign In" : "Student Sign In"}
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          {isStaff
            ? "Verify ownership claims, manage custody vaults, and supervise desk handovers."
            : "Access your lost & found reports, ownership claims, and handover codes."}
        </p>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label={isStaff ? "Staff Email" : "Campus Email"}
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leftIcon={<Mail className="h-4 w-4" />}
          placeholder={isStaff ? "staff@university.edu" : "you@university.edu"}
        />

        <div>
          <Input
            label="Password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leftIcon={<Lock className="h-4 w-4" />}
            placeholder="Enter your password"
          />
          <div className="mt-2 flex justify-end">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-royal hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          variant={isStaff ? "navy" : "primary"}
          size="lg"
          isLoading={submitting}
          className="w-full"
          rightIcon={<ArrowRight className="h-4 w-4" />}
        >
          {isStaff ? "Sign In to Admin Console" : "Sign In to Student Portal"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        New to Khojx?{" "}
        <Link
          href={isStaff ? "/register?portal=staff" : "/register"}
          className="font-semibold text-royal hover:underline"
        >
          {isStaff ? "Register a Campus Staff account" : "Create a campus account"}
        </Link>
      </p>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <AuthSplitLayout
      topRightLink={{ href: "/items", label: "Browse public items" }}
    >
      <Suspense
        fallback={
          <Card className="w-full max-w-md p-9 text-center text-sm text-ink-muted">
            Loading sign-in form...
          </Card>
        }
      >
        <LoginForm />
      </Suspense>
    </AuthSplitLayout>
  );
}
