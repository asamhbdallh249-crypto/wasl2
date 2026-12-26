"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

interface BackButtonProps {
  fallbackHref?: string;
  label?: string;
  className?: string;
}

export default function BackButton({
  fallbackHref = "/",
  label = "رجوع",
  className = "btn",
}: BackButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const currentPath = useRef(pathname);
  const previousPath = useRef<string | null>(null);

  useEffect(() => {
    if (currentPath.current !== pathname) {
      previousPath.current = currentPath.current;
      currentPath.current = pathname;
    }
  }, [pathname]);

  function goBack() {
    if (previousPath.current && previousPath.current !== pathname) {
      router.back();
      return;
    }
    const sameOriginReferrer =
      typeof document !== "undefined" &&
      document.referrer.startsWith(window.location.origin);

    if (window.history.length > 1 && sameOriginReferrer) {
      router.back();
      return;
    }

    router.push(fallbackHref === pathname ? "/" : fallbackHref);
  }

  return (
    <button type="button" onClick={goBack} className={className} aria-label={label}>
      ← {label}
    </button>
  );
}
