import crypto from "crypto";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { serializePublicItem } from "@/lib/serializers";
import { CUSTODY_STAGE_LABELS } from "@/lib/constants";
import CustodyEvent from "@/models/CustodyEvent";
import Item from "@/models/Item";
import Claim from "@/models/Claim";

export async function GET(request: Request) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const itemIdParam = searchParams.get("itemId");
    const requestedItemId = itemIdParam?.trim();

    if (
      itemIdParam !== null &&
      (!requestedItemId || !mongoose.Types.ObjectId.isValid(requestedItemId))
    ) {
      return NextResponse.json({ error: "Invalid item ID." }, { status: 400 });
    }

    await connectDB();

    let itemIds: mongoose.Types.ObjectId[] = [];

    if (requestedItemId) {
      const requestedObjectId = new mongoose.Types.ObjectId(requestedItemId);
      if (auth.user.role !== "admin") {
        const [ownsItem, hasClaim] = await Promise.all([
          Item.exists({ _id: requestedObjectId, reportedBy: auth.user._id }),
          Claim.exists({ itemId: requestedObjectId, claimantId: auth.user._id }),
        ]);
        if (!ownsItem && !hasClaim) {
          return NextResponse.json({ error: "Item not found." }, { status: 404 });
        }
      }
      itemIds = [requestedObjectId];
    } else if (auth.user.role === "admin") {
      const recentEvents = await CustodyEvent.find()
        .sort({ timestamp: -1 })
        .limit(80)
        .populate("itemId");

      return NextResponse.json({
        events: recentEvents.map((e) => ({
          _id: String(e._id),
          itemId:
            e.itemId && typeof e.itemId === "object"
              ? serializePublicItem(e.itemId as unknown as Record<string, unknown> & { _id: unknown })
              : String(e.itemId),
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
    } else {
      const [myItems, myClaims] = await Promise.all([
        Item.find({ reportedBy: auth.user._id }).select("_id"),
        Claim.find({ claimantId: auth.user._id }).select("itemId"),
      ]);
      const idSet = new Set<string>();
      myItems.forEach((i) => idSet.add(String(i._id)));
      myClaims.forEach((c) => idSet.add(String(c.itemId)));
      itemIds = Array.from(idSet).map((id) => new mongoose.Types.ObjectId(id));
    }

    if (itemIds.length === 0) {
      return NextResponse.json({ events: [] });
    }

    const events = await CustodyEvent.find({ itemId: { $in: itemIds } })
      .sort({ timestamp: -1 })
      .limit(100)
      .populate("itemId");

    return NextResponse.json({
      events: events.map((e) => ({
        _id: String(e._id),
        itemId:
          e.itemId && typeof e.itemId === "object"
            ? serializePublicItem(e.itemId as unknown as Record<string, unknown> & { _id: unknown })
            : String(e.itemId),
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
    console.error("GET /api/custody error:", error);
    return NextResponse.json(
      { error: "Unable to load custody ledger." },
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
    const stage = String(body.stage ?? "audit_note");
    const fromParty = String(body.fromParty ?? auth.user.name).trim();
    const toParty = String(body.toParty ?? "").trim();
    const location = String(body.location ?? "").trim();
    const notes = body.notes ? String(body.notes).trim() : undefined;

    if (!mongoose.Types.ObjectId.isValid(itemId) || !toParty || !location) {
      return NextResponse.json(
        { error: "Item, receiving party, and location are required." },
        { status: 400 }
      );
    }
    if (!Object.prototype.hasOwnProperty.call(CUSTODY_STAGE_LABELS, stage)) {
      return NextResponse.json({ error: "Invalid custody stage." }, { status: 400 });
    }

    await connectDB();
    const item = await Item.findById(itemId);
    if (!item) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    const isOwner = String(item.reportedBy) === String(auth.user._id);
    if (auth.user.role !== "admin" && !isOwner) {
      return NextResponse.json(
        { error: "Permission denied for custody update." },
        { status: 403 }
      );
    }

    if (stage === "security_vault") {
      item.custodyHolder = "campus_security";
      await item.save();
    } else if (stage === "intake_desk") {
      item.custodyHolder = "student_affairs";
      await item.save();
    } else if (stage === "handed_over") {
      item.custodyHolder = "owner";
      item.status = "handed_over";
      await item.save();
    }

    const event = await CustodyEvent.create({
      itemId: item._id,
      stage,
      fromParty,
      toParty,
      location,
      handledBy: auth.user._id,
      handledByName: auth.user.name,
      notes,
      signatureCode: `KX-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
      timestamp: new Date(),
    });

    return NextResponse.json(
      {
        event: {
          _id: String(event._id),
          stage: event.stage,
          fromParty: event.fromParty,
          toParty: event.toParty,
          location: event.location,
          handledByName: event.handledByName,
          notes: event.notes,
          signatureCode: event.signatureCode,
          timestamp: event.timestamp.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/custody error:", error);
    return NextResponse.json(
      { error: "Unable to record custody event." },
      { status: 500 }
    );
  }
}
