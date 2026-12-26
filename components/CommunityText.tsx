"use client";

import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";

type CommunityTextProps = { kind: "intro" | "tagline" | "moments" | "feed" | "empty" };

export default function CommunityText({ kind }: CommunityTextProps) {
  const { t } = useLanguage();

  if (kind === "intro") {
    return (
      <div className="wasl-path-intro-heading">
        <h1>{t("community")}</h1>
        <Link href="/friends" className="wasl-path-discover">
          {t("discoverFriends")} <span aria-hidden="true">←</span>
        </Link>
      </div>
    );
  }

  if (kind === "tagline") return <p className="wasl-path-tagline">{t("communityTagline")}</p>;
  if (kind === "moments") return <h2>{t("waslMoments")}</h2>;
  if (kind === "feed") return <h2>{t("fromCircles")}</h2>;

  return (
    <div className="card p-8 text-center text-muted">
      {t("noPosts")} {" "}
      <Link href="/friends" className="text-fb hover:underline">{t("addFriends")}</Link>.
    </div>
  );
}
