import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import {
  comparePassword,
  signAuthToken,
  setAuthCookie,
  toAuthUserDTO,
} from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const portalRole = body.portalRole === "admin" ? "admin" : "student";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    await connectDB();
    const user = await User.findOne({ email }).select("+passwordHash");

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (user.isSuspended) {
      return NextResponse.json(
        { error: "This account has been suspended by campus administration." },
        { status: 403 }
      );
    }

    const valid = await comparePassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (portalRole === "admin" && user.role !== "admin") {
      return NextResponse.json(
        {
          error:
            "This account is registered as a Student. Switch to the Student tab to sign in.",
        },
        { status: 403 }
      );
    }

    const token = signAuthToken({
      sub: String(user._id),
      role: user.role,
      email: user.email,
    });

    const response = NextResponse.json({ user: toAuthUserDTO(user) });
    setAuthCookie(response, token);
    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Authentication failed. Please try again." },
      { status: 500 }
    );
  }
}
