export type WaslHelpSource = {
  href: string;
  label: string;
};

export type WaslHelpAnswer = {
  answer: string;
  sources: WaslHelpSource[];
};

type HelpEntry = WaslHelpAnswer & {
  title: string;
  keywords: string[];
};

const HELP_ENTRIES: HelpEntry[] = [
  {
    title: "إنشاء منشور",
    keywords: ["منشور", "منشورا", "منشورات", "نشر", "انشر", "انشاء", "انشئ", "صوره", "فيديو", "وصّل فكرة"],
    answer: "من الصفحة الرئيسية افتح مساحة إنشاء المنشور، واكتب النص أو أضف صورة أو فيديو، ثم أرسل المنشور.",
    sources: [{ href: "/", label: "الصفحة الرئيسية" }],
  },
  {
    title: "اختيارات عرض الخلاصة",
    keywords: ["خلاصه", "الصفحه الرئيسيه", "الكل", "اصدقاء", "مجموعاتي", "محلي", "فلتر", "ترتيب", "عرض المنشورات"],
    answer: "من أعلى الخلاصة اختر «الكل» أو «الأصدقاء» أو «مجموعاتي» أو «محلي». يستمر تطبيق الخصوصية والحظر والكتم وإخفاء المحتوى على كل اختيار.",
    sources: [{ href: "/", label: "الخلاصة" }],
  },
  {
    title: "الخصوصية والسلامة والمظهر",
    keywords: ["اعدادات", "خصوصيه", "سلامه", "حظر", "محظور", "كتم", "مكتوم", "مخفي", "اخفاء", "مظهر", "داكن", "ليلي", "ثيم", "كلمه المرور", "كلمة المرور"],
    answer: "افتح «الإعدادات والخصوصية». من قسم السلامة والخصوصية يمكنك إدارة الحسابات المحظورة والمكتومة والمحتوى المخفي، ومن قسم المظهر تغيّر الوضع المرئي.",
    sources: [{ href: "/settings", label: "الإعدادات والخصوصية" }],
  },
  {
    title: "المجموعات والانضمام",
    keywords: ["مجموعه", "مجموعات", "المجموعه", "المجموعات", "انضمام", "انضم", "انشاء", "انشئ", "طلب الانضمام", "عامه", "خاصه", "مدينه", "مدينة"],
    answer: "افتح «المجموعات» لاكتشاف المجموعات. يمكنك الانضمام مباشرة إلى المجموعة العامة، أما المجموعة الخاصة فتُرسل طلباً وينتظر قبول مالكها أو الإدارة.",
    sources: [{ href: "/groups", label: "المجموعات" }],
  },
  {
    title: "الفعاليات",
    keywords: ["فعاليه", "فعاليات", "حدث", "احداث", "انشاء", "انشئ", "انشاء فعاليه", "مهتم", "ساحضر", "حضور", "تاريخ الفعاليه"],
    answer: "من صفحة الفعاليات أنشئ فعالية بعنوان وموعد، ويمكنك إضافة مكان وتفاصيل. بعد ذلك اختر «سأحضر» أو «مهتم» لتسجيل استجابتك.",
    sources: [{ href: "/events", label: "الفعاليات" }],
  },
  {
    title: "الرسائل",
    keywords: ["رساله", "رسائل", "محادثه", "محادثات", "مراسله", "اتواصل", "التواصل"],
    answer: "افتح «الرسائل» من قائمة وصل لعرض محادثاتك. لا تشارك كلمة المرور أو رموز التحقق في الرسائل.",
    sources: [{ href: "/messages", label: "الرسائل" }],
  },
  {
    title: "الدعم والبلاغات والاعتراضات",
    keywords: ["دعم", "بلاغ", "ابلاغ", "ابلغ", "مشكله", "مساعدة", "اعتراض", "قرار اشراف", "فريق وصل"],
    answer: "افتح «مركز البلاغات والدعم» لإرسال استفسار، أو متابعة بلاغاتك وقرارات الإشراف وتقديم اعتراض عندما يكون متاحاً.",
    sources: [{ href: "/support", label: "مركز البلاغات والدعم" }],
  },
];

const STOP_WORDS = new Set([
  "كيف", "كيفيه", "اين", "وين", "ماذا", "ما", "هل", "من", "في", "على", "عن", "الى", "لي", "اريد", "ابي", "ممكن", "لو", "طريقة", "طريقه", "استخدم", "استخدام", "افتح", "اجد", "انا", "هو", "هي", "مع", "او", "و",
]);

function normalizeArabic(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function tokens(value: string) {
  return normalizeArabic(value)
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token))
    .flatMap((token) => token.startsWith("ال") && token.length > 5 ? [token, token.slice(2)] : [token]);
}

function relatedToken(left: string, right: string) {
  if (left === right) return true;
  if (Math.min(left.length, right.length) < 4) return false;
  return left.startsWith(right) || right.startsWith(left);
}

function noAnswer(): WaslHelpAnswer {
  return {
    answer: "لم أجد جواباً موثوقاً لهذا السؤال في دليل وصل المختصر. جرّب سؤالاً عن المنشورات أو الإعدادات أو المجموعات أو الفعاليات، أو تواصل مع فريق الدعم.",
    sources: [{ href: "/support", label: "مركز البلاغات والدعم" }],
  };
}

/** بحث محلي في دليل إرشادي ثابت؛ لا يقرأ بيانات الحساب ولا يرسل السؤال إلى خدمة خارجية. */
export function findWaslHelpAnswer(question: string): WaslHelpAnswer {
  const queryTokens = [...new Set(tokens(question))];
  if (queryTokens.length === 0) return noAnswer();

  const ranked = HELP_ENTRIES.map((entry) => {
    const entryTokens = [...new Set(tokens(`${entry.title} ${entry.keywords.join(" ")}`))];
    const matched = queryTokens.filter((queryToken) => entryTokens.some((entryToken) => relatedToken(queryToken, entryToken)));
    const score = matched.length / queryTokens.length;
    return { entry, score, matchedCount: matched.length };
  })
    .filter((item) => item.matchedCount > 0)
    .sort((left, right) => right.score - left.score);

  const best = ranked[0];
  if (!best || best.score < 0.45) return noAnswer();

  return { answer: best.entry.answer, sources: best.entry.sources };
}
