import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { serializePublicItem } from "@/lib/serializers";
import { findRankedMatches } from "@/lib/ml/matching";
import Item from "@/models/Item";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();

    const myItems = await Item.find({
      reportedBy: auth.user._id,
      status: { $in: ["open", "matched", "claim_pending"] },
    })
      .select("+textEmbedding +imageEmbedding")
      .sort({ createdAt: -1 })
      .limit(10);

    const groups = await Promise.all(
      myItems.map(async (source) => {
        const matches = await findRankedMatches(Item, source, 4);
        return {
          sourceItem: serializePublicItem(source),
          matches: matches.map((m) => ({
            item: serializePublicItem(m.item),
            matchScore: m.matchScore,
            breakdown: m.breakdown,
            matchReasons: m.matchReasons,
            usedVectorSearch: m.usedVectorSearch,
          })),
        };
      })
    );

    return NextResponse.json({
      groups,
      weights: {
        imageSimilarity: 35,
        textSimilarity: 30,
        categoryMatch: 20,
        contextProximity: 15,
      },
    });
  } catch (error) {
    console.error("GET /api/matches error:", error);
    return NextResponse.json(
      { error: "Unable to compute smart matches." },
      { status: 500 }
    );
  }
}
