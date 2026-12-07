"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Calendar,
  CreditCard,
  Dumbbell,
  KeyRound,
  Laptop,
  MapPin,
  Package,
  Shirt,
} from "lucide-react";
import { Badge, getItemStatusTone } from "@/components/ui/Badge";
import { CATEGORY_STYLES, ITEM_STATUS_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { PublicItemDTO } from "@/lib/serializers";

function CategoryGlyph({ category }: { category: string }) {
  const cls = "h-8 w-8";
  switch (category) {
    case "Electronics":
      return <Laptop className={cls} />;
    case "ID & Cards":
      return <CreditCard className={cls} />;
    case "Keys & Wallets":
      return <KeyRound className={cls} />;
    case "Bags & Accessories":
      return <Briefcase className={cls} />;
    case "Books & Notes":
      return <BookOpen className={cls} />;
    case "Clothing":
      return <Shirt className={cls} />;
    case "Sports & Gear":
      return <Dumbbell className={cls} />;
    default:
      return <Package className={cls} />;
  }
}

export function ItemCard({
  item,
}: {
  item: PublicItemDTO & { semanticScore?: number; matchScore?: number };
}) {
  const isLost = item.type === "lost";
  const aiScore = item.matchScore ?? item.semanticScore;
  const catStyle = CATEGORY_STYLES[item.category] ?? CATEGORY_STYLES.Other;

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-all duration-200 hover:border-line-strong hover:shadow-card-hover"
    >
      {/* Crisp semantic top bar: Amber for Lost, Emerald for Found */}
      <div
        className={`h-1 w-full ${
          isLost ? "bg-amber-500" : "bg-emerald-500"
        }`}
      />

      <Link
        href={`/items/${item._id}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-canvas"
      >
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.imageUrl}
            alt={item.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <div
            className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${catStyle.surface} p-6`}
          >
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl border shadow-card transition-transform duration-300 group-hover:scale-105 ${catStyle.iconWrap}`}
            >
              <CategoryGlyph category={item.category} />
            </div>
            <span
              className={`mt-3 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${catStyle.pill}`}
            >
              {item.category}
            </span>
          </div>
        )}

        <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
          <Badge tone={isLost ? "lost" : "found"} dot>
            {isLost ? "Lost" : "Found"}
          </Badge>
          {typeof aiScore === "number" && (
            <Badge tone="navy">{aiScore}% match</Badge>
          )}
        </div>

        {item.status !== "open" && (
          <div className="absolute right-3.5 top-3.5">
            <Badge tone={getItemStatusTone(item.status)}>
              {ITEM_STATUS_LABELS[item.status] || item.status}
            </Badge>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span className={`font-semibold ${catStyle.iconColor}`}>
            {item.category}
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Calendar className="h-3.5 w-3.5" />
            {formatDate(item.dateReported)}
          </span>
        </div>

        <Link href={`/items/${item._id}`} className="mt-2 block">
          <h3 className="font-display text-base font-semibold text-ink line-clamp-1 group-hover:text-royal transition-colors">
            {item.title}
          </h3>
        </Link>

        <p className="mt-1.5 text-sm text-ink-muted line-clamp-2 leading-relaxed">
          {item.description}
        </p>

        <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-line/80 mt-4">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-ink-muted">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
            <span className="truncate">{item.location}</span>
          </span>

          <Link
            href={`/items/${item._id}`}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-canvas px-2.5 py-1 text-xs font-semibold text-navy hover:bg-royal-50 hover:text-royal transition-colors"
          >
            View details
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
