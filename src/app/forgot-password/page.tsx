"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Lock, Mail } from "lucide-react";
import { AuthSplitLayout } from "@/components/layout/AuthSplitLayout";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/ToastProvider";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [step, setStep] = React.useState<"request" | "reset">("request");
  const [email, setEmail] = React.useState("");
  const [code, setCode] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [devCodeHint, setDevCodeHint] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request", email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to generate reset code");

      if (data.devResetCode) {
        setDevCodeHint(data.devResetCode);
      }
      toast({
        type: "info",
        title: "Reset code issued",
        description: data.message,
      });
      setStep("reset");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset",
          email,
          code,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reset failed");

      toast({
        type: "success",
        title: "Password updated",
        description: "You can now sign in with your new password.",
      });
      router.push("/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      topRightLink={{ href: "/login", label: "Back to sign in" }}
    >
      <Card className="w-full max-w-md p-7 sm:p-9 shadow-card-hover">
          <div className="mb-6">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-royal-50 text-royal">
              <KeyRound className="h-5 w-5" />
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-navy">
              {step === "request" ? "Reset your password" : "Enter verification code"}
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              {step === "request"
                ? "Enter your registered email to receive a one-time recovery code."
                : "Enter the 8-character recovery code and choose a new password."}
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {devCodeHint && (
            <div className="mb-5 rounded-xl border border-royal-100 bg-royal-50 px-4 py-3 text-xs text-royal-700">
              Development reset code:{" "}
              <span className="font-mono font-bold">{devCodeHint}</span>
            </div>
          )}

          {step === "request" ? (
            <form onSubmit={handleRequestCode} className="space-y-4">
              <Input
                label="Campus Email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                leftIcon={<Mail className="h-4 w-4" />}
                placeholder="you@university.edu"
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={submitting}
                className="w-full"
              >
                Send Recovery Code
              </Button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <Input
                label="Recovery Code"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                leftIcon={<KeyRound className="h-4 w-4" />}
                placeholder="e.g., A1B2C3D4"
              />
              <Input
                label="New Password"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                leftIcon={<Lock className="h-4 w-4" />}
                placeholder="Min. 6 characters"
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={submitting}
                className="w-full"
              >
                Update Password
              </Button>
              <button
                type="button"
                onClick={() => setStep("request")}
                className="w-full text-center text-xs font-medium text-ink-muted hover:text-ink"
              >
                Use a different email
              </button>
            </form>
          )}
        </Card>
    </AuthSplitLayout>
  );
}
