"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import UiIcon from "@/components/UiIcon";
import { useLanguage } from "@/components/LanguageProvider";
import type { MenuItem } from "@/lib/menu";
import type { TranslationKey } from "@/lib/i18n";

type SideMenuProps = {
  items: MenuItem[];
  onNavigate?: () => void;
};

const MENU_GROUPS: { title: TranslationKey; links: string[] }[] = [
  { title: "mySpace", links: ["/profile", "/"] },
  { title: "communication", links: ["/friends", "/messages", "/notifications", "/support"] },
  { title: "discoverWasl", links: ["/watch", "/marketplace", "/groups", "/pages", "/events"] },
  { title: "library", links: ["/memories", "/saved"] },
  { title: "tools", links: ["/earnings", "/performance", "/advertising"] },
  { title: "platformManagement", links: ["/admin"] },
  { title: "accountSection", links: ["/settings"] },
];

const LABEL_KEYS: Record<string, TranslationKey> = {
  "/": "home",
  "/friends": "friends",
  "/watch": "video",
  "/marketplace": "marketplace",
  "/groups": "groups",
  "/pages": "pages",
  "/events": "events",
  "/memories": "memories",
  "/saved": "saved",
  "/messages": "messages",
  "/notifications": "notifications",
  "/support": "support",
  "/performance": "performance",
  "/advertising": "advertising",
  "/earnings": "earnings",
  "/settings": "settings",
  "/admin": "adminDashboard",
};

function getLabel(item: MenuItem, t: (key: TranslationKey) => string) {
  if (item.href.startsWith("/profile/")) return t("profilePersonal");
  const key = LABEL_KEYS[item.href];
  return key ? t(key) : item.label;
}

export default function SideMenu({ items, onNavigate }: SideMenuProps) {
  const path = usePathname();
  const { t } = useLanguage();

  return (
    <nav aria-label={t("menu")} className="space-y-5">
      {MENU_GROUPS.map((group) => {
        const groupItems = items.filter((item) =>
          group.links.some((href) =>
            href === "/profile"
              ? item.href.startsWith("/profile/")
              : item.href === href,
          ),
        );

        if (!groupItems.length) return null;

        return (
          <section key={group.title} className="min-w-0 space-y-2">
            <h3 className="wasl-menu-section-title px-3 text-[11px] font-extrabold tracking-wide">
              {t(group.title)}
            </h3>

            {groupItems.map((item) => {
              const active =
                item.href === "/"
                  ? path === "/"
                  : path === item.href || path.startsWith(item.href + "/");

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`wasl-menu-item flex min-h-12 min-w-0 items-center gap-3 rounded-2xl px-3 py-2.5 font-semibold ${
                    active ? "wasl-menu-item-active font-bold" : "text-slate-700"
                  }`}
                >
                  <span className="wasl-menu-icon shrink-0" aria-hidden="true">
                    <UiIcon name={item.icon} size={20} />
                  </span>
                  <span className="min-w-0 flex-1 break-words">{getLabel(item, t)}</span>
                  {!!item.badge && item.badge > 0 && (
                    <span className="shrink-0 rounded-full bg-rose-500 px-2 py-0.5 text-xs font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                  {active && <span className="h-2 w-2 shrink-0 rounded-full bg-[#bd9560]" />}
                </Link>
              );
            })}
          </section>
        );
      })}
    </nav>
  );
}
