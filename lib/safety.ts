export type AgeProfile = {
  dateOfBirth?: string | null;
  accountTier?: string | null;
};

/** Returns a UTC age for a valid YYYY-MM-DD date, or null when unknown/invalid. */
export function calculateAge(dateOfBirth: string | null | undefined, at = new Date()): number | null {
  if (!dateOfBirth || !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) return null;

  const [year, month, day] = dateOfBirth.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day ||
    date.getTime() > Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate())
  ) {
    return null;
  }

  let age = at.getUTCFullYear() - year;
  if (
    at.getUTCMonth() < month - 1 ||
    (at.getUTCMonth() === month - 1 && at.getUTCDate() < day)
  ) {
    age -= 1;
  }
  return age;
}

/** The recorded tier is retained as a compatibility fallback for legacy accounts. */
export function isMinorAccount(profile: AgeProfile): boolean {
  const age = calculateAge(profile.dateOfBirth);
  return age === null
    ? profile.accountTier === "minor_13_17"
    : age >= 13 && age < 18;
}

export const SAFETY_REPORT_REASONS = [
  "spam",
  "harassment",
  "hate",
  "sexual_content",
  "violence",
  "child_safety",
  "impersonation",
  "other",
] as const;

export type SafetyReportReason = (typeof SAFETY_REPORT_REASONS)[number];

export function isSafetyReportReason(value: string): value is SafetyReportReason {
  return (SAFETY_REPORT_REASONS as readonly string[]).includes(value);
}

export function safeReturnPath(value: string | null | undefined, fallback = "/"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  return value.slice(0, 500);
}
