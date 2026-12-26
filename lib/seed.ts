import { sql } from "drizzle-orm";
import { db } from "@/db";
import {
  events,
  friendships,
  groupMembers,
  groups,
  marketItems,
  pageFollows,
  pages,
  posts,
  settings,
  users,
} from "@/db/schema";
import { hashPassword } from "@/lib/auth";

const g = globalThis as typeof globalThis & { __seedPromise?: Promise<void> };

/**
 * Optional first-run bootstrap. Never ship a known/default administrator password.
 * Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD in the server environment.
 * Demo content is inserted only when SEED_DEMO_DATA=true.
 */
export function ensureSeed() {
  if (!g.__seedPromise) {
    g.__seedPromise = runSeed().catch((e) => {
      g.__seedPromise = undefined;
      throw e;
    });
  }
  return g.__seedPromise;
}

async function runSeed() {
  const [{ c }] = await db.select({ c: sql<number>`count(*)::int` }).from(users);
  if (c > 0) return;

  const adminEmail = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword || adminPassword.length < 12) {
    // Registration remains available, but no predictable privileged account is created.
    return;
  }
  if (!/^\S+@\S+\.\S+$/.test(adminEmail)) {
    throw new Error("BOOTSTRAP_ADMIN_EMAIL must be a valid email address");
  }

  const [admin] = await db.insert(users).values({
    name: "مدير النظام",
    email: adminEmail,
    passwordHash: hashPassword(adminPassword),
    role: "super_admin",
    bio: "مدير المنصة",
  }).returning();

  await db.insert(settings).values([
    { key: "siteName", value: "منصتي" },
    { key: "earningsVisible", value: "false" },
  ]).onConflictDoNothing();

  if (process.env.SEED_DEMO_DATA !== "true") return;
  const demoPassword = process.env.DEMO_USER_PASSWORD;
  if (!demoPassword || demoPassword.length < 12) {
    throw new Error("Set DEMO_USER_PASSWORD (at least 12 characters) when SEED_DEMO_DATA=true");
  }

  const demoHash = hashPassword(demoPassword);
  const demo = await db.insert(users).values([
    { name: "سارة أحمد", email: "sara@example.com", city: "جدة", work: "مصممة جرافيك", bio: "أحب التصميم والسفر ✈️" },
    { name: "محمد علي", email: "mohamed@example.com", city: "القاهرة", work: "مهندس برمجيات", bio: "مطور ويب ومحب للتقنية" },
    { name: "ليلى حسن", email: "layla@example.com", city: "عمّان", work: "معلمة", bio: "القراءة هي حياتي 📚" },
    { name: "يوسف خالد", email: "yousef@example.com", city: "دبي", work: "رائد أعمال", bio: "بناء المشاريع الناشئة" },
    { name: "نور الدين", email: "nour@example.com", city: "الدار البيضاء", work: "مصور", bio: "أصور اللحظات 📷" },
  ].map((u) => ({ ...u, passwordHash: demoHash }))).returning();

  await db.insert(friendships).values([
    { requesterId: admin.id, addresseeId: demo[0].id, status: "accepted" },
    { requesterId: demo[1].id, addresseeId: admin.id, status: "accepted" },
    { requesterId: demo[2].id, addresseeId: admin.id, status: "pending" },
  ]);
  await db.insert(posts).values([
    { userId: admin.id, content: "مرحباً بكم في منصتنا الجديدة! 🎉 شاركونا أخباركم وصوركم.", privacy: "public" },
    { userId: demo[0].id, content: "صباح الخير للجميع ☀️ يوم جديد وفرصة جديدة!", feeling: "😊 سعيد", privacy: "public" },
    { userId: demo[1].id, content: "انتهيت للتو من إطلاق مشروعي الجديد، شكراً لكل من دعمني 💪", privacy: "public" },
    { userId: demo[2].id, content: "كتاب اليوم: رحلة في عالم المعرفة. أنصح الجميع بقراءته 📖", privacy: "public" },
    { userId: demo[3].id, content: "نصيحة اليوم: ابدأ صغيراً وفكّر كبيراً.", privacy: "public" },
    { userId: demo[4].id, content: "غروب الشمس اليوم كان مذهلاً 🌅", feeling: "😍 معجب", privacy: "public" },
  ]);
  const gs = await db.insert(groups).values([
    { name: "مطورو الويب العرب", description: "مجتمع لمناقشة تطوير الويب والبرمجة", ownerId: demo[1].id },
    { name: "عشاق التصوير", description: "شاركنا أجمل صورك وتعلّم فنون التصوير", ownerId: demo[4].id },
    { name: "ريادة الأعمال", description: "أفكار ونصائح للمشاريع الناشئة", ownerId: demo[3].id },
  ]).returning();
  await db.insert(groupMembers).values([
    ...gs.map((x) => ({ groupId: x.id, userId: x.ownerId })),
    { groupId: gs[0].id, userId: admin.id },
  ]);
  const ps = await db.insert(pages).values([
    { name: "أخبار التقنية", category: "أخبار وإعلام", description: "آخر أخبار التقنية والتكنولوجيا", ownerId: demo[1].id },
    { name: "وصفات سهلة", category: "طعام", description: "وصفات سريعة ولذيذة كل يوم", ownerId: demo[2].id },
    { name: "عالم السفر", category: "سفر", description: "وجهات سياحية وتجارب سفر", ownerId: demo[0].id },
  ]).returning();
  await db.insert(pageFollows).values({ pageId: ps[0].id, userId: admin.id });
  const day = 86400 * 1000;
  await db.insert(events).values([
    { title: "ملتقى المطورين السنوي", description: "يوم كامل من الورش والمحاضرات", location: "الرياض - مركز المؤتمرات", startsAt: new Date(Date.now() + 7 * day), creatorId: demo[1].id },
    { title: "معرض التصوير الفوتوغرافي", description: "معرض لأفضل الأعمال", location: "دبي", startsAt: new Date(Date.now() + 14 * day), creatorId: demo[4].id },
  ]);
  await db.insert(marketItems).values([
    { sellerId: demo[3].id, title: "لابتوب ماك بوك برو", price: "4500", category: "إلكترونيات", city: "دبي", description: "حالة ممتازة، استخدام خفيف" },
    { sellerId: demo[0].id, title: "كاميرا كانون احترافية", price: "2200", category: "إلكترونيات", city: "جدة", description: "مع عدستين وحقيبة" },
    { sellerId: demo[2].id, title: "مجموعة كتب متنوعة", price: "150", category: "كتب", city: "عمّان", description: "30 كتاباً في مجالات مختلفة" },
    { sellerId: demo[1].id, title: "كرسي مكتب مريح", price: "300", category: "أثاث", city: "القاهرة", description: "كرسي طبي مريح للمكتب" },
  ]);
}

