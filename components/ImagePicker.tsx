"use client";

import { useRef, useState } from "react";

function resize(file: File, maxSize: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("canvas"));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function ImagePicker({
  name = "image",
  label = "📷 صورة",
  maxSize = 1280,
  className = "btn text-sm",
  showPreview = true,
}: {
  name?: string;
  label?: string;
  maxSize?: number;
  className?: string;
  showPreview?: boolean;
}) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLInputElement>(null);

  return (
    <div className="inline-block">
      <input type="hidden" name={name} value={value} />
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            setValue(await resize(f, maxSize));
          } catch {
            alert("تعذر قراءة الصورة");
          }
        }}
      />
      <button type="button" className={className} onClick={() => ref.current?.click()}>
        {value ? "✅ تغيير الصورة" : label}
      </button>
      {value && (
        <button
          type="button"
          className="mr-2 text-sm text-red-600"
          onClick={() => {
            setValue("");
            if (ref.current) ref.current.value = "";
          }}
        >
          إزالة
        </button>
      )}
      {value && showPreview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="mt-2 max-h-48 rounded-lg" />
      )}
    </div>
  );
}
