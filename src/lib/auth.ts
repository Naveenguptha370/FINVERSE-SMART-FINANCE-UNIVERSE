import crypto from "crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getSessionSecret } from "@/lib/env";
import { AppError } from "@/lib/errors";

export const SESSION_COOKIE_NAME = "finverse_session";
const BCRYPT_ROUNDS = 12;

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(getSessionSecret());
}

export async function signSessionJwt(sessionId: string, userId: string, expiresAt: Date): Promise<string> {
  return new SignJWT({ sid: sessionId, uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(getSecretKey());
}

export async function verifySessionJwt(
  token: string
): Promise<{ sid: string; uid: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.sid === "string" && typeof payload.uid === "string") {
      return { sid: payload.sid, uid: payload.uid };
    }
    return null;
  } catch {
    return null;
  }
}

export async function createSession(
  userId: string,
  meta?: { userAgent?: string | null; ipAddress?: string | null }
): Promise<{ sessionId: string; expiresAt: Date; jwt: string }> {
  const ttlDays = Number(process.env.SESSION_TTL_DAYS || 7);
  const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);

  const session = await prisma.session.create({
    data: {
      userId,
      tokenHash,
      userAgent: meta?.userAgent?.slice(0, 500) ?? null,
      ipAddress: meta?.ipAddress?.slice(0, 64) ?? null,
      expiresAt,
    },
  });

  const jwt = await signSessionJwt(session.id, userId, expiresAt);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, jwt, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  return { sessionId: session.id, expiresAt, jwt };
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const jwt = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (jwt) {
    const payload = await verifySessionJwt(jwt);
    if (payload) {
      await prisma.session.deleteMany({ where: { id: payload.sid } }).catch(() => {});
    }
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: "USER" | "ADMIN";
  baseCurrency: string;
  emailVerified: boolean;
  onboardingCompleted: boolean;
  avatarUrl: string | null;
  sessionId: string;
}

export function isSessionExpired(expiresAt: Date, now: Date = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  try {
    const cookieStore = await cookies();
    const jwt = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!jwt) return null;

    const payload = await verifySessionJwt(jwt);
    if (!payload) return null;

    const session = await prisma.session.findUnique({
      where: { id: payload.sid },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
            baseCurrency: true,
            emailVerified: true,
            onboardingCompleted: true,
            avatarUrl: true,
          },
        },
      },
    });

    if (!session || session.userId !== payload.uid || isSessionExpired(session.expiresAt)) {
      return null;
    }

    return {
      ...session.user,
      role: session.user.role === "ADMIN" ? "ADMIN" : "USER",
      sessionId: session.id,
    };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AppError("Authentication required. Please sign in.", 401, "UNAUTHORIZED");
  }
  return user;
}
