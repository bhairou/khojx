import type { Model } from "mongoose";
import type { IItem } from "@/models/Item";

export interface MatchBreakdown {
  imageSimilarity: number; // 0-100
  textSimilarity: number; // 0-100
  categoryMatch: number; // 0-100
  contextProximity: number; // 0-100
}

export interface RankedMatchResult {
  item: IItem;
  matchScore: number; // 0-100 weighted composite
  breakdown: MatchBreakdown;
  matchReasons: string[];
  usedVectorSearch: boolean;
}

export function cosineSimilarity(a?: number[], b?: number[]): number {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) {
    return 0;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (!denom) return 0;
  // Clamp to [0, 1] for similarity percentage
  return Math.max(0, Math.min(1, dot / denom));
}

function tokenOverlapSimilarity(a: string, b: string): number {
  const tokensA = new Set(
    a
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2)
  );
  const tokensB = new Set(
    b
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2)
  );
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let intersection = 0;
  tokensA.forEach((t) => {
    if (tokensB.has(t)) intersection++;
  });
  return intersection / Math.max(tokensA.size, tokensB.size);
}

/**
 * Intelligent Match Ranking Formula:
 * Match Score =
 *   35% Image Similarity +
 *   30% Text Similarity +
 *   20% Category / Detected Object Match +
 *   15% Campus Location & Time Proximity
 */
export function scoreCandidateMatch(
  source: {
    title: string;
    description: string;
    category: string;
    location: string;
    incidentDate: Date | string;
    textEmbedding?: number[];
    imageEmbedding?: number[];
    detectedObjects?: Array<{ label: string }>;
  },
  candidate: {
    title: string;
    description: string;
    category: string;
    location: string;
    incidentDate: Date | string;
    textEmbedding?: number[];
    imageEmbedding?: number[];
    detectedObjects?: Array<{ label: string }>;
  },
  vectorScoreOverride?: { text?: number; image?: number }
): {
  matchScore: number;
  breakdown: MatchBreakdown;
  matchReasons: string[];
} {
  const reasons: string[] = [];

  // 1. Image Similarity (35%)
  const imgCos =
    typeof vectorScoreOverride?.image === "number"
      ? vectorScoreOverride.image
      : cosineSimilarity(source.imageEmbedding, candidate.imageEmbedding);
  const imageSimPct = Math.round(imgCos * 100);
  if (imageSimPct >= 65) {
    reasons.push(`Strong visual CLIP match (${imageSimPct}%)`);
  }

  // 2. Semantic Text Similarity (30%)
  let textCos =
    typeof vectorScoreOverride?.text === "number"
      ? vectorScoreOverride.text
      : cosineSimilarity(source.textEmbedding, candidate.textEmbedding);

  if (!textCos) {
    textCos = tokenOverlapSimilarity(
      `${source.title} ${source.description}`,
      `${candidate.title} ${candidate.description}`
    );
  }
  const textSimPct = Math.round(textCos * 100);
  if (textSimPct >= 55) {
    reasons.push(`High semantic description similarity (${textSimPct}%)`);
  }

  // 3. Category & Object Detection Match (20%)
  const exactCategory = source.category === candidate.category;
  const sourceLabels = new Set(
    (source.detectedObjects ?? []).map((o) => o.label.toLowerCase())
  );
  const candLabels = (candidate.detectedObjects ?? []).map((o) =>
    o.label.toLowerCase()
  );
  const sharedObject = candLabels.find((l) => sourceLabels.has(l));

  let catScore = 0;
  if (exactCategory && sharedObject) {
    catScore = 1;
    reasons.push(`Same category (${source.category}) & detected ${sharedObject}`);
  } else if (exactCategory) {
    catScore = 0.85;
    reasons.push(`Matching category: ${source.category}`);
  } else if (sharedObject) {
    catScore = 0.7;
    reasons.push(`Detected matching object: ${sharedObject}`);
  }
  const categoryPct = Math.round(catScore * 100);

  // 4. Campus Location & Time Proximity (15%)
  const sameLocation =
    source.location.toLowerCase().trim() === candidate.location.toLowerCase().trim();
  const diffDays = Math.abs(
    (new Date(source.incidentDate).getTime() -
      new Date(candidate.incidentDate).getTime()) /
      86400000
  );
  const timeScore = Number.isFinite(diffDays)
    ? Math.max(0, 1 - Math.min(diffDays, 14) / 14)
    : 0.5;
  const locScore = sameLocation ? 1 : 0.25;
  const contextScore = locScore * 0.65 + timeScore * 0.35;
  const contextPct = Math.round(contextScore * 100);

  if (sameLocation) {
    reasons.push(`Same campus zone: ${source.location}`);
  }

  const weighted =
    0.35 * imgCos + 0.3 * textCos + 0.2 * catScore + 0.15 * contextScore;

  return {
    matchScore: Math.min(100, Math.max(0, Math.round(weighted * 100))),
    breakdown: {
      imageSimilarity: imageSimPct,
      textSimilarity: textSimPct,
      categoryMatch: categoryPct,
      contextProximity: contextPct,
    },
    matchReasons: reasons,
  };
}

