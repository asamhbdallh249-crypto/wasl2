import crypto from "crypto";
import { Resend } from "resend";

export type OtpChannel = "email" | "phone";
export type OtpPurpose =
  | "register"
  | "verify_contact"
  | "login"
  | "reset_password";

const OTP_SECRET = process.env.OTP_SECRET;

if (process.env.NODE_ENV === "production" && !OTP_SECRET) {
  throw new Error("OTP_SECRET is required in production");
}

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

export function normalizePhone(raw: string): string {
  const cleaned = raw.replace(/[^\d+]/g, "").trim();
  if (!cleaned) return "";
  if (cleaned.startsWith("00")) return `+${cleaned.slice(2)}`;
  return cleaned;
}

export function normalizeOtpTarget(
  channel: OtpChannel,
  target: string,
): string {
  if (channel === "phone") return normalizePhone(target);
  return target.trim().toLowerCase();
}

export function generateOtpCode(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtpCode(
  code: string,
  channel: OtpChannel,
  target: string,
  purpose: OtpPurpose,
): string {
  const secret =
    OTP_SECRET || process.env.AUTH_SECRET || process.env.SESSION_SECRET;

  if (!secret) {
    throw new Error("OTP signing secret is not configured");
  }

  const normalizedTarget = normalizeOtpTarget(channel, target);

  return crypto
    .createHmac("sha256", secret)
    .update(`${purpose}:${channel}:${normalizedTarget}:${code.trim()}`)
    .digest("hex");
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");

  if (bufA.length !== bufB.length || bufA.length === 0) {
    return false;
  }

  return crypto.timingSafeEqual(bufA, bufB);
}

export async function deliverOtpCode(params: {
  channel: OtpChannel;
  target: string;
  code: string;
  purpose: OtpPurpose;
}): Promise<void> {
  const { channel, target, code, purpose } = params;

  if (channel === "phone") {
    throw new Error("SMS provider is not configured yet");
  }

  if (!resend) {
    throw new Error("RESEND_API_KEY is not configured");
  }

  const from = process.env.OTP_FROM_EMAIL;

  if (!from) {
    throw new Error("OTP_FROM_EMAIL is not configured");
  }

  const subject =
    purpose === "register"
      ? "تأكيد حسابك في وصل WASL"
      : "رمز التحقق الخاص بك - WASL";

  const { error } = await resend.emails.send({
    from,
    to: target,
    subject,
    html: `
      <div dir="rtl" style="font-family:Arial,sans-serif;padding:24px">
        <h2>مرحباً بك في وصل WASL</h2>
        <p>رمز التحقق الخاص بك هو:</p>
        <div style="font-size:32px;font-weight:bold;letter-spacing:8px">
          ${code}
        </div>
        <p>صلاحية الرمز 10 دقائق.</p>
        <p>إذا لم تطلب هذا الرمز، فتجاهل الرسالة.</p>
      </div>
    `,
  });

  if (error) {
    console.error("[WASL OTP EMAIL ERROR]", error);
    throw new Error("تعذر إرسال رسالة التحقق");
  }
}