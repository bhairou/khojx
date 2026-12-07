import type { IItem } from "@/models/Item";
import type { IClaim } from "@/models/Claim";
import type { IUser } from "@/models/User";

export interface PublicItemDTO {
  _id: string;
  type: "lost" | "found";
  title: string;
  description: string;
  category: string;
  location: string;
  building?: string;
  incidentDate: string;
  dateReported: string;
  imageUrl?: string;
  status: string;
  custodyHolder: string;
  color?: string;
  brand?: string;
  tags: string[];
  detectedObjects: Array<{ label: string; confidence: number }>;
  suggestedCategory?: string;
  mlStatus: string;
  reportedBy?: {
    _id: string;
    name: string;
    department?: string;
  };
  verificationQuestions: Array<{
    _id: string;
    question: string;
    hint?: string;
  }>;
  questionCount: number;
  createdAt: string;
}

/**
 * Strips all private ownership verification answers, private identifying notes,
 * serial numbers, raw embeddings, and sensitive reporter contact info from item payloads.
 */
export function serializePublicItem(
  item: IItem | (Record<string, unknown> & { _id: unknown }),
  options?: { includeQuestions?: boolean }
): PublicItemDTO {
  const raw =
    typeof (item as IItem).toObject === "function"
      ? (item as IItem).toObject()
      : (item as Record<string, unknown>);

  const reporter = raw.reportedBy as
    | { _id?: unknown; name?: string; department?: string }
    | string
    | undefined;

  const questions = Array.isArray(raw.verificationQuestions)
    ? (raw.verificationQuestions as Array<{
        _id?: unknown;
        question: string;
        hint?: string;
      }>)
    : [];

  const detectedObjects = Array.isArray(raw.detectedObjects)
    ? (raw.detectedObjects as Array<{ label: string; confidence: number }>).map((d) => ({
        label: String(d.label),
        confidence: Number(d.confidence),
      }))
    : [];

  return {
    _id: String(raw._id),
    type: raw.type as "lost" | "found",
    title: String(raw.title ?? ""),
    description: String(raw.description ?? ""),
    category: String(raw.category ?? "Other"),
    location: String(raw.location ?? ""),
    building: raw.building ? String(raw.building) : undefined,
    incidentDate: raw.incidentDate
      ? new Date(raw.incidentDate as string | Date).toISOString()
      : new Date().toISOString(),
    dateReported: raw.dateReported
      ? new Date(raw.dateReported as string | Date).toISOString()
      : new Date().toISOString(),
    imageUrl: raw.imageUrl ? String(raw.imageUrl) : undefined,
    status: String(raw.status ?? "open"),
    custodyHolder: String(raw.custodyHolder ?? "reporter"),
    color: raw.color ? String(raw.color) : undefined,
    brand: raw.brand ? String(raw.brand) : undefined,
    tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
    detectedObjects,
    suggestedCategory: raw.suggestedCategory
      ? String(raw.suggestedCategory)
      : undefined,
    mlStatus: String(raw.mlStatus ?? "pending"),
    reportedBy:
      reporter && typeof reporter === "object" && reporter.name
        ? {
            _id: String(reporter._id),
            name: reporter.name,
            department: reporter.department,
          }
        : undefined,
    verificationQuestions: options?.includeQuestions
      ? questions.map((q) => ({
          _id: String(q._id ?? ""),
          question: q.question,
          hint: q.hint,
        }))
      : [],
    questionCount: questions.length,
    createdAt: raw.createdAt
      ? new Date(raw.createdAt as string | Date).toISOString()
      : new Date().toISOString(),
  };
}

export function serializeClaimForViewer(
  claim: IClaim | (Record<string, unknown> & { _id: unknown }),
  viewer: IUser
) {
  const raw =
    typeof (claim as IClaim).toObject === "function"
      ? (claim as IClaim).toObject()
      : (claim as Record<string, unknown>);

  const isAdmin = viewer.role === "admin";
  const claimant = raw.claimantId as
    | { _id?: unknown; name?: string; email?: string; studentId?: string; department?: string }
    | string
    | undefined;
  const claimantIdStr =
    claimant && typeof claimant === "object"
      ? String(claimant._id)
      : String(raw.claimantId ?? "");

  const isClaimant = claimantIdStr === String(viewer._id);

  const item = raw.itemId as
    | (Record<string, unknown> & { _id: unknown })
    | undefined;

  return {
    _id: String(raw._id),
    itemId:
      item && typeof item === "object" && item.title
        ? serializePublicItem(item)
        : String(raw.itemId),
    claimant:
      claimant && typeof claimant === "object" && claimant.name
        ? {
            _id: String(claimant._id),
            name: claimant.name,
            email: isAdmin || isClaimant ? claimant.email : undefined,
            studentId: isAdmin || isClaimant ? claimant.studentId : undefined,
            department: claimant.department,
          }
        : undefined,
    status: String(raw.status),
    answers: Array.isArray(raw.answers)
      ? (raw.answers as Array<{
          questionId?: string;
          question: string;
          answer: string;
          isMatched?: boolean;
        }>)
      : [],
    additionalProof: String(raw.additionalProof ?? ""),
    proofImageUrl: raw.proofImageUrl ? String(raw.proofImageUrl) : undefined,
    matchScore: Number(raw.matchScore ?? 0),
    reviewerNotes: raw.reviewerNotes ? String(raw.reviewerNotes) : undefined,
    handoverCode:
      isAdmin || isClaimant ? (raw.handoverCode ? String(raw.handoverCode) : undefined) : undefined,
    handoverLocation: raw.handoverLocation ? String(raw.handoverLocation) : undefined,
    handoverScheduledAt: raw.handoverScheduledAt
      ? new Date(raw.handoverScheduledAt as string | Date).toISOString()
      : undefined,
    handoverCompletedAt: raw.handoverCompletedAt
      ? new Date(raw.handoverCompletedAt as string | Date).toISOString()
      : undefined,
    supervisorName: raw.supervisorName ? String(raw.supervisorName) : undefined,
    createdAt: raw.createdAt
      ? new Date(raw.createdAt as string | Date).toISOString()
      : new Date().toISOString(),
    updatedAt: raw.updatedAt
      ? new Date(raw.updatedAt as string | Date).toISOString()
      : new Date().toISOString(),
  };
}
