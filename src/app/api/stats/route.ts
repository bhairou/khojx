import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Item from "@/models/Item";
import Claim from "@/models/Claim";
import CustodyEvent from "@/models/CustodyEvent";
import { serializePublicItem } from "@/lib/serializers";

export async function GET() {
  try {
    await connectDB();

    const [
      totalItems,
      lostCount,
      foundCount,
      recoveredCount,
      verifiedClaimsCount,
      custodyEventsCount,
      categoryCounts,
      locationCounts,
      recentItemsRaw,
    ] = await Promise.all([
      Item.countDocuments({ isPublished: true }),
      Item.countDocuments({ isPublished: true, type: "lost" }),
      Item.countDocuments({ isPublished: true, type: "found" }),
      Item.countDocuments({ isPublished: true, status: "handed_over" }),
      Claim.countDocuments({
        status: { $in: ["verified", "handover_scheduled", "completed"] },
      }),
      CustodyEvent.countDocuments(),
      Item.aggregate([
        { $match: { isPublished: true } },
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Item.aggregate([
        { $match: { isPublished: true } },
        { $group: { _id: "$location", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
      Item.find({ isPublished: true })
        .sort({ createdAt: -1 })
        .limit(6)
        .populate("reportedBy", "name department"),
    ]);

    const recoveryRate =
      totalItems > 0 ? Math.round((recoveredCount / totalItems) * 100) : 0;

    return NextResponse.json({
      stats: {
        totalItems,
        lostCount,
        foundCount,
        recoveredCount,
        verifiedClaimsCount,
        custodyEventsCount,
        recoveryRate,
      },
      categories: categoryCounts.map((c) => ({
        name: String(c._id),
        count: Number(c.count),
      })),
      locations: locationCounts.map((location) => ({
        name: String(location._id),
        count: Number(location.count),
      })),
      recentItems: recentItemsRaw.map((item) => serializePublicItem(item)),
    });
  } catch (error) {
    console.error("Stats error:", error);
    return NextResponse.json(
      {
        stats: {
          totalItems: 0,
          lostCount: 0,
          foundCount: 0,
          recoveredCount: 0,
          verifiedClaimsCount: 0,
          custodyEventsCount: 0,
          recoveryRate: 0,
        },
        categories: [],
        locations: [],
        recentItems: [],
        dbUnavailable: true,
      },
      { status: 200 }
    );
  }
}
