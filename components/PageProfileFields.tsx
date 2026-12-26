import type { Language } from "@/lib/i18n";
import { PAGE_PROFILE_TYPES } from "@/lib/page-profiles";

type PageProfileValues = {
  name: string;
  pageType: string;
  category: string;
  description: string;
  city: string;
  contactUrl: string;
};

type Props = { values?: PageProfileValues; language: Language };

export default function PageProfileFields({ values, language }: Props) {
  const text = (arabic: string, english: string) => language === "en" ? english : arabic;

  return (
    <>
      <input name="name" required maxLength={100} defaultValue={values?.name ?? ""} placeholder={text("اسم الصفحة", "Page name")} className="input" />
      <label className="block space-y-1 text-sm">
        <span>{text("نوع الصفحة", "Page type")}</span>
        <select name="pageType" defaultValue={values?.pageType ?? "general"} className="input">
          {PAGE_PROFILE_TYPES.map((item) => (
            <option key={item.value} value={item.value}>
              {language === "en" ? item.labelEn : item.labelAr}
            </option>
          ))}
        </select>
      </label>
      <input
        name="category"
        maxLength={60}
        defaultValue={values?.category ?? ""}
        placeholder={text("الفئة (مثال: تقنية، طعام، تصميم)", "Category (e.g. technology, food, design)")}
        className="input"
      />
      <textarea
        name="description"
        rows={3}
        maxLength={500}
        defaultValue={values?.description ?? ""}
        placeholder={text("نبذة عن الصفحة", "About this page")}
        className="input"
      />
      <label className="block space-y-1 text-sm">
        <span>{text("المدينة (اختياري)", "City (optional)")}</span>
        <input
          name="city"
          maxLength={80}
          defaultValue={values?.city ?? ""}
          placeholder={text("مثال: الرياض", "e.g. Riyadh")}
          className="input"
          dir="auto"
        />
      </label>
      <label className="block space-y-1 text-sm">
        <span>{text("رابط التواصل أو الموقع (اختياري)", "Contact or website link (optional)")}</span>
        <input
          name="contactUrl"
          type="url"
          maxLength={2048}
          defaultValue={values?.contactUrl ?? ""}
          placeholder="https://example.com"
          className="input"
          dir="ltr"
        />
        <span className="block text-xs text-muted">
          {text(
            "يظهر الرابط للعامة إذا أضفته، ويجب أن يبدأ بـ https:// أو http://.",
            "The link is public when added and must start with https:// or http://.",
          )}
        </span>
      </label>
    </>
  );
}
