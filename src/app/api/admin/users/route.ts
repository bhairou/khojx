import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin, toAuthUserDTO } from "@/lib/auth";
import User from "@/models/User";
import Item from "@/models/Item";
import Claim from "@/models/Claim";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    await connectDB();
    const users = await User.find().sort({ createdAt: -1 });

    const [itemCounts, claimCounts] = await Promise.all([
      Item.aggregate([{ $group: { _id: "$reportedBy", count: { $sum: 1 } } }]),
      Claim.aggregate([{ $group: { _id: "$claimantId", count: { $sum: 1 } } }]),
    ]);

    const itemMap = new Map(itemCounts.map((i) => [String(i._id), Number(i.count)]));
    const claimMap = new Map(claimCounts.map((c) => [String(c._id), Number(c.count)]));

    return NextResponse.json({
      users: users.map((u) => ({
        ...toAuthUserDTO(u),
        reportsCount: itemMap.get(String(u._id)) ?? 0,
        claimsCount: claimMap.get(String(u._id)) ?? 0,
      })),
    });
  } catch (error) {
    console.error("GET /api/admin/users error:", error);
    return NextResponse.json(
      { error: "Unable to load users." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const userId = String(body.userId ?? "");
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }

    await connectDB();
    const target = await User.findById(userId);
    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (
      typeof body.role === "string" &&
      (body.role === "student" || body.role === "admin")
    ) {
      target.role = body.role;
    }
    if (typeof body.isSuspended === "boolean") {
      if (String(target._id) === String(auth.user._id) && body.isSuspended) {
        return NextResponse.json(
          { error: "You cannot suspend your own administrator account." },
          { status: 400 }
        );
      }
      target.isSuspended = body.isSuspended;
    }
    if (typeof body.isVerified === "boolean") {
      target.isVerified = body.isVerified;
    }

    await target.save();
    return NextResponse.json({ user: toAuthUserDTO(target) });
  } catch (error) {
    console.error("PATCH /api/admin/users error:", error);
    return NextResponse.json(
      { error: "Unable to update user." },
      { status: 500 }
    );
  }
}
