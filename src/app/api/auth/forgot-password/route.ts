import crypto from "crypto";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User from "@/models/User";
import { hashPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = body.action === "reset" ? "reset" : "request";

    await connectDB();

    if (action === "request") {
      const email = String(body.email ?? "").trim().toLowerCase();
      if (!email) {
        return NextResponse.json(
          { error: "Please provide your registered email address." },
          { status: 400 }
        );
      }

      const user = await User.findOne({ email });
      if (!user) {
        // Generic response avoids account enumeration
        return NextResponse.json({
          message:
            "If an account matches that email, a password reset code has been generated.",
        });
      }

      const rawToken = crypto.randomBytes(4).toString("hex").toUpperCase();
      const tokenHash = crypto
        .createHash("sha256")
        .update(rawToken)
        .digest("hex");

      user.resetTokenHash = tokenHash;
      user.resetTokenExpires = new Date(Date.now() + 1000 * 60 * 30); // 30 mins
      await user.save();

      return NextResponse.json({
        message:
          "Password reset code generated. Check your campus email or enter your verification code below.",
        // Exposed only in non-production for local testing convenience
        devResetCode:
          process.env.NODE_ENV !== "production" ? rawToken : undefined,
      });
    }

    const email = String(body.email ?? "").trim().toLowerCase();
    const code = String(body.code ?? "").trim().toUpperCase();
    const newPassword = String(body.newPassword ?? "");

    if (!email || !code || newPassword.length < 6) {
      return NextResponse.json(
        {
          error:
            "Email, reset code, and a new password (min 6 chars) are required.",
        },
        { status: 400 }
      );
    }

    const tokenHash = crypto.createHash("sha256").update(code).digest("hex");
    const user = await User.findOne({
      email,
      resetTokenHash: tokenHash,
      resetTokenExpires: { $gt: new Date() },
    }).select("+resetTokenHash +resetTokenExpires");

    if (!user) {
      return NextResponse.json(
        { error: "Invalid or expired reset code." },
        { status: 400 }
      );
    }

    user.passwordHash = await hashPassword(newPassword);
    user.resetTokenHash = undefined;
    user.resetTokenExpires = undefined;
    await user.save();

    return NextResponse.json({
      message: "Your password has been updated. You can now sign in.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { error: "Unable to process password reset." },
      { status: 500 }
    );
  }
}
