import { createHmac, timingSafeEqual } from "crypto";

export function createMfaSessionProof(userId: number, sessionToken: string, expiresAtMs: number, secret: string) {
  const payload = `${userId}.${sessionToken}.${expiresAtMs}`;
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyMfaSessionProof(
  proof: string,
  userId: number,
  sessionToken: string,
  secret: string,
  nowMs = Date.now(),
) {
  const [uid, token, expiresAtRaw, signature] = proof.split(".");
  const expiresAtMs = Number(expiresAtRaw);
  if (uid !== String(userId) || token !== sessionToken || !signature || !Number.isSafeInteger(expiresAtMs) || expiresAtMs <= nowMs) return false;
  const payload = `${uid}.${token}.${expiresAtMs}`;
  const expected = Buffer.from(createHmac("sha256", secret).update(payload).digest("base64url"));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
