import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getCurrentUser, requireUser, toAuthUserDTO } from "@/lib/auth";
import User from "@/models/User";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  return NextResponse.json({ user: toAuthUserDTO(user) });
}

export async function PATCH(request: Request) {
  const auth = await requireUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const updates: Record<string, string | undefined> = {};

    if (typeof body.name === "string" && body.name.trim().length >= 2) {
      updates.name = body.name.trim();
    }
    if (typeof body.studentId === "string") {
      updates.studentId = body.studentId.trim();
    }
    if (typeof body.department === "string") {
      updates.department = body.department.trim();
    }
    if (typeof body.phone === "string") {
      updates.phone = body.phone.trim();
    }
    if (typeof body.avatarUrl === "string") {
      updates.avatarUrl = body.avatarUrl.trim();
    }

    await connectDB();
    const updated = await User.findByIdAndUpdate(
      auth.user._id,
      { $set: updates },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user: toAuthUserDTO(updated) });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json(
      { error: "Failed to update profile." },
      { status: 500 }
    );
  }
}
