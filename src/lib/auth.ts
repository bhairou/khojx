import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import User, { type IUser } from "@/models/User";

const COOKIE_NAME = "khojx_token";
const TOKEN_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function getJwtSecret(): string {
  return (
    process.env.JWT_SECRET ||
    "khojx-development-secret-please-set-JWT_SECRET-in-env"
  );
}

export interface JwtPayload {
  sub: string;
  role: "student" | "admin";
  email: string;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signAuthToken(payload: JwtPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: TOKEN_MAX_AGE });
}

export function verifyAuthToken(token: string): JwtPayload | null {
  try {
    return jwt.verify(token, getJwtSecret()) as JwtPayload;
  } catch {
    return null;
  }
}

export function setAuthCookie(res: NextResponse, token: string): void {
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TOKEN_MAX_AGE,
  });
}

export function clearAuthCookie(res: NextResponse): void {
  res.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export interface AuthUserDTO {
  _id: string;
  name: string;
  email: string;
  role: "student" | "admin";
  studentId?: string;
  department?: string;
  phone?: string;
  avatarUrl?: string;
  isVerified: boolean;
  isSuspended: boolean;
  createdAt: string;
}

export function toAuthUserDTO(user: IUser): AuthUserDTO {
  return {
    _id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    studentId: user.studentId,
    department: user.department,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    isVerified: Boolean(user.isVerified),
    isSuspended: Boolean(user.isSuspended),
    createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString(),
  };
}

export async function getCurrentUser(): Promise<IUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;

    const decoded = verifyAuthToken(token);
    if (!decoded?.sub) return null;

    await connectDB();
    const user = await User.findById(decoded.sub);
    if (!user || user.isSuspended) return null;
    return user;
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<
  { user: IUser; errorResponse?: never } | { user?: never; errorResponse: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
    };
  }
  return { user };
}

export async function requireAdmin(): Promise<
  { user: IUser; errorResponse?: never } | { user?: never; errorResponse: NextResponse }
> {
  const res = await requireUser();
  if (res.errorResponse) return res;
  if (res.user.role !== "admin") {
    return {
      errorResponse: NextResponse.json(
        { error: "Administrator access required" },
        { status: 403 }
      ),
    };
  }
  return res;
}