function isAtlasCluster(): boolean {
  const uri = process.env.MONGODB_URI || "";
  return uri.startsWith("mongodb+srv://");
}

/**
 * Queries candidate items via MongoDB Atlas Vector Search when available,
 * automatically falling back to cosine similarity over stored embeddings
 * on local MongoDB instances.
 */
export async function findRankedMatches(
  ItemModel: Model<IItem>,
  sourceItem: IItem,
  limit = 6
): Promise<RankedMatchResult[]> {
  const oppositeType = sourceItem.type === "lost" ? "found" : "lost";
  let usedVectorSearch = false;
  const vectorTextScores = new Map<string, number>();
  const vectorImageScores = new Map<string, number>();

  let candidates: IItem[] = [];

  // Attempt MongoDB Atlas $vectorSearch if connected to Atlas and source has embeddings
  if (
    isAtlasCluster() &&
    Array.isArray(sourceItem.textEmbedding) &&
    sourceItem.textEmbedding.length > 0
  ) {
    try {
      const atlasCandidates = await ItemModel.aggregate([
        {
          $vectorSearch: {
            index: "khojx_text_vector_index",
            path: "textEmbedding",
            queryVector: sourceItem.textEmbedding,
            numCandidates: 50,
            limit: 20,
            filter: {
              type: oppositeType,
              isPublished: true,
            },
          },
        },
        {
          $addFields: {
            _vsScore: { $meta: "vectorSearchScore" },
          },
        },
      ]);

      if (atlasCandidates.length > 0) {
        usedVectorSearch = true;
        atlasCandidates.forEach((doc) => {
          vectorTextScores.set(String(doc._id), Number(doc._vsScore ?? 0));
        });
        const ids = atlasCandidates.map((d) => d._id);
        candidates = await ItemModel.find({ _id: { $in: ids } })
          .select("+textEmbedding +imageEmbedding")
          .populate("reportedBy", "name department");
      }
    } catch {
      // Index may not be created on cluster yet; gracefully fall back below
      usedVectorSearch = false;
    }
  }

  if (candidates.length === 0) {
    candidates = await ItemModel.find({
      _id: { $ne: sourceItem._id },
      type: oppositeType,
      isPublished: true,
      status: { $in: ["open", "matched", "claim_pending"] },
    })
      .select("+textEmbedding +imageEmbedding")
      .sort({ createdAt: -1 })
      .limit(80)
      .populate("reportedBy", "name department");
  }

  const ranked = candidates
    .filter((c) => String(c.reportedBy?._id ?? c.reportedBy) !== String(sourceItem.reportedBy?._id ?? sourceItem.reportedBy))
    .map((candidate) => {
      const idStr = String(candidate._id);
      const scored = scoreCandidateMatch(sourceItem, candidate, {
        text: vectorTextScores.get(idStr),
        image: vectorImageScores.get(idStr),
      });
      return {
        item: candidate,
        ...scored,
        usedVectorSearch,
      };
    })
    .filter((r) => r.matchScore >= 18)
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);

  return ranked;
}
