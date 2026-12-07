"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { ImageUploader } from "@/components/items/ImageUploader";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import type { PublicItemDTO } from "@/lib/serializers";

export default function ClaimOwnershipVerificationPage() {
  const params = useParams<{ itemId: string }>();
  const router = useRouter();
  const { toast } = useToast();

  const [item, setItem] = React.useState<PublicItemDTO | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [additionalProof, setAdditionalProof] = React.useState("");
  const [proofImageUrl, setProofImageUrl] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!params?.itemId) return;
    fetch(`/api/items/${params.itemId}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setItem(d?.item ?? null))
      .catch(() => setItem(null))
      .finally(() => setLoading(false));
  }, [params?.itemId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) return;

    if (additionalProof.trim().length < 15) {
      toast({
        type: "error",
        title: "More proof required",
        description: "Please describe your ownership proof in at least 15 characters.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const formattedAnswers = item.verificationQuestions.map((q) => ({
        questionId: q._id,
        question: q.question,
        answer: answers[q._id] || "",
      }));

      const res = await fetch("/api/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          itemId: item._id,
          answers: formattedAnswers,
          additionalProof,
          proofImageUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to submit claim");
      }

      toast({
        type: "success",
        title: "Ownership claim submitted",
        description: "You can monitor review updates on your Claim Status page.",
      });
      router.push(`/dashboard/claims/${data.claim._id}`);
    } catch (err) {
      toast({
        type: "error",
        title: "Submission failed",
        description: err instanceof Error ? err.message : "Please check your inputs.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell
      mode="student"
      title="Claim Ownership Verification"
      subtitle="Answer confidential verification questions and attach supporting proof."
      actions={
        <Link href={`/items/${params?.itemId}`}>
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to Item
          </Button>
        </Link>
      }
    >
      {loading ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : !item ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-ink-muted">Item could not be loaded.</p>
        </Card>
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-royal">
                <LockKeyhole className="h-4 w-4" />
                Verification Challenge
              </div>
              <h2 className="mt-2 font-display text-xl font-semibold text-ink">
                {item.title}
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Your answers are evaluated securely and shared only with campus review
                administrators.
              </p>

              {item.verificationQuestions.length > 0 ? (
                <div className="mt-6 space-y-4">
                  {item.verificationQuestions.map((q, idx) => (
                    <div
                      key={q._id || idx}
                      className="rounded-xl border border-line bg-canvas/60 p-4"
                    >
                      <Input
                        label={`Challenge ${idx + 1}: ${q.question}`}
                        required
                        hint={q.hint ? `Hint: ${q.hint}` : undefined}
                        value={answers[q._id] || ""}
                        onChange={(e) =>
                          setAnswers((prev) => ({
                            ...prev,
                            [q._id]: e.target.value,
                          }))
                        }
                        placeholder="Enter your exact answer..."
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-xl border border-line bg-canvas/60 p-4 text-sm text-ink-muted">
                  This listing has no preset challenge questions. Provide detailed
                  identifying proof below for manual review.
                </div>
              )}

              <div className="mt-6">
                <Textarea
                  label="Additional Ownership Proof"
                  required
                  value={additionalProof}
                  onChange={(e) => setAdditionalProof(e.target.value)}
                  placeholder="Describe unique scratches, serial digits, contents inside a bag, purchase receipt details, or exact time/location lost..."
                />
              </div>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  Target Listing
                </span>
                <Badge tone={item.type === "lost" ? "lost" : "found"}>
                  {item.type === "lost" ? "Lost" : "Found"}
                </Badge>
              </div>
              <p className="font-display text-base font-semibold text-ink">
                {item.title}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {item.category} · {item.location}
              </p>
            </Card>

            <Card>
              <ImageUploader
                value={proofImageUrl}
                onChange={setProofImageUrl}
                label="Supporting Evidence Photo (Optional)"
              />
            </Card>

            <Card className="space-y-3">
              <div className="flex items-start gap-2 text-xs text-ink-muted">
                <ShieldCheck className="h-4 w-4 shrink-0 text-royal mt-0.5" />
                <span>
                  False claims are logged and reviewed by campus administration.
                </span>
              </div>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={submitting}
                className="w-full"
              >
                Submit Ownership Claim
              </Button>
            </Card>
          </div>
        </form>
      )}
    </DashboardShell>
  );
}
