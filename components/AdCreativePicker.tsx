"use client";

import { useState } from "react";

export default function AdCreativePicker({
  initialData = "",
  initialMimeType = "",
  initialAltText = "",
  required = true,
}: {
  initialData?: string;
  initialMimeType?: string;
  initialAltText?: string;
  required?: boolean;
}) {
  const [mediaData, setMediaData] = useState(initialData);
  const [mimeType, setMimeType] = useState(initialMimeType);
  const [error, setError] = useState("");

  return (
    <div className="space-y-2">
      <input type="hidden" name="mediaData" value={mediaData} />
      <input type="hidden" name="mimeType" value={mimeType} />
      <label className="block text-sm font-bold">
        صورة أو فيديو إعلاني
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
          required={required && !initialData}
          className="input mt-2 block w-full"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            setError("");
            if (!file) return;
            if (file.size > 4_000_000) {
              setError("الحد الأقصى لحجم الملف 4 ميغابايت.");
              event.currentTarget.value = "";
              return;
            }
            const allowed = [
              "image/jpeg",
              "image/png",
              "image/webp",
              "video/mp4",
              "video/webm",
            ];
            if (!allowed.includes(file.type)) {
              setError("نوع الملف غير مدعوم.");
              event.currentTarget.value = "";
              return;
            }
            const reader = new FileReader();
            reader.onerror = () => setError("تعذر قراءة الملف.");
            reader.onload = () => {
              setMediaData(String(reader.result));
              setMimeType(file.type);
            };
            reader.readAsDataURL(file);
          }}
        />
      </label>
      {mediaData && (
        <div className="text-xs text-emerald-700" role="status">
          تم تجهيز {mimeType.startsWith("video/") ? "الفيديو" : "الصورة"} للإرسال.
        </div>
      )}
      {!required && !mediaData && (
        <p className="text-xs text-muted">اتركه فارغاً للاحتفاظ بالوسائط الحالية، أو اختر ملفاً بديلاً.</p>
      )}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <label className="block text-sm font-bold">
        وصف الصورة لقارئات الشاشة
        <input
          name="altText"
          defaultValue={initialAltText}
          maxLength={200}
          className="input mt-1"
        />
      </label>
    </div>
  );
}
