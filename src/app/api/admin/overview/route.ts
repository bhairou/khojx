import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { serializeClaimForViewer, serializePublicItem } from "@/lib/serializers";
import User from "@/models/User";
import Item from "@/models/Item";
import Claim from "@/models/Claim";
import CustodyEvent from "@/models/CustodyEvent";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();

    const [
      totalUsers,
      totalLost,
      totalFound,
      totalRecovered,
      pendingClaimsCount,
      scheduledHandoversCount,
      completedHandoversCount,
      custodyTotal,
      recentItems,
      recentClaims,
      categoryStats,
      locationStats,
      statusStats,
    ] = await Promise.all([
      User.countDocuments(),
      Item.countDocuments({ type: "lost" }),
      Item.countDocuments({ type: "found" }),
      Item.countDocuments({ status: "handed_over" }),
      Claim.countDocuments({
        status: { $in: ["pending_review", "verification_requested"] },
      }),
      Claim.countDocuments({ status: "handover_scheduled" }),
      Claim.countDocuments({ status: "completed" }),
      CustodyEvent.countDocuments(),
      Item.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .populate("reportedBy", "name department"),
      Claim.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .populate("itemId")
        .populate("claimantId", "name email studentId department"),
      Item.aggregate([
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Item.aggregate([
        { $group: { _id: "$location", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
      Item.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
    ]);

    const totalItems = totalLost + totalFound;
    const recoveryRate =
      totalItems > 0 ? Math.round((totalRecovered / totalItems) * 100) : 0;

    return NextResponse.json({
      stats: {
        totalUsers,
        totalItems,
        totalLost,
        totalFound,
        totalRecovered,
        recoveryRate,
        pendingClaimsCount,
        scheduledHandoversCount,
        completedHandoversCount,
        custodyTotal,
      },
      recentItems: recentItems.map((i) => serializePublicItem(i)),
      recentClaims: recentClaims.map((c) => serializeClaimForViewer(c, auth.user)),
      analytics: {
        categories: categoryStats.map((c) => ({
          label: String(c._id),
          count: Number(c.count),
        })),
        locations: locationStats.map((l) => ({
          label: String(l._id),
          count: Number(l.count),
        })),
        statuses: statusStats.map((s) => ({
          label: String(s._id),
          count: Number(s.count),
        })),
      },
    });
  } catch (error) {
    console.error("GET /api/admin/overview error:", error);
    return NextResponse.json(
      { error: "Unable to load admin overview." },
      { status: 500 }
    );
  }
}
