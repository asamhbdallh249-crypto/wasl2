"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Avatar from "@/components/Avatar";
import SideMenu from "@/components/SideMenu";
import { useTheme } from "@/components/ThemeProvider";
import UiIcon from "@/components/UiIcon";
import { logoutAction } from "@/app/actions/auth";
import type { MenuItem } from "@/lib/menu";
import LanguageToggle from "@/components/LanguageToggle";
import { useLanguage } from "@/components/LanguageProvider";

const TABS = [
  { href: "/", icon: "home", labelKey: "home" },
  { href: "/friends", icon: "users", labelKey: "friends" },
  { href: "/watch", icon: "video", labelKey: "video" },
  { href: "/marketplace", icon: "bag", labelKey: "marketplace" },
  { href: "/groups", icon: "groups", labelKey: "groups" },
] as const;

/* ---------- أيقونات SVG للشريط السفلي ---------- */
function Svg({
  size = 22,
  children,
}: {
  size?: number;
  children: ReactNode;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const RocketIcon = ({ size }: { size?: number }) => (
  <Svg size={size}>
    <path d="M4.5 16.5c-1.5 1.2-2 4.5-2 4.5s3.3-.5 4.5-2" />
    <path d="M12 15l-3-3c.9-3.4 3.6-7.2 9-9 .3 5.4-2.6 8.1-6 9Z" />
    <path d="M9 12H5l-1 3 3-1 2-2Z" />
    <path d="M12 15v4l3-1 2-2v-4" />
    <circle cx="15" cy="9" r="1.4" />
  </Svg>
);

const BellIcon = ({ size }: { size?: number }) => (
  <Svg size={size}>
    <path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" />
    <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
  </Svg>
);

const MailIcon = ({ size }: { size?: number }) => (
  <Svg size={size}>
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="m4 7 8 6 8-6" />
  </Svg>
);

const CommunityIcon = ({ size }: { size?: number }) => (
  <Svg size={size}>
    <circle cx="9" cy="8" r="3" />
    <circle cx="17" cy="9" r="2.5" />
    <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
    <path d="M15 14.2a4.5 4.5 0 0 1 6 4.3" />
  </Svg>
);

const SearchIcon = ({ size }: { size?: number }) => (
  <Svg size={size}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Svg>
);

export default function Navbar({
  siteName,
  user,
  menu,
  unreadMessages,
  unreadNotifications,
  friendRequests,
}: {
  siteName: string;
  user: { id: number; name: string; avatar: string };
  menu: MenuItem[];
  unreadMessages: number;
  unreadNotifications: number;
  friendRequests: number;
}) {
  const path = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { theme, toggleTheme: applyThemeToggle } = useTheme();
  const { t } = useLanguage();
  const menuRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const canAccessAdmin = menu.some((item) => item.href === "/admin");

  const profilePath = `/profile/${user.id}`;
  const profileActive = path === profilePath;

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (
        menuRef.current?.contains(target) ||
        profileRef.current?.contains(target)
      ) {
        return;
      }
      setMenuOpen(false);
      setProfileOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setProfileOpen(false);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function closeMenus() {
    setMenuOpen(false);
    setProfileOpen(false);
  }

  function toggleMenu() {
    setProfileOpen(false);
    setMenuOpen((open) => !open);
  }

  function toggleProfile() {
    setMenuOpen(false);
    setProfileOpen((open) => !open);
  }

  function openPostComposer() {
    closeMenus();
    if (path === "/") {
      window.dispatchEvent(new Event("wasl:open-composer"));
      return;
    }
    router.push("/?compose=1");
  }

  function toggleTheme() {
    applyThemeToggle();
    closeMenus();
  }

  const iconBtn =
    "wasl-icon-button relative flex h-10 w-10 items-center justify-center rounded-2xl transition";

  const badge = (n: number) =>
      n > 0 ? (
      <span className="absolute -start-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[11px] font-bold leading-5 text-white ring-2 ring-[var(--wasl-card)]">
        {n > 99 ? "99+" : n}
      </span>
    ) : null;

  const navItem = (active: boolean) =>
    `wasl-path-item relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-bold transition ${
      active ? "wasl-nav-active" : ""
    }`;

  const notificationsActive = path.startsWith("/notifications");
  const messagesActive = path.startsWith("/messages");
  const communityActive = path === "/";

  return (
    <>
      <header
        aria-label={`${siteName} | WASL`}
        className="wasl-header wasl-navbar-compact sticky top-0 z-40 backdrop-blur-xl"
      >
        <div className="mx-auto flex h-14 max-w-[1500px] items-center gap-2 px-3">
          <Link
            href="/"
            className="wasl-logo-link flex shrink-0 items-center gap-2"
            aria-label={t("home")}
          >
            <span className="wasl-logo-frame flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1F6F5C] to-[#2E9C80] p-1 shadow-md ring-2 ring-[#C8956A]/60">
              <img
                src="/wasl-logo.png"
                alt="وصل"
                className="h-full w-full rounded-xl object-contain"
              />
            </span>
            <span className="wasl-brand-name text-xl font-black leading-none">وصل</span>
          </Link>

          {/* بحث الجوال: أيقونة فقط */}
          <Link
            href="/search"
            aria-label={t("search")}
            title={t("search")}
            className={`${iconBtn} sm:hidden`}
          >
            <SearchIcon size={20} />
          </Link>

          {/* بحث الشاشات الكبيرة */}
          <form
            action="/search"
            role="search"
            className="mr-1 hidden flex-1 sm:block sm:flex-none"
          >
            <input
              type="search"
              name="q"
              dir="auto"
              aria-label={t("search")}
              placeholder={t("search")}
              className="wasl-search w-full rounded-full px-4 py-2.5 text-sm outline-none transition placeholder:text-[var(--wasl-muted)] sm:w-64"
            />
          </form>

          <nav className="mx-auto hidden h-full items-stretch gap-1 lg:flex">
            {TABS.map((tab) => {
              const active =
                tab.href === "/" ? path === "/" : path.startsWith(tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  title={t(tab.labelKey)}
                  aria-current={active ? "page" : undefined}
                  className={`wasl-tab relative flex w-24 items-center justify-center border-b-[3px] transition hover:bg-[var(--wasl-soft-bg)] ${
                    active
                      ? "border-transparent text-[var(--wasl-purple)]"
                      : "border-transparent text-[var(--wasl-muted)]"
                  }`}
                >
                  <UiIcon name={tab.icon} size={21} />
                  <span className="wasl-tab-label">{t(tab.labelKey)}</span>
                </Link>
              );
            })}
          </nav>

          <div className="ms-auto flex items-center gap-2 lg:ms-0">
            <button
              type="button"
              aria-label={t("menu")}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={toggleMenu}
              className={iconBtn}
              title={t("menu")}
            >
              <UiIcon name="menu" size={20} />
              {badge(friendRequests)}
            </button>

            {/* على الجوال تظهر الرسائل والإشعارات في الشريط السفلي فقط */}
            <Link
              href="/messages"
              aria-label={t("messages")}
              className={`${iconBtn} max-sm:hidden`}
              title={t("messages")}
            >
              <UiIcon name="chat" size={19} />
              {badge(unreadMessages)}
            </Link>
            <Link
              href="/notifications"
              aria-label={t("notifications")}
              className={`${iconBtn} max-sm:hidden`}
              title={t("notifications")}
            >
              <UiIcon name="bell" size={19} />
              {badge(unreadNotifications)}
            </Link>

            <button
              type="button"
              onClick={toggleProfile}
              aria-haspopup="menu"
              aria-expanded={profileOpen}
              aria-label={`${t("profile")}: ${user.name}`}
              title={user.name}
              className="rounded-full transition hover:opacity-90"
            >
              <Avatar user={user} size={40} />
            </button>
          </div>
        </div>

        {menuOpen && (
          <div
            ref={menuRef}
            role="menu"
            className="wasl-dropdown absolute end-2 top-[60px] z-50 max-h-[80vh] w-80 max-w-[calc(100vw-1rem)] overflow-y-auto rounded-[1.7rem] p-3"
          >
            <div className="mb-3 flex items-center justify-between border-b border-[var(--wasl-line)] px-2 pb-3">
              <h3 className="text-xl font-extrabold text-[var(--wasl-purple)]">{t("menu")}</h3>
              <span className="rounded-full bg-[var(--wasl-soft-bg)] px-3 py-1 text-xs font-bold text-[var(--wasl-purple)]">
                WASL
              </span>
            </div>

            <SideMenu items={menu} onNavigate={closeMenus} />

            <div className="mt-3">
              <LanguageToggle fullWidth />
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={theme === "dark"}
              className="wasl-dropdown-row mt-3 flex w-full items-center gap-3 rounded-2xl border border-[var(--wasl-line)] p-3 text-start font-semibold"
            >
              <span className="wasl-menu-icon">
                <UiIcon name={theme === "dark" ? "sun" : "moon"} size={20} />
              </span>
              <span className="flex-1">
                {theme === "dark" ? t("lightMode") : t("darkMode")}
              </span>
              <span className="text-xs text-[var(--wasl-muted)]">
                {theme === "dark" ? t("enabled") : t("available")}
              </span>
            </button>
          </div>
        )}

        {profileOpen && (
          <div
            ref={profileRef}
            className="wasl-dropdown absolute end-2 top-[60px] z-50 w-72 max-w-[calc(100vw-1rem)] rounded-[1.6rem] p-3"
          >
            <Link
              href={profilePath}
              onClick={closeMenus}
              className="flex items-center gap-3 rounded-xl border border-[var(--wasl-line)] p-2 transition hover:bg-[var(--wasl-soft-bg)]"
            >
              <Avatar user={user} size={44} />
              <span dir="auto" className="min-w-0 break-words font-semibold">{user.name}</span>
            </Link>

            <Link
              href="/settings"
              onClick={closeMenus}
              className="wasl-dropdown-row mt-2 flex items-center gap-3 rounded-xl p-2"
            >
              <UiIcon name="settings" size={18} />
              <span>{t("settings")}</span>
            </Link>

            <form action={logoutAction}>
              <button
                type="submit"
                className="wasl-dropdown-row mt-1 flex w-full items-center gap-3 rounded-xl p-2 text-start"
              >
                <UiIcon name="logout" size={18} />
                <span>{t("logout")}</span>
              </button>
            </form>
          </div>
        )}
      </header>

      {/* شريط التنقل السفلي للجوال */}
      <nav
        aria-label={t("menu")}
        dir="ltr"
        className={`wasl-bottom-nav wasl-path-nav fixed inset-x-0 bottom-0 z-[100] grid ${
          canAccessAdmin ? "grid-cols-6" : "grid-cols-5"
        } border-t px-2 pb-[max(env(safe-area-inset-bottom),7px)] pt-2 backdrop-blur-xl lg:hidden`}
      >
        <Link
          href={profilePath}
          aria-current={profileActive ? "page" : undefined}
          className={navItem(profileActive)}
        >
          <RocketIcon size={22} />
          <span>{t("mySpace")}</span>
        </Link>

        <Link
          href="/notifications"
          aria-current={notificationsActive ? "page" : undefined}
          className={navItem(notificationsActive)}
        >
          <BellIcon size={22} />
          <span>{t("alerts")}</span>
          {badge(unreadNotifications)}
        </Link>

        <button
          type="button"
          aria-label={t("connectIdea")}
          onClick={openPostComposer}
          className="wasl-path-create relative -mt-7 flex min-h-16 flex-col items-center justify-center gap-1 rounded-full text-[11px] font-black transition"
        >
          <span className="wasl-path-create-icon" aria-hidden="true">
            +
          </span>
          <span>{t("connectIdea")}</span>
          {badge(friendRequests)}
        </button>

        <Link
          href="/messages"
          aria-current={messagesActive ? "page" : undefined}
          className={navItem(messagesActive)}
        >
          <MailIcon size={22} />
          <span>{t("messages")}</span>
          {badge(unreadMessages)}
        </Link>

        <Link
          href="/"
          aria-current={communityActive ? "page" : undefined}
          className={navItem(communityActive)}
        >
          <CommunityIcon size={22} />
          <span>{t("community")}</span>
        </Link>

        {canAccessAdmin && (
          <Link
            href="/admin"
            aria-current={path.startsWith("/admin") ? "page" : undefined}
            className={navItem(path.startsWith("/admin"))}
          >
            <UiIcon name="shield" size={22} />
            <span>{t("administration")}</span>
          </Link>
        )}
      </nav>
    </>
  );
}
