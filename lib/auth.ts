import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { sessions, userAdminPermissions, users } from "@/db/schema";
import { createMfaSessionProof, verifyMfaSessionProof } from "@/lib/mfa-session-proof";

const SESSION_DAYS = 30;

const OTP_CHALLENGE_COOKIE = "wasl_otp_challenge";
const ADMIN_MFA_COOKIE = "wasl_admin_mfa";
const OTP_CHALLENGE_TTL_SECONDS = 10 * 60;

export type RegistrationChallenge = {
  uid: number;
  channel: "email" | "phone";
  exp: number;
  nonce: string;
};

function getMfaSessionSecret(): string {
  const secret = process.env.MFA_SESSION_SECRET || process.env.OTP_CHALLENGE_SECRET;
  if (!secret || secret.length < 64) throw new Error("MFA session secret is missing or invalid");
  return secret;
}

export async function markAdminMfaVerified(userId: number, sessionToken: string, expiresAt: Date) {
  const jar = await cookies();
  jar.set(ADMIN_MFA_COOKIE, createMfaSessionProof(userId, sessionToken, expiresAt.getTime(), getMfaSessionSecret()), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: SESSION_DAYS * 86400 });
}

export async function hasAdminMfaVerification(userId: number, sessionToken: string) {
  const value = (await cookies()).get(ADMIN_MFA_COOKIE)?.value;
  if (!value) return false;
  return verifyMfaSessionProof(value, userId, sessionToken, getMfaSessionSecret());
}

function getOtpChallengeSecret(): string {
  const secret = process.env.OTP_CHALLENGE_SECRET;

  if (!secret || secret.length < 64) {
    throw new Error("OTP_CHALLENGE_SECRET is missing or invalid");
  }

  return secret;
}

function signOtpChallenge(payload: string): string {
  return createHmac("sha256", getOtpChallengeSecret())
    .update(payload)
    .digest("base64url");
}

export async function createRegistrationChallenge(
  uid: number,
  channel: "email" | "phone",
) {
  if (!Number.isSafeInteger(uid) || uid <= 0) {
    throw new Error("Invalid registration user ID");
  }

  const payload: RegistrationChallenge = {
    uid,
    channel,
    exp: Date.now() + OTP_CHALLENGE_TTL_SECONDS * 1000,
    nonce: randomBytes(16).toString("hex"),
  };

  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");

  const token = `${encoded}.${signOtpChallenge(encoded)}`;

  const jar = await cookies();

  jar.set(OTP_CHALLENGE_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: OTP_CHALLENGE_TTL_SECONDS,
  });
}

export async function getRegistrationChallenge(): Promise<RegistrationChallenge | null> {
  const jar = await cookies();
  const token = jar.get(OTP_CHALLENGE_COOKIE)?.value;

  if (!token) return null;

  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [encoded, signature] = parts;

    const expected = Buffer.from(signOtpChallenge(encoded));
    const received = Buffer.from(signature);

    if (
      expected.length !== received.length ||
      !timingSafeEqual(expected, received)
    ) {
      return null;
    }

    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as RegistrationChallenge;

    if (
      !Number.isSafeInteger(payload.uid) ||
      payload.uid <= 0 ||
      !["email", "phone"].includes(payload.channel) ||
      !Number.isFinite(payload.exp) ||
      payload.exp <= Date.now() ||
      typeof payload.nonce !== "string" ||
      !/^[a-f0-9]{32}$/.test(payload.nonce)
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export async function clearRegistrationChallenge() {
  const jar = await cookies();
  jar.delete(OTP_CHALLENGE_COOKIE);
}
export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const test = scryptSync(password, salt, 64);
  const orig = Buffer.from(hash, "hex");
  return orig.length === test.length && timingSafeEqual(orig, test);
}

export async function createSession(userId: number): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400 * 1000);
  await db.insert(sessions).values({ token, userId, expiresAt });
  const jar = await cookies();
  jar.set("session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
  return { token, expiresAt };
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get("session")?.value;
  if (token) await db.delete(sessions).where(eq(sessions.token, token));
  jar.delete("session");
  jar.delete(ADMIN_MFA_COOKIE);
}

export type CurrentUser = typeof users.$inferSelect;

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const jar = await cookies();
  const token = jar.get("session")?.value;
  if (!token) return null;
  const rows = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date())))
    .limit(1);
  const user = rows[0]?.user;
  if (!user || user.banned) return null;
  return user;
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export type AdminPermission =
  | "manage_accounts"
  | "manage_content"
  | "manage_reports"
  | "manage_verification"
  | "manage_security"
  | "manage_settings"
  | "view_analytics"
  | "manage_finance"
  | "manage_ads";

const ROLE_PERMISSIONS: Record<string, readonly AdminPermission[]> = {
  // المدير العام وحده يملك إدارة الإعدادات والصلاحيات المالية والعليا.
  super_admin: ["manage_accounts", "manage_content", "manage_reports", "manage_verification", "manage_security", "manage_settings", "view_analytics", "manage_finance", "manage_ads"],
  // المدير الإداري لا يستطيع إدارة المدير العام أو الأمان المالي/إعدادات النظام.
  admin: ["manage_accounts", "manage_content", "manage_reports", "manage_verification", "manage_security", "manage_ads"],
  account_manager: ["manage_accounts"],
  content_moderator: ["manage_content", "manage_ads"],
  report_moderator: ["manage_reports", "manage_content"],
  verification_moderator: ["manage_verification"],
  finance_manager: ["manage_finance"],
};

export function hasAdminPermission(role: string, permission: AdminPermission) {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export async function requirePermission(permission: AdminPermission) {
  const user = await requireUser();
  if (!hasAdminPermission(user.role, permission)) {
    const [grant] = await db
      .select({ userId: userAdminPermissions.userId })
      .from(userAdminPermissions)
      .where(and(eq(userAdminPermissions.userId, user.id), eq(userAdminPermissions.permission, permission)))
      .limit(1);
    if (!grant) redirect("/");
  }
  const sessionToken = (await cookies()).get("session")?.value;
  if (!user.mfaEnabled || !user.mfaSecret || !sessionToken || !(await hasAdminMfaVerification(user.id, sessionToken))) redirect("/admin/security");
  return user;
}

export async function requireAdmin() {
  return requirePermission("manage_settings");
}
