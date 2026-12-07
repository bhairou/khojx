"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Hash,
  KeyRound,
  Lock,
  Mail,
  Phone,
  User,
} from "lucide-react";
import { AuthSplitLayout, PortalRoleTabs } from "@/components/layout/AuthSplitLayout";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/components/providers/AppProviders";
import { useToast } from "@/components/ui/ToastProvider";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();
  const { toast } = useToast();

  const initialPortal =
    searchParams.get("portal") === "staff" ? "staff" : "student";
  const [accountType, setAccountType] = React.useState<"student" | "staff">(
    initialPortal
  );
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [studentId, setStudentId] = React.useState("");
  const [department, setDepartment] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [staffInviteCode, setStaffInviteCode] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const isStaff = accountType === "staff";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (isStaff && !staffInviteCode.trim()) {
      setError("Campus Staff invite code is required.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          studentId,
          department,
          phone,
          password,
          accountType,
          staffInviteCode: isStaff ? staffInviteCode : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not create account");
      }

      await refreshUser();
      toast({
        type: "success",
        title: "Account created",
        description:
          data.user.role === "admin"
            ? "Welcome to Khojx! Your Campus Staff console is ready."
            : "Welcome to Khojx! Your student portal is ready.",
      });
      router.push(data.user.role === "admin" ? "/admin" : "/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-xl p-7 sm:p-9 shadow-card-hover">
      <PortalRoleTabs
        value={accountType}
        onChange={(next) => {
          setAccountType(next);
          setError(null);
        }}
        layoutPrefix="register"
      />

      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-navy">
          {isStaff ? "Register Campus Staff Account" : "Create Student Account"}
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          {isStaff
            ? "Authorized campus security and student affairs staff require an invite code."
            : "Join your campus recovery network to report items, verify ownership, and track custody handovers."}
        </p>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Input
            label="Full Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            leftIcon={<User className="h-4 w-4" />}
            placeholder="Aarav Sharma"
          />
        </div>

        <div className="sm:col-span-2">
          <Input
            label={isStaff ? "Staff Email" : "Campus Email"}
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<Mail className="h-4 w-4" />}
            placeholder={isStaff ? "desk.officer@university.edu" : "aarav.sharma@university.edu"}
          />
        </div>

        <Input
          label={isStaff ? "Staff / Badge ID" : "Student ID"}
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
          leftIcon={<Hash className="h-4 w-4" />}
          placeholder={isStaff ? "e.g., SEC-104" : "e.g., 2024CS042"}
        />

        <Input
          label={isStaff ? "Office / Desk Unit" : "Department"}
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          leftIcon={<Building2 className="h-4 w-4" />}
          placeholder={isStaff ? "Campus Security Desk" : "Computer Science"}
        />

        {isStaff && (
          <div className="sm:col-span-2">
            <Input
              label="Campus Staff Invite Code"
              required
              value={staffInviteCode}
              onChange={(e) => setStaffInviteCode(e.target.value)}
              leftIcon={<KeyRound className="h-4 w-4" />}
              placeholder="Enter staff invite code"
              hint="Provided by your campus administrator (configured in STAFF_INVITE_CODE)"
            />
          </div>
        )}

        <div className="sm:col-span-2">
          <Input
            label="Phone Number (Optional)"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            leftIcon={<Phone className="h-4 w-4" />}
            placeholder="+1 (555) 234-5678"
          />
        </div>

        <Input
          label="Password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          leftIcon={<Lock className="h-4 w-4" />}
          placeholder="Min. 6 characters"
        />

        <Input
          label="Confirm Password"
          type="password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          leftIcon={<Lock className="h-4 w-4" />}
          placeholder="Re-enter password"
        />

        <div className="sm:col-span-2 pt-2">
          <Button
            type="submit"
            variant={isStaff ? "navy" : "primary"}
            size="lg"
            isLoading={submitting}
            className="w-full"
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            {isStaff ? "Create Staff Account" : "Create Student Account"}
          </Button>
        </div>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        Already have an account?{" "}
        <Link
          href={isStaff ? "/login?portal=staff" : "/login"}
          className="font-semibold text-royal hover:underline"
        >
          Sign in here
        </Link>
      </p>
    </Card>
  );
}

export default function RegisterPage() {
  return (
    <AuthSplitLayout
      topRightLink={{ href: "/login", label: "Already registered? Sign in" }}
    >
      <Suspense
        fallback={
          <Card className="w-full max-w-xl p-9 text-center text-sm text-ink-muted">
            Loading registration form...
          </Card>
        }
      >
        <RegisterForm />
      </Suspense>
    </AuthSplitLayout>
  );
}
