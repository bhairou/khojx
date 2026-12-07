export const ITEM_CATEGORIES = [
  "Electronics",
  "ID & Cards",
  "Keys & Wallets",
  "Bags & Accessories",
  "Books & Notes",
  "Clothing",
  "Sports & Gear",
  "Other",
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const CAMPUS_LOCATIONS = [
  "Central Library",
  "Engineering Block A",
  "Engineering Block B",
  "Student Union Center",
  "Main Cafeteria",
  "Science & Research Hub",
  "Sports Complex",
  "Auditorium & Lecture Hall",
  "North Residence Quad",
  "Campus Transit Hub",
  "Security & Custody Desk",
  "Other Campus Zone",
] as const;

export const ITEM_STATUS_LABELS: Record<string, string> = {
  open: "Open",
  matched: "Potential Match",
  claim_pending: "Claim Under Review",
  verified: "Owner Verified",
  handed_over: "Returned to Owner",
  closed: "Closed",
  archived: "Archived",
};
export const CLAIM_STATUS_LABELS: Record<string, string> = {
  pending_review: "Pending Review",
  verification_requested: "More Proof Needed",
  verified: "Ownership Verified",
  rejected: "Declined",
  handover_scheduled: "Handover Scheduled",
  completed: "Handed Over",
  cancelled: "Cancelled",
};

export const CUSTODY_STAGE_LABELS: Record<string, string> = {
  reported: "Reported on Platform",
  intake_desk: "Received at Campus Desk",
  security_vault: "Secured in Custody Vault",
  verification_approved: "Ownership Verified",
  handover_scheduled: "Supervised Handover Scheduled",
  handed_over: "Returned & Signed Off",
  audit_note: "Custody Audit Entry",
};

export interface CategoryStyle {
  surface: string;
  iconWrap: string;
  iconColor: string;
  pill: string;
}

export const CATEGORY_STYLES: Record<string, CategoryStyle> = {
  Electronics: {
    surface: "from-indigo-50 via-blue-50/70 to-white",
    iconWrap: "bg-indigo-600 text-white border-indigo-500/20",
    iconColor: "text-indigo-700",
    pill: "bg-indigo-50 text-indigo-700 border-indigo-200/70",
  },
  "ID & Cards": {
    surface: "from-sky-50 via-cyan-50/70 to-white",
    iconWrap: "bg-sky-600 text-white border-sky-500/20",
    iconColor: "text-sky-700",
    pill: "bg-sky-50 text-sky-700 border-sky-200/70",
  },
  "Keys & Wallets": {
    surface: "from-amber-50 via-orange-50/70 to-white",
    iconWrap: "bg-amber-500 text-white border-amber-400/20",
    iconColor: "text-amber-700",
    pill: "bg-amber-50 text-amber-800 border-amber-200/70",
  },
  "Bags & Accessories": {
    surface: "from-blue-50 via-royal-50 to-white",
    iconWrap: "bg-royal text-white border-royal-400/20",
    iconColor: "text-royal-700",
    pill: "bg-royal-50 text-royal-700 border-royal-200/70",
  },
  "Books & Notes": {
    surface: "from-emerald-50 via-teal-50/70 to-white",
    iconWrap: "bg-emerald-600 text-white border-emerald-500/20",
    iconColor: "text-emerald-700",
    pill: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
  },
  Clothing: {
    surface: "from-rose-50 via-pink-50/60 to-white",
    iconWrap: "bg-rose-600 text-white border-rose-500/20",
    iconColor: "text-rose-700",
    pill: "bg-rose-50 text-rose-700 border-rose-200/70",
  },
  "Sports & Gear": {
    surface: "from-teal-50 via-emerald-50/60 to-white",
    iconWrap: "bg-teal-600 text-white border-teal-500/20",
    iconColor: "text-teal-700",
    pill: "bg-teal-50 text-teal-700 border-teal-200/70",
  },
  Other: {
    surface: "from-slate-100 via-canvas to-white",
    iconWrap: "bg-navy text-white border-navy/20",
    iconColor: "text-navy",
    pill: "bg-slate-100 text-ink border-line",
  },
};
