import crypto from "crypto";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { serializeClaimForViewer } from "@/lib/serializers";
import Claim from "@/models/Claim";
import Item from "@/models/Item";
import CustodyEvent from "@/models/CustodyEvent";
import { createAndEmitNotification } from "@/lib/notifications";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid claim ID." }, { status: 400 });
    }

    await connectDB();
    const claim = await Claim.findById(id)
      .populate("itemId")
      .populate("claimantId", "name email studentId department");

    if (!claim) {
      return NextResponse.json({ error: "Claim not found." }, { status: 404 });
    }

    const claimantId =
      typeof claim.claimantId === "object" && claim.claimantId !== null
        ? String((claim.claimantId as { _id: unknown })._id)
        : String(claim.claimantId);

    const isAdmin = auth.user.role === "admin";
    const isClaimant = claimantId === String(auth.user._id);

    if (!isAdmin && !isClaimant) {
      return NextResponse.json(
        { error: "You do not have permission to view this claim." },
        { status: 403 }
      );
    }

    const itemId =
      typeof claim.itemId === "object" && claim.itemId !== null
        ? String((claim.itemId as { _id: unknown })._id)
        : String(claim.itemId);

    const custodyEvents = await CustodyEvent.find({ itemId }).sort({
      timestamp: 1,
    });

    return NextResponse.json({
      claim: serializeClaimForViewer(claim, auth.user),
      custodyEvents: custodyEvents.map((e) => ({
        _id: String(e._id),
        stage: e.stage,
        fromParty: e.fromParty,
        toParty: e.toParty,
        location: e.location,
        handledByName: e.handledByName,
        notes: e.notes,
        signatureCode: e.signatureCode,
        timestamp: e.timestamp.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/claims/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to load claim details." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid claim ID." }, { status: 400 });
    }

    await connectDB();
    const claim = await Claim.findById(id);
    if (!claim) {
      return NextResponse.json({ error: "Claim not found." }, { status: 404 });
    }

    const item = await Item.findById(claim.itemId);
    if (!item) {
      return NextResponse.json({ error: "Related item not found." }, { status: 404 });
    }

    const body = await request.json();
    const isAdmin = auth.user.role === "admin";
    const isClaimant = String(claim.claimantId) === String(auth.user._id);

    if (!isAdmin && !isClaimant) {
      return NextResponse.json(
        { error: "Unauthorized action." },
        { status: 403 }
      );
    }

    // Claimant can cancel or submit additional proof when requested
    if (!isAdmin) {
      if (body.action === "cancel") {
        claim.status = "cancelled";
        await claim.save();
        if (item.status === "claim_pending") {
          item.status = "open";
          await item.save();
        }
      } else if (
        body.action === "update_proof" &&
        typeof body.additionalProof === "string" &&
        body.additionalProof.trim().length >= 10
      ) {
        claim.additionalProof = body.additionalProof.trim();
        claim.status = "pending_review";
        await claim.save();
      } else {
        return NextResponse.json(
          { error: "Only administrators can approve or schedule handovers." },
          { status: 403 }
        );
      }

      const populated = await Claim.findById(claim._id)
        .populate("itemId")
        .populate("claimantId", "name email studentId department");
      return NextResponse.json({
        claim: serializeClaimForViewer(populated || claim, auth.user),
      });
    }

    // Admin actions
    const nextStatus = String(body.status ?? "");
    const reviewerNotes =
      typeof body.reviewerNotes === "string" ? body.reviewerNotes.trim() : undefined;

    if (reviewerNotes !== undefined) {
      claim.reviewerNotes = reviewerNotes;
    }
    claim.reviewerId = auth.user._id;

    if (nextStatus === "verified") {
      claim.status = "verified";
      if (!claim.handoverCode) {
        claim.handoverCode = crypto.randomBytes(3).toString("hex").toUpperCase();
      }
      item.status = "verified";
      await item.save();

      await CustodyEvent.create({
        itemId: item._id,
        claimId: claim._id,
        stage: "verification_approved",
        fromParty: "Verification Review Board",
        toParty: "Approved Claimant",
        location: item.location,
        handledBy: auth.user._id,
        handledByName: auth.user.name,
        notes: reviewerNotes || "Ownership verification approved.",
        signatureCode: claim.handoverCode,
        timestamp: new Date(),
      });

      await createAndEmitNotification({
        userId: claim.claimantId,
        title: "Ownership verified!",
        message: `Your ownership claim for "${item.title}" has been approved. Handover code: ${claim.handoverCode}.`,
        type: "claim",
        link: `/dashboard/claims/${claim._id}`,
      });
    } else if (nextStatus === "verification_requested") {
      claim.status = "verification_requested";
      await createAndEmitNotification({
        userId: claim.claimantId,
        title: "Additional proof requested",
        message:
          reviewerNotes ||
          `An administrator requested additional details for your "${item.title}" claim.`,
        type: "claim",
        link: `/dashboard/claims/${claim._id}`,
      });
    } else if (nextStatus === "rejected") {
      claim.status = "rejected";
      const remainingActive = await Claim.countDocuments({
        itemId: item._id,
        _id: { $ne: claim._id },
        status: { $in: ["pending_review", "verification_requested", "verified"] },
      });
      if (remainingActive === 0 && item.status === "claim_pending") {
        item.status = "open";
        await item.save();
      }
      await createAndEmitNotification({
        userId: claim.claimantId,
        title: "Claim update",
        message:
          reviewerNotes ||
          `Your ownership claim for "${item.title}" could not be verified.`,
        type: "claim",
        link: `/dashboard/claims/${claim._id}`,
      });
    } else if (nextStatus === "handover_scheduled") {
      claim.status = "handover_scheduled";
      if (!claim.handoverCode) {
        claim.handoverCode = crypto.randomBytes(3).toString("hex").toUpperCase();
      }
      claim.handoverLocation =
        String(body.handoverLocation ?? "").trim() ||
        "Campus Security & Custody Desk (Main Quad)";
      claim.handoverScheduledAt = body.handoverScheduledAt
        ? new Date(body.handoverScheduledAt)
        : new Date(Date.now() + 86400000);
      claim.supervisorName =
        String(body.supervisorName ?? "").trim() || auth.user.name;

      item.status = "verified";
      await item.save();

      await CustodyEvent.create({
        itemId: item._id,
        claimId: claim._id,
        stage: "handover_scheduled",
        fromParty: "Campus Custody Desk",
        toParty: "Scheduled Supervised Handover",
        location: claim.handoverLocation,
        handledBy: auth.user._id,
        handledByName: claim.supervisorName,
        notes: `Pickup scheduled at ${claim.handoverLocation}. Code: ${claim.handoverCode}`,
        signatureCode: claim.handoverCode,
        timestamp: new Date(),
      });

      await createAndEmitNotification({
        userId: claim.claimantId,
        title: "Supervised handover scheduled",
        message: `Bring your campus ID and code ${claim.handoverCode} to ${claim.handoverLocation}.`,
        type: "handover",
        link: `/dashboard/handover`,
      });
    } else if (nextStatus === "completed") {
      const providedCode = String(body.handoverCode ?? "").trim().toUpperCase();
      if (claim.handoverCode && providedCode && providedCode !== claim.handoverCode) {
        return NextResponse.json(
          { error: "Handover verification code does not match." },
          { status: 400 }
        );
      }

      claim.status = "completed";
      claim.handoverCompletedAt = new Date();
      claim.supervisorName =
        String(body.supervisorName ?? "").trim() ||
        claim.supervisorName ||
        auth.user.name;

      item.status = "handed_over";
      item.custodyHolder = "owner";
      await item.save();

      await CustodyEvent.create({
        itemId: item._id,
        claimId: claim._id,
        stage: "handed_over",
        fromParty: claim.supervisorName || "Campus Custody Desk",
        toParty: "Verified Owner",
        location: claim.handoverLocation || "Campus Security Desk",
        handledBy: auth.user._id,
        handledByName: auth.user.name,
        notes: "Item physically handed over under supervision and signed off.",
        signatureCode: claim.handoverCode || `DONE-${String(claim._id).slice(-4).toUpperCase()}`,
        timestamp: new Date(),
      });

      await createAndEmitNotification({
        userId: claim.claimantId,
        title: "Item handover completed",
        message: `"${item.title}" has been officially returned and logged in the custody ledger.`,
        type: "custody",
        link: `/dashboard/custody`,
      });
    }

    await claim.save();

    const populated = await Claim.findById(claim._id)
      .populate("itemId")
      .populate("claimantId", "name email studentId department");

    return NextResponse.json({
      claim: serializeClaimForViewer(populated || claim, auth.user),
    });
  } catch (error) {
    console.error("PATCH /api/claims/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to update claim status." },
      { status: 500 }
    );
  }
}
