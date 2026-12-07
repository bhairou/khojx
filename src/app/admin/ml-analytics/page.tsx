"use client";

import * as React from "react";
import { Cpu, Database, RefreshCw, ScanSearch, Sparkles } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import { formatRelativeTime } from "@/lib/utils";

interface MLAnalyticsPayload {
  summary: {
    totalItems: number;
    mlReadyCount: number;
    embeddingCoverage: number;
    withImagesCount: number;
    avgLatencyMs: number;
    totalMatchLogs: number;
    avgMatchScore: number;
    vectorBackend: string;
  };
  detectedObjects: Array<{
    label: string;
    count: number;
    avgConfidence: number;
  }>;
  recentMatchLogs: Array<{
    _id: string;
    matchScore: number;
    imageSimilarity: number;
    textSimilarity: number;
    categoryMatch: number;
    contextProximity: number;
    usedVectorSearch: boolean;
    createdAt: string;
    sourceTitle: string;
    matchedTitle: string;
  }>;
}

export default function MLMatchingAnalyticsPage() {
  const { toast } = useToast();
  const [data, setData] = React.useState<MLAnalyticsPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [reindexing, setReindexing] = React.useState(false);

  const loadAnalytics = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/ml-analytics", { cache: "no-store" });
      if (res.ok) {
        setData(await res.json());
      }
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleBackfill = async () => {
    setReindexing(true);
    try {
      const res = await fetch("/api/admin/ml-analytics", { method: "POST" });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Backfill failed");
      toast({
        type: "success",
        title: `Processed ${resData.processed} item(s)`,
        description: `${resData.ready} ready, ${resData.partial} partial, ${resData.failed} failed.`,
      });
      await loadAnalytics();
    } catch (err) {
      toast({
        type: "error",
        title: "Embedding backfill failed",
        description: err instanceof Error ? err.message : "Try again later.",
      });
    } finally {
      setReindexing(false);
    }
  };

  return (
    <DashboardShell
      mode="admin"
      title="ML Matching Analytics"
      subtitle="Live telemetry for CLIP image recognition, Sentence Transformers semantics, and Vector Search."
      actions={
        <Button
          variant="primary"
          size="sm"
          isLoading={reindexing}
          onClick={handleBackfill}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Backfill Pending Embeddings
        </Button>
      }
    >
      {loading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card padding="sm" className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">Embedding Coverage</p>
                <Database className="h-4 w-4 text-royal" />
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-navy tabular-nums">
                {data?.summary.embeddingCoverage ?? 0}%
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {data?.summary.mlReadyCount ?? 0} of {data?.summary.totalItems ?? 0} items indexed
              </p>
            </Card>

            <Card padding="sm" className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">Avg Inference Time</p>
                <Cpu className="h-4 w-4 text-royal" />
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-navy tabular-nums">
                {data?.summary.avgLatencyMs ?? 0} ms
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Transformers.js ONNX Runtime
              </p>
            </Card>

            <Card padding="sm" className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">Avg Match Score</p>
                <Sparkles className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 font-display text-3xl font-semibold text-navy tabular-nums">
                {data?.summary.avgMatchScore ?? 0}%
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {data?.summary.totalMatchLogs ?? 0} logged ranking comparisons
              </p>
            </Card>

            <Card padding="sm" className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">Vector Engine</p>
                <ScanSearch className="h-4 w-4 text-royal" />
              </div>
              <p className="mt-2 font-display text-base font-semibold text-navy">
                {data?.summary.vectorBackend || "Local Cosine Vector Ranking"}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                35% CLIP · 30% Text · 20% Cat · 15% Context
              </p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h2 className="font-display text-lg font-semibold text-ink mb-4">
                CLIP Item Recognition Distribution
              </h2>
              {data?.detectedObjects.length ? (
                <div className="space-y-3">
                  {data.detectedObjects.map((obj) => (
                    <div
                      key={obj.label}
                      className="flex items-center justify-between rounded-xl border border-line bg-canvas/60 px-4 py-2.5 text-sm"
                    >
                      <span className="font-medium text-ink">{obj.label}</span>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="font-mono text-royal font-semibold">
                          {obj.avgConfidence}% avg conf.
                        </span>
                        <Badge tone="neutral">{obj.count} items</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-ink-muted">
                  Object detection metrics will populate as users upload item photos.
                </p>
              )}
            </Card>

            <Card>
              <h2 className="font-display text-lg font-semibold text-ink mb-4">
                Recent Match Ranking Logs
              </h2>
              {data?.recentMatchLogs.length ? (
                <div className="space-y-3">
                  {data.recentMatchLogs.map((log) => (
                    <div
                      key={log._id}
                      className="rounded-xl border border-line bg-canvas/60 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-ink truncate">
                          {log.sourceTitle} ↔ {log.matchedTitle}
                        </p>
                        <Badge tone="royal">{log.matchScore}%</Badge>
                      </div>
                      <p className="mt-1.5 font-mono text-[11px] text-ink-muted">
                        Img {log.imageSimilarity}% · Text {log.textSimilarity}% · Cat{" "}
                        {log.categoryMatch}% · Zone/Time {log.contextProximity}% ·{" "}
                        {formatRelativeTime(log.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-ink-muted">
                  Match ranking logs appear when opposite-type campus items are compared.
                </p>
              )}
            </Card>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
