import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export function PublicFooter() {
  return (
    <footer className="border-t-2 border-royal bg-navy text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-4">
            <Logo dark />
            <p className="text-sm leading-relaxed text-slate-300 max-w-xs">
              Report it. Find it. Claim it with proof. Hand it over on the record.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-royal-200">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/items" className="text-slate-300 hover:text-white transition-colors">
                  Browse Lost &amp; Found
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="text-slate-300 hover:text-white transition-colors">
                  How Verification Works
                </Link>
              </li>
              <li>
                <Link href="/dashboard/report-lost" className="text-slate-300 hover:text-white transition-colors">
                  Report Lost Item
                </Link>
              </li>
              <li>
                <Link href="/dashboard/report-found" className="text-slate-300 hover:text-white transition-colors">
                  Report Found Item
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-royal-200">
              Student Portal
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/dashboard" className="text-slate-300 hover:text-white transition-colors">
                  Student Dashboard
                </Link>
              </li>
              <li>
                <Link href="/dashboard/smart-matches" className="text-slate-300 hover:text-white transition-colors">
                  Smart Matches
                </Link>
              </li>
              <li>
                <Link href="/dashboard/claims" className="text-slate-300 hover:text-white transition-colors">
                  My Claims
                </Link>
              </li>
              <li>
                <Link href="/dashboard/custody" className="text-slate-300 hover:text-white transition-colors">
                  Custody History
                </Link>
              </li>
              <li>
                <Link href="/dashboard/handover" className="text-slate-300 hover:text-white transition-colors">
                  Supervised Handover
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-royal-200">
              Campus Trust
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/login" className="text-slate-300 hover:text-white transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/register" className="text-slate-300 hover:text-white transition-colors">
                  Register Account
                </Link>
              </li>
              <li>
                <Link href="/forgot-password" className="text-slate-300 hover:text-white transition-colors">
                  Recover Password
                </Link>
              </li>
              <li>
                <Link href="/admin" className="text-slate-300 hover:text-white transition-colors">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Khojx Campus Recovery Network. All rights reserved.</p>
          <p>Zero public exposure of ownership answers · Supervised campus custody ledger</p>
        </div>
      </div>
    </footer>
  );
}
