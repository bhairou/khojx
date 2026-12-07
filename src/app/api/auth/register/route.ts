import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { createAndEmitNotification } from "@/lib/notifications";
import {
  hashPassword,
  signAuthToken,
  setAuthCookie,
  toAuthUserDTO,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const studentId = body.studentId ? String(body.studentId).trim() : undefined;
    const department = body.department ? String(body.department).trim() : undefined;
    const phone = body.phone ? String(body.phone).trim() : undefined;

    if (!name || name.length < 2) {
      return NextResponse.json(
        { error: "Please enter your full name (at least 2 characters)." },
        { status: 400 }
      );
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please provide a valid campus or personal email address." },
        { status: 400 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    await connectDB();

    const existing = await User.findOne({ email });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const accountType = body.accountType === "staff" ? "staff" : "student";
    const staffInviteCode = String(body.staffInviteCode ?? "").trim();

    let role: "student" | "admin" = "student";
    if (accountType === "staff") {
      const configuredCode = process.env.STAFF_INVITE_CODE?.trim();
      if (!configuredCode || staffInviteCode !== configuredCode) {
        return NextResponse.json(
          { error: "Invalid Campus Staff invite code." },
          { status: 403 }
        );
      }
      role = "admin";
    } else {
      const userCount = await User.countDocuments();
      if (userCount === 0 && body.bootstrapAdmin === true) {
        role = "admin";
      }
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role,
      studentId,
      department,
      phone,
      isVerified: true,
    });

    await createAndEmitNotification({
      userId: user._id,
      title: role === "admin" ? "Welcome to Khojx Staff Console" : "Welcome to Khojx",
      message:
        role === "admin"
          ? "Your Campus Staff account is active. You can verify ownership claims and supervise handovers."
          : "Your campus account is ready. You can now report lost or found items and track custody handovers.",
      type: "system",
      link: role === "admin" ? "/admin" : "/dashboard",
    });

    const token = signAuthToken({
      sub: String(user._id),
      role: user.role,
      email: user.email,
    });

    const response = NextResponse.json(
      { user: toAuthUserDTO(user) },
      { status: 201 }
    );
    setAuthCookie(response, token);
    return response;
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Unable to create account right now. Please try again." },
      { status: 500 }
    );
  }
}
