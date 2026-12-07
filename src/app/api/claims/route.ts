import crypto from "crypto";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { normalizeVerificationAnswer } from "@/lib/utils";
import { serializeClaimForViewer } from "@/lib/serializers";
import Claim from "@/models/Claim";
import Item from "@/models/Item";
import { createAndEmitNotification } from "@/lib/notifications";
import CustodyEvent from "@/models/CustodyEvent";

function hashAnswer(answer: string): string {
  return crypto
    .createHash("sha256")
    .update(normalizeVerificationAnswer(answer))
    .digest("hex");
}

export async function GET(request: Request) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope");
    const status = searchParams.get("status");

    await connectDB();

    const filter: Record<string, unknown> = {};
    if (scope === "all" && auth.user.role === "admin") {
      // Admin sees all claims
    } else {
      filter.claimantId = auth.user._id;
    }

    if (status && status !== "all") {
      filter.status = status;
    }

    const claims = await Claim.find(filter)
      .sort({ createdAt: -1 })
      .populate("itemId")
      .populate("claimantId", "name email studentId department");

    return NextResponse.json({
      claims: claims.map((c) => serializeClaimForViewer(c, auth.user)),
    });
  } catch (error) {
    console.error("GET /api/claims error:", error);
    return NextResponse.json(
      { error: "Unable to load claims." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const itemId = String(body.itemId ?? "");
    const additionalProof = String(body.additionalProof ?? "").trim();
    const proofImageUrl = body.proofImageUrl
      ? String(body.proofImageUrl).trim()
      : undefined;
    const rawAnswers = Array.isArray(body.answers) ? body.answers : [];

    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return NextResponse.json({ error: "Invalid item ID." }, { status: 400 });
    }

    if (!additionalProof || additionalProof.length < 15) {
      return NextResponse.json(
        {
          error:
            "Please provide detailed ownership proof (at least 15 characters).",
        },
        { status: 400 }
      );
    }

    await connectDB();

    // Explicitly select expectedAnswerHash server-side ONLY for scoring; never serialized to client
    const item = await Item.findById(itemId).select(
      "+verificationQuestions.expectedAnswerHash"
    );

    if (!item || !item.isPublished) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    if (String(item.reportedBy) === String(auth.user._id)) {
      return NextResponse.json(
        { error: "You cannot submit a claim on an item you reported yourself." },
        { status: 400 }
      );
    }

    if (item.status === "handed_over" || item.status === "closed") {
      return NextResponse.json(
        { error: "This item has already been returned or closed." },
        { status: 400 }
      );
    }

    const existingActiveClaim = await Claim.findOne({
      itemId: item._id,
      claimantId: auth.user._id,
      status: { $nin: ["rejected", "cancelled"] },
    });

    if (existingActiveClaim) {
      return NextResponse.json(
        { error: "You already have an active claim for this item." },
        { status: 409 }
      );
    }

    const scoredAnswers = item.verificationQuestions.map((q) => {
      const foundAns = rawAnswers.find(
        (a: { questionId?: string; question?: string }) =>
          (a.questionId && String(a.questionId) === String(q._id)) ||
          a.question === q.question
      );
      const userAnswer = String(foundAns?.answer ?? "").trim();
      const isMatched =
        Boolean(q.expectedAnswerHash) &&
        Boolean(userAnswer) &&
        hashAnswer(userAnswer) === q.expectedAnswerHash;

      return {
        questionId: String(q._id),
        question: q.question,
        answer: userAnswer || "No response provided",
        isMatched,
      };
    });

    const verifiableQuestions = item.verificationQuestions.filter((q) =>
      Boolean(q.expectedAnswerHash)
    );
    const matchedCount = scoredAnswers.filter((a) => a.isMatched).length;

    const matchScore =
      verifiableQuestions.length > 0
        ? Math.round((matchedCount / verifiableQuestions.length) * 100)
        : 50; // Base manual review score when no automated hashes exist

    const claim = await Claim.create({
      itemId: item._id,
      claimantId: auth.user._id,
      status: "pending_review",
      answers: scoredAnswers,
      additionalProof,
      proofImageUrl,
      matchScore,
    });

    if (item.status === "open" || item.status === "matched") {
      item.status = "claim_pending";
      await item.save();
    }

    await CustodyEvent.create({
      itemId: item._id,
      claimId: claim._id,
      stage: "audit_note",
      fromParty: auth.user.name,
      toParty: "Verification Review Queue",
      location: item.location,
      handledBy: auth.user._id,
      handledByName: auth.user.name,
      notes: `Ownership verification claim submitted (${scoredAnswers.length} challenge answers).`,
      timestamp: new Date(),
    });

    await createAndEmitNotification({
      userId: item.reportedBy,
      title: "New ownership claim received",
      message: `A campus member submitted an ownership verification claim for "${item.title}".`,
      type: "claim",
      link: `/items/${item._id}`,
    });

    await createAndEmitNotification({
      userId: auth.user._id,
      title: "Claim submitted for review",
      message: `Your claim for "${item.title}" is now in the verification queue.`,
      type: "claim",
      link: `/dashboard/claims/${claim._id}`,
    });

    const populated = await Claim.findById(claim._id)
      .populate("itemId")
      .populate("claimantId", "name email studentId department");

    return NextResponse.json(
      { claim: serializeClaimForViewer(populated || claim, auth.user) },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/claims error:", error);
    return NextResponse.json(
      { error: "Unable to submit ownership claim." },
      { status: 500 }
    );
  }
}
