import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { serializePublicItem } from "@/lib/serializers";
import { findRankedMatches } from "@/lib/ml/matching";
import Item from "@/models/Item";
import CustodyEvent from "@/models/CustodyEvent";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid item ID." }, { status: 400 });
    }

    await connectDB();
    const user = await getCurrentUser();

    const item = await Item.findById(id)
      .select("+textEmbedding +imageEmbedding")
      .populate("reportedBy", "name department");

    if (!item) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    const isOwnerOrAdmin =
      user &&
      (user.role === "admin" ||
        String(item.reportedBy?._id ?? item.reportedBy) === String(user._id));

    if (!item.isPublished && !isOwnerOrAdmin) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    const [custodyEvents, rankedMatches] = await Promise.all([
      CustodyEvent.find({ itemId: item._id })
        .sort({ timestamp: 1 })
        .select("stage fromParty toParty location handledByName timestamp"),
      findRankedMatches(Item, item, 3),
    ]);

    return NextResponse.json({
      item: serializePublicItem(item, { includeQuestions: Boolean(user) }),
      custodyEvents: custodyEvents.map((e) => ({
        _id: String(e._id),
        stage: e.stage,
        fromParty: e.fromParty,
        toParty: e.toParty,
        location: e.location,
        handledByName: e.handledByName,
        timestamp: e.timestamp.toISOString(),
      })),
      relatedMatches: rankedMatches.map((m) => ({
        ...serializePublicItem(m.item),
        matchScore: m.matchScore,
        breakdown: m.breakdown,
      })),
    });
  } catch (error) {
    console.error("GET /api/items/[id] error:", error);
    return NextResponse.json(
      { error: "Unable to load item details." },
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
      return NextResponse.json({ error: "Invalid item ID." }, { status: 400 });
    }

    await connectDB();
    const item = await Item.findById(id);
    if (!item) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    const isOwner = String(item.reportedBy) === String(auth.user._id);
    const isAdmin = auth.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { error: "You do not have permission to modify this listing." },
        { status: 403 }
      );
    }

    const body = await request.json();

    if (typeof body.title === "string" && body.title.trim().length >= 3) {
      item.title = body.title.trim();
    }
    if (
      typeof body.description === "string" &&
      body.description.trim().length >= 10
    ) {
      item.description = body.description.trim();
    }
    if (typeof body.status === "string") {
      const allowedOwnerStatuses = ["open", "closed"];
      if (isAdmin || allowedOwnerStatuses.includes(body.status)) {
        item.status = body.status;
      }
    }
    if (isAdmin && typeof body.isPublished === "boolean") {
      item.isPublished = body.isPublished;
    }
    if (
      isAdmin &&
      (body.custodyHolder === "reporter" ||
        body.custodyHolder === "campus_security" ||
        body.custodyHolder === "student_affairs" ||
        body.custodyHolder === "owner")
    ) {
      item.custodyHolder = body.custodyHolder;
    }

    await item.save();

    const populated = await Item.findById(item._id).populate(
      "reportedBy",
      "name department"
    );

    return NextResponse.json({
      item: serializePublicItem(populated || item, { includeQuestions: true }),
    });
  } catch (error) {
    console.error("PATCH /api/items/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update item." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid item ID." }, { status: 400 });
    }

    await connectDB();
    const item = await Item.findById(id);
    if (!item) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    const isOwner = String(item.reportedBy) === String(auth.user._id);
    const isAdmin = auth.user.role === "admin";
    if (!isOwner && !isAdmin) {
      return NextResponse.json(
        { error: "You do not have permission to delete this item." },
        { status: 403 }
      );
    }

    await Item.deleteOne({ _id: item._id });
    await CustodyEvent.deleteMany({ itemId: item._id });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/items/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete item." },
      { status: 500 }
    );
  }
}
