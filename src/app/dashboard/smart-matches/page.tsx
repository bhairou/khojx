"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Cpu, RefreshCw, Sparkles } from "lucide-react";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { AnimatedBar, StaggerContainer, StaggerItem } from "@/components/motion/MotionPrimitives";
import type { PublicItemDTO } from "@/lib/serializers";

interface SmartMatchGroup {
  sourceItem: PublicItemDTO;
  matches: Array<{
    item: PublicItemDTO;
    matchScore: number;
    breakdown: {
      imageSimilarity: number;
      textSimilarity: number;
      categoryMatch: number;
      contextProximity: number;
    };
    matchReasons: string[];
    usedVectorSearch: boolean;
  }>;
}

export default function SmartMatchesDashboardPage() {
  const [groups, setGroups] = React.useState<SmartMatchGroup[]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadMatches = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/matches", { cache: "no-store" });
      const data = await res.json();
      setGroups(data.groups ?? []);
    } catch {
      setGroups([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  return (
    <DashboardShell
      mode="student"
      title="Smart Matches Dashboard"
      subtitle="AI-ranked campus matches combining CLIP image embeddings (35%), Sentence Transformers text semantics (30%), item/category recognition (20%), and location/time proximity (15%)."
      actions={
        <Button
          variant="outline"
          size="sm"
          onClick={loadMatches}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Refresh Ranking
        </Button>
      }
    >
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-2xl" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-5 w-5" />}
          title="No active reports to match yet"
          description="Submit a lost or found item report and Khojx's CLIP + Sentence Transformers matching engine will continuously surface ranked matches here."
          action={
            <div className="flex gap-2.5">
              <Link href="/dashboard/report-lost">
                <Button variant="navy" size="sm">
                  Report Lost Item
                </Button>
              </Link>
              <Link href="/dashboard/report-found">
                <Button variant="primary" size="sm">
                  Report Found Item
                </Button>
              </Link>
            </div>
          }
        />
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <Card key={group.sourceItem._id} className="space-y-5">
              <div className="flex flex-col gap-2 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={group.sourceItem.type === "lost" ? "lost" : "found"}>
                      Your {group.sourceItem.type} report
                    </Badge>
                    <span className="text-xs text-ink-muted">
                      {group.sourceItem.category} · {group.sourceItem.location}
                    </span>
                  </div>
                  <h2 className="mt-1.5 font-display text-lg font-semibold text-navy">
                    {group.sourceItem.title}
                  </h2>
                </div>
                <Link href={`/items/${group.sourceItem._id}`}>
                  <Button variant="ghost" size="sm">
                    View Report
                  </Button>
                </Link>
              </div>

              {group.matches.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line bg-canvas/50 p-5 text-sm text-ink-muted">
                  No opposite-type items scored above the threshold yet. New campus reports are ranked automatically as they arrive.
                </div>
              ) : (
                <StaggerContainer className="grid gap-4 md:grid-cols-2">
                  {group.matches.map((m) => (
                    <StaggerItem
                      key={m.item._id}
                      className="rounded-2xl border border-line bg-canvas/55 p-4 flex flex-col justify-between gap-4 transition-all hover:border-royal-200 hover:bg-surface hover:shadow-card"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge tone={m.item.type === "lost" ? "lost" : "found"} dot>
                              {m.item.type === "lost" ? "Lost" : "Found"}
                            </Badge>
                            {m.usedVectorSearch && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-royal">
                                <Cpu className="h-3 w-3" />
                                Vector Search
                              </span>
                            )}
                          </div>
                          <span className="rounded-lg bg-navy px-2.5 py-1 font-mono text-xs font-bold text-white">
                            {m.matchScore}% Match
                          </span>
                        </div>

                        <Link
                          href={`/items/${m.item._id}`}
                          className="mt-3 block font-display text-base font-semibold text-ink hover:text-royal"
                        >
                          {m.item.title}
                        </Link>
                        <p className="mt-1 text-xs text-ink-muted line-clamp-2">
                          {m.item.description}
                        </p>

                        {/* 4-component breakdown */}
                        <div className="mt-4 grid grid-cols-2 gap-2 text-[11px]">
                          <div className="rounded-lg border border-line bg-surface p-2 space-y-1.5">
                            <div className="flex justify-between text-ink-muted">
                              <span>CLIP Image (35%)</span>
                              <span className="font-mono font-semibold text-ink">
                                {m.breakdown.imageSimilarity}%
                              </span>
                            </div>
                            <div className="h-1 w-full rounded-full bg-canvas overflow-hidden">
                              <AnimatedBar percent={m.breakdown.imageSimilarity} />
                            </div>
                          </div>
                          <div className="rounded-lg border border-line bg-surface p-2 space-y-1.5">
                            <div className="flex justify-between text-ink-muted">
                              <span>Text Semantic (30%)</span>
                              <span className="font-mono font-semibold text-ink">
                                {m.breakdown.textSimilarity}%
                              </span>
                            </div>
                            <div className="h-1 w-full rounded-full bg-canvas overflow-hidden">
                              <AnimatedBar percent={m.breakdown.textSimilarity} delay={0.15} />
                            </div>
                          </div>
                          <div className="rounded-lg border border-line bg-surface p-2 space-y-1.5">
                            <div className="flex justify-between text-ink-muted">
                              <span>Category/Obj (20%)</span>
                              <span className="font-mono font-semibold text-ink">
                                {m.breakdown.categoryMatch}%
                              </span>
                            </div>
                            <div className="h-1 w-full rounded-full bg-canvas overflow-hidden">
                              <AnimatedBar percent={m.breakdown.categoryMatch} className="bg-navy" delay={0.2} />
                            </div>
                          </div>
                          <div className="rounded-lg border border-line bg-surface p-2 space-y-1.5">
                            <div className="flex justify-between text-ink-muted">
                              <span>Zone &amp; Time (15%)</span>
                              <span className="font-mono font-semibold text-ink">
                                {m.breakdown.contextProximity}%
                              </span>
                            </div>
                            <div className="h-1 w-full rounded-full bg-canvas overflow-hidden">
                              <AnimatedBar percent={m.breakdown.contextProximity} className="bg-emerald-500" delay={0.25} />
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-line pt-3">
                        <span className="text-xs text-ink-muted truncate max-w-[200px]">
                          {m.matchReasons[0] || m.item.location}
                        </span>
                        <Link href={`/items/${m.item._id}`}>
                          <Button
                            variant="primary"
                            size="sm"
                            rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
                          >
                            Inspect
                          </Button>
                        </Link>
                      </div>
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              )}
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
