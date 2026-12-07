import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { emitNotificationSync } from "@/lib/notifications";
import Notification from "@/models/Notification";

export async function GET() {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ userId: auth.user._id })
        .sort({ createdAt: -1 })
        .limit(50),
      Notification.countDocuments({ userId: auth.user._id, isRead: false }),
    ]);

    return NextResponse.json({
      notifications: notifications.map((n) => ({
        _id: String(n._id),
        title: n.title,
        message: n.message,
        type: n.type,
        link: n.link,
        isRead: n.isRead,
        createdAt: n.createdAt.toISOString(),
      })),
      unreadCount,
    });
  } catch (error) {
    console.error("GET /api/notifications error:", error);
    return NextResponse.json(
      { error: "Unable to load notifications." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    await connectDB();

    if (body.markAll === true) {
      await Notification.updateMany(
        { userId: auth.user._id, isRead: false },
        { $set: { isRead: true } }
      );
    } else if (typeof body.id === "string") {
      if (!mongoose.Types.ObjectId.isValid(body.id)) {
        return NextResponse.json(
          { error: "A valid notification ID or markAll action is required." },
          { status: 400 }
        );
      }

      const result = await Notification.updateOne(
        { _id: body.id, userId: auth.user._id },
        { $set: { isRead: true } }
      );
      if (result.matchedCount === 0) {
        return NextResponse.json(
          { error: "Notification not found." },
          { status: 404 }
        );
      }
    } else {
      return NextResponse.json(
        { error: "A valid notification ID or markAll action is required." },
        { status: 400 }
      );
    }

    const unreadCount = await Notification.countDocuments({
      userId: auth.user._id,
      isRead: false,
    });

    emitNotificationSync(auth.user._id, {
      unreadCount,
      markAll: Boolean(body.markAll),
      readId: typeof body.id === "string" ? body.id : undefined,
    });

    return NextResponse.json({ ok: true, unreadCount });
  } catch (error) {
    console.error("PATCH /api/notifications error:", error);
    return NextResponse.json(
      { error: "Unable to update notifications." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    await connectDB();

    if (id !== null) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "A valid notification ID or clearRead action is required." },
          { status: 400 }
        );
      }

      const result = await Notification.deleteOne({
        _id: id,
        userId: auth.user._id,
      });
      if (result.deletedCount === 0) {
        return NextResponse.json(
          { error: "Notification not found." },
          { status: 404 }
        );
      }
    } else if (searchParams.get("clearRead") === "true") {
      await Notification.deleteMany({ userId: auth.user._id, isRead: true });
    } else {
      return NextResponse.json(
        { error: "A notification ID or clearRead action is required." },
        { status: 400 }
      );
    }

    const unreadCount = await Notification.countDocuments({
      userId: auth.user._id,
      isRead: false,
    });

    emitNotificationSync(auth.user._id, {
      unreadCount,
      deletedId: id || undefined,
    });

    return NextResponse.json({ ok: true, unreadCount });
  } catch (error) {
    console.error("DELETE /api/notifications error:", error);
    return NextResponse.json(
      { error: "Unable to delete notification." },
      { status: 500 }
    );
  }
}
