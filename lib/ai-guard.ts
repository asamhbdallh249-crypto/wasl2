/**
 * WASL AI GUARD | حارس وصل الذكي
 * يتولى مساعدة فريق الإدارة في مراقبة المحتوى والحسابات وحماية القاصرين
 * دون اتخاذ قرار حظر نهائي منفرد.
 */

export type AiAnalysisResult = {
  riskScore: number;
  status: "approved" | "flagged" | "held_for_review";
  isSensitive: boolean;
  summary: string;
};

const VIOLENCE_OR_THREAT_WORDS = ["تهديد", "قتل", "تفجير", "ابتزاز", "انتحار"];
const SCAM_OR_PHISHING_PATTERNS = ["اربح مجانا", "اضغط هنا للربح", "كلمة المرور", "تحويل فوري"];
const ADULT_OR_NSFW_WORDS = ["إباحي", "للكبار فقط", "+18"];

export function analyzeContentWithAiGuard(params: {
  text: string;
  authorTier?: string;
  targetUserTier?: string;
}): AiAnalysisResult {
  const cleanText = (params.text || "").toLowerCase();
  let riskScore = 0;
  const reasons: string[] = [];
  let isSensitive = false;

  for (const w of VIOLENCE_OR_THREAT_WORDS) {
    if (cleanText.includes(w)) {
      riskScore += 55;
      reasons.push(`رصد مؤشر تهديد أو عنف (${w})`);
    }
  }

  for (const w of SCAM_OR_PHISHING_PATTERNS) {
    if (cleanText.includes(w)) {
      riskScore += 45;
      reasons.push(`رصد محاولة احتيال أو رابط مشبوه (${w})`);
    }
  }

  for (const w of ADULT_OR_NSFW_WORDS) {
    if (cleanText.includes(w)) {
      riskScore += 40;
      isSensitive = true;
      reasons.push(`محتوى حساس غير مناسب للقاصرين (${w})`);
    }
  }

  // بروتوكول حماية القاصرين (13-17 سنة)
  if (params.targetUserTier === "minor_13_17" && params.authorTier === "adult_18_plus") {
    riskScore += 20;
    reasons.push("تواصل من حساب بالغ تجاه حساب قاصر (مراقبة وقائية نشطة)");
  }

  let status: AiAnalysisResult["status"] = "approved";
  if (riskScore >= 75) {
    status = "held_for_review"; // تعليق مؤقت للمراجعة البشرية قبل النشر العام
  } else if (riskScore >= 35) {
    status = "flagged";
  }

  return {
    riskScore: Math.min(100, riskScore),
    status,
    isSensitive,
    summary: reasons.length
      ? `تقرير حارس وصل الذكي: ${reasons.join(" | ")}`
      : "سليم ومطابق لسياسات وَصْل",
  };
}
