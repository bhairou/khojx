import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { analyzeItemImage, generateTextEmbedding } from "@/lib/ml/pipelines";
import Item from "@/models/Item";
import MatchLog from "@/models/MatchLog";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();

    const [
      totalItems,
      mlReadyCount,
      withImagesCount,
      itemsWithInference,
      matchLogs,
      detectedAgg,
    ] = await Promise.all([
      Item.countDocuments(),
      Item.countDocuments({ mlStatus: "ready" }),
      Item.countDocuments({ imageUrl: { $exists: true, $ne: "" } }),
      Item.find({ mlInferenceMs: { $exists: true } })
        .sort({ mlProcessedAt: -1 })
        .limit(50)
        .select("mlInferenceMs mlStatus detectedObjects"),
      MatchLog.find()
        .sort({ createdAt: -1 })
        .limit(20)
        .populate("sourceItemId", "title type category")
        .populate("matchedItemId", "title type category"),
      Item.aggregate([
        { $unwind: "$detectedObjects" },
        {
          $group: {
            _id: "$detectedObjects.label",
            count: { $sum: 1 },
            avgConfidence: { $avg: "$detectedObjects.confidence" },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
    ]);

    const avgLatencyMs =
      itemsWithInference.length > 0
        ? Math.round(
            itemsWithInference.reduce(
              (acc, item) => acc + (item.mlInferenceMs || 0),
              0
            ) / itemsWithInference.length
          )
        : 0;

    const avgMatchScore =
      matchLogs.length > 0
        ? Math.round(
            matchLogs.reduce((acc, m) => acc + m.matchScore, 0) / matchLogs.length
          )
        : 0;

    const isAtlas = (process.env.MONGODB_URI || "").startsWith("mongodb+srv://");

    return NextResponse.json({
      summary: {
        totalItems,
        mlReadyCount,
        embeddingCoverage:
          totalItems > 0 ? Math.round((mlReadyCount / totalItems) * 100) : 0,
        withImagesCount,
        avgLatencyMs,
        totalMatchLogs: matchLogs.length,
        avgMatchScore,
        vectorBackend: isAtlas
          ? "MongoDB Atlas $vectorSearch"
          : "Local Cosine Vector Ranking",
      },
      detectedObjects: detectedAgg.map((d) => ({
        label: String(d._id),
        count: Number(d.count),
        avgConfidence: Number(Number(d.avgConfidence).toFixed(1)),
      })),
      recentMatchLogs: matchLogs.map((m) => ({
        _id: String(m._id),
        matchScore: m.matchScore,
        imageSimilarity: m.imageSimilarity,
        textSimilarity: m.textSimilarity,
        categoryMatch: m.categoryMatch,
        contextProximity: m.contextProximity,
        usedVectorSearch: m.usedVectorSearch,
        createdAt: m.createdAt.toISOString(),
        sourceTitle:
          m.sourceItemId && typeof m.sourceItemId === "object"
            ? (m.sourceItemId as unknown as { title?: string }).title
            : "Item",
        matchedTitle:
          m.matchedItemId && typeof m.matchedItemId === "object"
            ? (m.matchedItemId as unknown as { title?: string }).title
            : "Match",
      })),
    });
  } catch (error) {
    console.error("GET /api/admin/ml-analytics error:", error);
    return NextResponse.json(
      { error: "Unable to load ML analytics." },
      { status: 500 }
    );
  }
}

export async function POST() {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const pendingItems = await Item.find({
      mlStatus: { $in: ["pending", "failed", "partial"] },
    }).limit(20);

    let processed = 0;
    let ready = 0;
    let partial = 0;
    let failed = 0;
    for (const item of pendingItems) {
      const start = Date.now();
      const semanticText = [
        item.title,
        item.description,
        item.category,
        item.location,
        item.brand,
        item.color,
      ]
        .filter(Boolean)
        .join(". ");

      try {
        const textRes = await generateTextEmbedding(semanticText);
        item.textEmbedding = textRes.embedding;
      } catch (error) {
        console.error(
          `Text embedding backfill failed for item ${item._id}:`,
          error
        );
      }

      if (item.imageUrl) {
        try {
          const imgRes = await analyzeItemImage(item.imageUrl);
          item.imageEmbedding = imgRes.imageEmbedding;
          item.detectedObjects = imgRes.detectedObjects.map((o) => ({
            label: o.label,
            confidence: o.confidence,
          }));
          item.suggestedCategory = imgRes.suggestedCategory;
        } catch (error) {
          console.error(
            `Image embedding backfill failed for item ${item._id}:`,
            error
          );
        }
      }

      const hasTextEmbedding = Boolean(item.textEmbedding?.length);
      const hasImageEmbedding = Boolean(item.imageEmbedding?.length);
      if (hasTextEmbedding && (!item.imageUrl || hasImageEmbedding)) {
        item.mlStatus = "ready";
        ready++;
      } else if (hasTextEmbedding || hasImageEmbedding) {
        item.mlStatus = "partial";
        partial++;
      } else {
        item.mlStatus = "failed";
        failed++;
      }
      item.mlInferenceMs = Date.now() - start;
      item.mlProcessedAt = new Date();
      await item.save();
      processed++;
    }

    return NextResponse.json({ ok: true, processed, ready, partial, failed });
  } catch (error) {
    console.error("POST /api/admin/ml-analytics error:", error);
    return NextResponse.json(
      { error: "Re-indexing failed." },
      { status: 500 }
    );
  }
}
