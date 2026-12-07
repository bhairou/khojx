import crypto from "crypto";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { normalizeVerificationAnswer } from "@/lib/utils";
import { serializePublicItem } from "@/lib/serializers";
import { analyzeItemImage, generateTextEmbedding } from "@/lib/ml/pipelines";
import { cosineSimilarity, findRankedMatches } from "@/lib/ml/matching";
import Item from "@/models/Item";
import CustodyEvent from "@/models/CustodyEvent";
import { createAndEmitNotification } from "@/lib/notifications";
import MatchLog from "@/models/MatchLog";

export const runtime = "nodejs";

function hashExpectedAnswer(answer: string): string {
  const normalized = normalizeVerificationAnswer(answer);
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const semantic = searchParams.get("semantic") === "true";
    const type = searchParams.get("type")?.trim() ?? "";
    const category = searchParams.get("category")?.trim() ?? "";
    const location = searchParams.get("location")?.trim() ?? "";
    const status = searchParams.get("status")?.trim() ?? "";
    const mine = searchParams.get("mine") === "true";
    const includeAll = searchParams.get("all") === "true";
    const sort = searchParams.get("sort") === "oldest" ? 1 : -1;
    const limit = Math.min(Number(searchParams.get("limit") || 24), 100);
    const page = Math.max(Number(searchParams.get("page") || 1), 1);

    await connectDB();

    const user = await getCurrentUser();
    const filter: Record<string, unknown> = {};

    if (mine) {
      if (!user) {
        return NextResponse.json(
          { error: "Authentication required" },
          { status: 401 }
        );
      }
      filter.reportedBy = user._id;
    } else if (!(includeAll && user?.role === "admin")) {
      filter.isPublished = true;
    }

    if (type === "lost" || type === "found") {
      filter.type = type;
    }
    if (category && category !== "all") {
      filter.category = category;
    }
    if (location && location !== "all") {
      filter.location = location;
    }
    if (status && status !== "all") {
      filter.status = status;
    }

    // Semantic Search powered by Sentence Transformers (Xenova/all-MiniLM-L6-v2)
    if (q && semantic) {
      try {
        const { embedding: queryVec } = await generateTextEmbedding(q);
        const candidates = await Item.find(filter)
          .select("+textEmbedding")
          .sort({ createdAt: -1 })
          .limit(120)
          .populate("reportedBy", "name department");

        const scored = candidates
          .map((item) => {
            const sim = cosineSimilarity(queryVec, item.textEmbedding);
            const fallbackBoost =
              item.title.toLowerCase().includes(q.toLowerCase()) ||
              item.description.toLowerCase().includes(q.toLowerCase())
                ? 0.45
                : 0;
            const score = Math.max(sim, fallbackBoost);
            return { item, score };
          })
          .filter((r) => r.score >= 0.24)
          .sort((a, b) => b.score - a.score);

        const paged = scored.slice((page - 1) * limit, page * limit);
        return NextResponse.json({
          items: paged.map((r) => ({
            ...serializePublicItem(r.item),
            semanticScore: Math.round(r.score * 100),
          })),
          semanticUsed: true,
          pagination: {
            total: scored.length,
            page,
            limit,
            totalPages: Math.max(1, Math.ceil(scored.length / limit)),
          },
        });
      } catch (mlErr) {
        console.warn("Semantic search fallback to keyword regex:", mlErr);
      }
    }

    if (q) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { title: regex },
        { description: regex },
        { category: regex },
        { location: regex },
        { brand: regex },
        { color: regex },
        { tags: regex },
      ];
    }

    const [items, total] = await Promise.all([
      Item.find(filter)
        .sort({ createdAt: sort })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("reportedBy", "name department"),
      Item.countDocuments(filter),
    ]);

    return NextResponse.json({
      items: items.map((item) => serializePublicItem(item)),
      semanticUsed: false,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("GET /api/items error:", error);
    return NextResponse.json(
      { error: "Unable to load items right now." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const type = body.type === "found" ? "found" : "lost";
    const title = String(body.title ?? "").trim();
    const description = String(body.description ?? "").trim();
    const category = String(body.category ?? "").trim();
    const location = String(body.location ?? "").trim();
    const building = body.building ? String(body.building).trim() : undefined;
    const incidentDateRaw = body.incidentDate
      ? new Date(body.incidentDate)
      : new Date();
    const imageUrl = body.imageUrl ? String(body.imageUrl).trim() : undefined;
    const color = body.color ? String(body.color).trim() : undefined;
    const brand = body.brand ? String(body.brand).trim() : undefined;
    const serialLast4 = body.serialLast4
      ? String(body.serialLast4).trim()
      : undefined;
    const privateIdentifyingNotes = body.privateIdentifyingNotes
      ? String(body.privateIdentifyingNotes).trim()
      : undefined;
    const custodyHolder =
      body.custodyHolder === "campus_security" ||
      body.custodyHolder === "student_affairs"
        ? body.custodyHolder
        : "reporter";

    if (!title || title.length < 3) {
      return NextResponse.json(
        { error: "Please provide a clear item title (at least 3 characters)." },
        { status: 400 }
      );
    }

    if (!description || description.length < 10) {
      return NextResponse.json(
        { error: "Please add a detailed description (at least 10 characters)." },
        { status: 400 }
      );
    }

    if (!category || !location) {
      return NextResponse.json(
        { error: "Category and campus location are required." },
        { status: 400 }
      );
    }

    const rawQuestions = Array.isArray(body.verificationQuestions)
      ? body.verificationQuestions
      : [];

    const verificationQuestions = rawQuestions
      .filter(
        (q: { question?: string }) =>
          typeof q?.question === "string" && q.question.trim().length > 2
      )
      .slice(0, 5)
      .map((q: { question: string; expectedAnswer?: string; hint?: string }) => ({
        question: q.question.trim(),
        expectedAnswerHash:
          typeof q.expectedAnswer === "string" && q.expectedAnswer.trim()
            ? hashExpectedAnswer(q.expectedAnswer)
            : undefined,
        hint:
          typeof q.hint === "string" && q.hint.trim() ? q.hint.trim() : undefined,
      }));

    const tags = Array.isArray(body.tags)
      ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean).slice(0, 8)
      : [];

    await connectDB();

    // Generate text/image embeddings and CLIP-based item recognition.
    let textEmbedding: number[] | undefined;
    let imageEmbedding: number[] | undefined;
    let detectedObjects: Array<{ label: string; confidence: number }> = [];
    let suggestedCategory: string | undefined;
    let mlStatus: "pending" | "ready" | "partial" | "failed" = "pending";
    const mlStart = Date.now();

    const semanticText = [title, description, category, location, brand, color]
      .filter(Boolean)
      .join(". ");

    const [textResult, imageResult] = await Promise.allSettled([
      generateTextEmbedding(semanticText),
      imageUrl ? analyzeItemImage(imageUrl) : Promise.resolve(null),
    ]);

    if (textResult.status === "fulfilled") {
      textEmbedding = textResult.value.embedding;
    }

    if (imageResult.status === "fulfilled" && imageResult.value) {
      imageEmbedding = imageResult.value.imageEmbedding;
      detectedObjects = imageResult.value.detectedObjects.map((o) => ({
        label: o.label,
        confidence: o.confidence,
      }));
      suggestedCategory = imageResult.value.suggestedCategory;
    }

    if (textEmbedding && (!imageUrl || imageEmbedding)) {
      mlStatus = "ready";
    } else if (textEmbedding || imageEmbedding) {
      mlStatus = "partial";
    } else {
      mlStatus = "failed";
    }

    const mlInferenceMs = Date.now() - mlStart;

    const item = await Item.create({
      type,
      title,
      description,
      category,
      location,
      building,
      incidentDate: Number.isNaN(incidentDateRaw.getTime())
        ? new Date()
        : incidentDateRaw,
      dateReported: new Date(),
      imageUrl,
      status: "open",
      reportedBy: auth.user._id,
      custodyHolder,
      verificationQuestions,
      privateIdentifyingNotes,
      color,
      brand,
      serialLast4,
      tags,
      isPublished: true,
      textEmbedding,
      imageEmbedding,
      detectedObjects,
      suggestedCategory,
      mlStatus,
      mlInferenceMs,
      mlProcessedAt: new Date(),
    });

    await CustodyEvent.create({
      itemId: item._id,
      stage: custodyHolder === "reporter" ? "reported" : "intake_desk",
      fromParty: auth.user.name,
      toParty:
        custodyHolder === "campus_security"
          ? "Campus Security Desk"
          : custodyHolder === "student_affairs"
          ? "Student Affairs Custody Desk"
          : `${auth.user.name} (Reporter)`,
      location: building ? `${location} · ${building}` : location,
      handledBy: auth.user._id,
      handledByName: auth.user.name,
      notes:
        type === "found"
          ? "Found item logged with ownership verification challenge."
          : "Lost item report published for AI campus matching.",
      signatureCode: `KX-${String(item._id).slice(-6).toUpperCase()}`,
      timestamp: new Date(),
    });

    // Run Intelligent Match Ranking Engine against opposite-type open items
    const rankedMatches = await findRankedMatches(Item, item, 3);
    const oppositeType = type === "lost" ? "found" : "lost";

    for (const match of rankedMatches) {
      await MatchLog.create({
        sourceItemId: item._id,
        matchedItemId: match.item._id,
        matchScore: match.matchScore,
        imageSimilarity: match.breakdown.imageSimilarity,
        textSimilarity: match.breakdown.textSimilarity,
        categoryMatch: match.breakdown.categoryMatch,
        contextProximity: match.breakdown.contextProximity,
        usedVectorSearch: match.usedVectorSearch,
      });

      await createAndEmitNotification({
        userId: match.item.reportedBy?._id ?? match.item.reportedBy,
        title: `${match.matchScore}% AI match in ${category}`,
        message: `A ${type} "${title}" near ${location} matched your "${match.item.title}" (${match.matchScore}% composite score).`,
        type: "match",
        link: `/items/${item._id}`,
      });
    }

    if (rankedMatches.length > 0) {
      await createAndEmitNotification({
        userId: auth.user._id,
        title: `${rankedMatches.length} AI Smart Match${rankedMatches.length > 1 ? "es" : ""} found`,
        message: `Top match: "${rankedMatches[0].item.title}" (${oppositeType}) at ${rankedMatches[0].matchScore}% similarity.`,
        type: "match",
        link: `/dashboard/smart-matches`,
      });
    }

    const populated = await Item.findById(item._id).populate(
      "reportedBy",
      "name department"
    );

    return NextResponse.json(
      {
        item: serializePublicItem(populated || item),
        smartMatchesFound: rankedMatches.length,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/items error:", error);
    return NextResponse.json(
      { error: "Unable to submit report. Please check your details." },
      { status: 500 }
    );
  }
}
