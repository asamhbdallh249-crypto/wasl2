"use client";

import { useTransition } from "react";
import { setUserEarningsMode } from "@/app/actions/admin";

export default function EarningsModeSelect({
  userId,
  mode,
}: {
  userId: number;
  mode: string;
}) {
  const [pending, start] = useTransition();
  return (
    <select
      disabled={pending}
      defaultValue={mode}
      onChange={(e) => {
        const v = e.target.value;
        start(async () => {
          await setUserEarningsMode(userId, v);
        });
      }}
      className={`rounded-lg border px-2 py-1 text-sm ${
        mode === "show"
          ? "border-green-400 bg-green-50"
          : mode === "hide"
            ? "border-red-400 bg-red-50"
            : "border-gray-300"
      }`}
    >
      <option value="default">حسب الإعداد العام</option>
      <option value="show">✅ إظهار دائماً</option>
      <option value="hide">🚫 إخفاء دائماً</option>
    </select>
  );
}
