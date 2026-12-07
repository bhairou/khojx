import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { serializeClaimForViewer, serializePublicItem } from "@/lib/serializers";
import Item from "@/models/Item";
import Claim from "@/models/Claim";
import Notification from "@/models/Notification";
import CustodyEvent from "@/models/CustodyEvent";

export async function GET() {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();

    const [myItems, myClaims, notifications, unreadCount] = await Promise.all([
      Item.find({ reportedBy: auth.user._id })
        .sort({ createdAt: -1 })
        .populate("reportedBy", "name department"),
      Claim.find({ claimantId: auth.user._id })
        .sort({ createdAt: -1 })
        .populate("itemId")
        .populate("claimantId", "name email studentId department"),
      Notification.find({ userId: auth.user._id })
        .sort({ createdAt: -1 })
        .limit(8),
      Notification.countDocuments({ userId: auth.user._id, isRead: false }),
    ]);

    const myCategories = Array.from(new Set(myItems.map((i) => i.category)));
    const myTypes = new Set(myItems.map((i) => i.type));

    const matchTypes: Array<"lost" | "found"> = [];
    if (myTypes.has("lost")) matchTypes.push("found");
    if (myTypes.has("found")) matchTypes.push("lost");

    const potentialMatches =
      matchTypes.length > 0 && myCategories.length > 0
        ? await Item.find({
            type: { $in: matchTypes },
            category: { $in: myCategories },
            reportedBy: { $ne: auth.user._id },
            status: { $in: ["open", "matched"] },
            isPublished: true,
          })
            .sort({ createdAt: -1 })
            .limit(4)
            .populate("reportedBy", "name department")
        : [];

    const myItemIds = myItems.map((i) => i._id);
    const recentCustody =
      myItemIds.length > 0
        ? await CustodyEvent.find({ itemId: { $in: myItemIds } })
            .sort({ timestamp: -1 })
            .limit(6)
            .populate("itemId", "title type")
        : [];

    const totalReports = myItems.length;
    const lostReports = myItems.filter((i) => i.type === "lost").length;
    const foundReports = myItems.filter((i) => i.type === "found").length;
    const recoveredCount =
      myItems.filter((i) => i.status === "handed_over").length +
      myClaims.filter((c) => c.status === "completed").length;

    const pendingClaims = myClaims.filter((c) =>
      ["pending_review", "verification_requested", "verified", "handover_scheduled"].includes(
        c.status
      )
    );

    const recoveryProgress =
      totalReports + myClaims.length > 0
        ? Math.min(
            100,
            Math.round(
              (recoveredCount / Math.max(1, totalReports + myClaims.length)) * 100
            )
          )
        : 0;

    return NextResponse.json({
      stats: {
        totalReports,
        lostReports,
        foundReports,
        activeClaims: pendingClaims.length,
        recoveredCount,
        recoveryProgress,
        unreadNotifications: unreadCount,
      },
      myReports: myItems.slice(0, 6).map((i) => serializePublicItem(i)),
      myClaims: myClaims.slice(0, 6).map((c) => serializeClaimForViewer(c, auth.user)),
      potentialMatches: potentialMatches.map((m) => serializePublicItem(m)),
      recentActivities: recentCustody.map((e) => ({
        _id: String(e._id),
        stage: e.stage,
        fromParty: e.fromParty,
        toParty: e.toParty,
        location: e.location,
        notes: e.notes,
        timestamp: e.timestamp.toISOString(),
        itemTitle:
          e.itemId && typeof e.itemId === "object"
            ? (e.itemId as unknown as { title?: string }).title
            : undefined,
      })),
      notifications: notifications.map((n) => ({
        _id: String(n._id),
        title: n.title,
        message: n.message,
        type: n.type,
        link: n.link,
        isRead: n.isRead,
        createdAt: n.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json(
      { error: "Unable to load student dashboard." },
      { status: 500 }
    );
  }
}
