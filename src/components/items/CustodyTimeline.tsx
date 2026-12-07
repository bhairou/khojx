"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Clock, MapPin, ShieldCheck } from "lucide-react";
import { CUSTODY_STAGE_LABELS } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";

export interface CustodyEventItem {
  _id: string;
  stage: string;
  fromParty: string;
  toParty: string;
  location: string;
  handledByName: string;
  notes?: string;
  signatureCode?: string;
  timestamp: string;
}

export function CustodyTimeline({ events }: { events: CustodyEventItem[] }) {
  if (!events || events.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-ink-muted">
        No custody transfer events recorded yet.
      </div>
    );
  }

  return (
    <ol className="relative space-y-5 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-px before:bg-line">
      {events.map((event, idx) => {
        const isLast = idx === events.length - 1;
        return (
          <motion.li
            key={event._id}
            initial={{ opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-20px" }}
            transition={{
              duration: 0.35,
              delay: idx * 0.06,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative pl-10"
          >
            <motion.span
              initial={{ scale: 0.7 }}
              whileInView={{ scale: 1 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 420, damping: 24, delay: idx * 0.06 }}
              className={`absolute left-0 top-0.5 flex h-8 w-8 items-center justify-center rounded-full border ${
                event.stage === "handed_over" || isLast
                  ? "border-royal-200 bg-royal-50 text-royal"
                  : "border-line bg-surface text-ink-muted"
              }`}
            >
              {event.stage === "handed_over" ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
            </motion.span>

            <div className="rounded-xl border border-line bg-canvas/55 p-4 transition-colors hover:border-line-strong hover:bg-surface">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">
                  {CUSTODY_STAGE_LABELS[event.stage] || event.stage}
                </p>
                <div className="flex items-center gap-2">
                  {event.signatureCode && (
                    <span className="rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-navy">
                      {event.signatureCode}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs text-ink-muted tabular-nums">
                    <Clock className="h-3 w-3" />
                    {formatDateTime(event.timestamp)}
                  </span>
                </div>
              </div>

              <p className="mt-1.5 text-xs text-ink-muted">
                <span className="font-medium text-ink">{event.fromParty}</span>{" "}
                → <span className="font-medium text-ink">{event.toParty}</span>
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-ink-subtle" />
                  {event.location}
                </span>
                <span>· Logged by {event.handledByName}</span>
              </div>

              {event.notes && (
                <p className="mt-2 text-xs text-ink-muted leading-relaxed border-t border-line/70 pt-2">
                  {event.notes}
                </p>
              )}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
