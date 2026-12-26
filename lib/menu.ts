export type MenuItem = {
  href: string;
  label: string;
  icon: string;
  badge?: number;
};

export function buildMenu(opts: {
  userId: number;
  showEarnings: boolean;
  isAdmin: boolean;
  friendRequests: number;
  unreadMessages: number;
  unreadNotifications: number;
}): MenuItem[] {
  const items: MenuItem[] = [
    { href: `/profile/${opts.userId}`, label: "ملفي الشخصي", icon: "profile" },
    { href: "/", label: "الصفحة الرئيسية", icon: "home" },
    { href: "/friends", label: "الأصدقاء", icon: "users", badge: opts.friendRequests },
    { href: "/watch", label: "فيديو", icon: "video" },
    { href: "/marketplace", label: "السوق", icon: "bag" },
    { href: "/groups", label: "المجموعات", icon: "groups" },
    { href: "/pages", label: "الصفحات", icon: "pages" },
    { href: "/events", label: "الأحداث", icon: "calendar" },
    { href: "/memories", label: "الذكريات", icon: "clock" },
    { href: "/saved", label: "المحفوظات", icon: "bookmark" },
    { href: "/messages", label: "الرسائل", icon: "chat", badge: opts.unreadMessages },
    { href: "/notifications", label: "الإشعارات", icon: "bell", badge: opts.unreadNotifications },
    { href: "/support", label: "مركز البلاغات والدعم", icon: "support" },
    { href: "/performance", label: "أداء الحساب", icon: "chart" },
    { href: "/advertising", label: "الإعلانات والترويج", icon: "megaphone" },
  ];
  if (opts.showEarnings) items.push({ href: "/earnings", label: "الأرباح", icon: "wallet" });
  items.push({ href: "/settings", label: "الإعدادات", icon: "settings" });
  if (opts.isAdmin) items.push({ href: "/admin", label: "لوحة التحكم", icon: "shield" });
  return items;
}
