import "server-only";
import { cookies } from "next/headers";
import { errors, jwtVerify, SignJWT } from "jose";

export type UserRole = "customer" | "admin";

export interface AuthSession {
  userId: string;
  role: UserRole;
}

const COOKIE_NAME = "mini-store-session";
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export function getSessionKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || new TextEncoder().encode(secret).byteLength < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 bytes.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSession(userId: string, role: UserRole) {
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
  const token = await new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(getSessionKey());

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getSession(): Promise<AuthSession | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  let payload;
  try {
    ({ payload } = await jwtVerify(token, getSessionKey(), {
      algorithms: ["HS256"],
    }));
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      return null;
    }
    throw error;
  }

  if (
    typeof payload.sub !== "string" ||
    (payload.role !== "customer" && payload.role !== "admin")
  ) {
    return null;
  }

  return { userId: payload.sub, role: payload.role };
}
