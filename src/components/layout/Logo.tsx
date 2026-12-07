import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  dark = false,
  compact = false,
}: {
  href?: string;
  dark?: boolean;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 group focus-visible:outline-none"
    >
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-navy text-white shadow-xs transition-transform duration-200 group-hover:scale-[1.03]">
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 2.75L19.5 6.25V11.8C19.5 16.45 16.3 20.4 12 21.75C7.7 20.4 4.5 16.45 4.5 11.8V6.25L12 2.75Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <circle cx="11.2" cy="11.2" r="2.7" stroke="#6386E7" strokeWidth="1.8" />
          <path
            d="M13.3 13.3L15.6 15.6"
            stroke="#6386E7"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              "font-display text-lg font-semibold tracking-tight",
              dark ? "text-white" : "text-navy"
            )}
          >
            Khojx
          </span>
          <span
            className={cn(
              "text-[10px] font-medium uppercase tracking-[0.14em]",
              dark ? "text-slate-300" : "text-ink-muted"
            )}
          >
            Campus Custody
          </span>
        </span>
      )}
    </Link>
  );
}
