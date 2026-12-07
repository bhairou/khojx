import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeTone =
  | "neutral"
  | "royal"
  | "navy"
  | "lost"
  | "found"
  | "success"
  | "warning"
  | "danger";

const toneStyles: Record<BadgeTone, string> = {
  neutral: "bg-canvas text-ink-muted border-line",
  royal: "bg-royal-50 text-royal-700 border-royal-100",
  navy: "bg-navy text-white border-navy",
  lost: "bg-amber-50 text-amber-800 border-amber-200/80",
  found: "bg-emerald-50 text-emerald-800 border-emerald-200/80",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  warning: "bg-amber-50 text-amber-700 border-amber-200/80",
  danger: "bg-rose-50 text-rose-700 border-rose-200/80",
};

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  dot?: boolean;
}

export function Badge({
  tone = "neutral",
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight whitespace-nowrap",
        toneStyles[tone],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            tone === "lost" || tone === "warning"
              ? "bg-amber-500"
              : tone === "found" || tone === "success"
              ? "bg-emerald-500"
              : tone === "danger"
              ? "bg-rose-500"
              : tone === "royal"
              ? "bg-royal"
              : "bg-ink-muted"
          )}
        />
      )}
      {children}
    </span>
  );
}

export function getItemStatusTone(status: string): BadgeTone {
  switch (status) {
    case "handed_over":
    case "verified":
      return "success";
    case "matched":
    case "claim_pending":
      return "royal";
    case "open":
      return "neutral";
    case "closed":
    case "archived":
      return "neutral";
    default:
      return "neutral";
  }
}

export function getClaimStatusTone(status: string): BadgeTone {
  switch (status) {
    case "verified":
    case "completed":
      return "success";
    case "handover_scheduled":
      return "royal";
    case "pending_review":
    case "verification_requested":
      return "warning";
    case "rejected":
    case "cancelled":
      return "danger";
    default:
      return "neutral";
  }
}
