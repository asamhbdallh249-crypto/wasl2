"use client";

import { reportAdvertisement, visitAdvertisement } from "@/app/actions/advertising";

type Props = {
  campaignId: number;
  title: string;
  body: string;
  mediaKind: string;
  mimeType: string;
  altText: string;
};

export default function SponsoredAd(props: Props) {
  return (
    <article className="card overflow-hidden border border-amber-300/70" aria-label="إعلان ممول">
      <div className="flex items-center justify-between gap-2 px-4 pt-4">
        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-900">
          إعلان ممول
        </span>
        <details className="relative">
          <summary className="cursor-pointer rounded-lg px-2 py-1 text-xs font-bold text-muted">
            الإبلاغ
          </summary>
          <form action={reportAdvertisement} className="absolute left-0 z-10 mt-2 w-64 space-y-2 rounded-xl border bg-white p-3 shadow-xl">
            <input type="hidden" name="campaignId" value={props.campaignId} />
            <label className="block text-xs font-bold">
              سبب البلاغ
              <textarea name="reason" required minLength={5} maxLength={500} className="input mt-1" />
            </label>
            <button className="btn text-xs">إرسال البلاغ</button>
          </form>
        </details>
      </div>
      <div className="px-4 pb-3 pt-2">
        <h2 className="font-extrabold">{props.title}</h2>
        {props.body && <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{props.body}</p>}
      </div>
      {props.mediaKind === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/ads/${props.campaignId}/creative`} alt={props.altText} className="max-h-[34rem] w-full object-contain" />
      ) : (
        <video controls playsInline preload="metadata" className="max-h-[34rem] w-full">
          <source src={`/api/ads/${props.campaignId}/creative`} type={props.mimeType} />
        </video>
      )}
      <div className="p-4">
        <form action={visitAdvertisement.bind(null, props.campaignId)}>
          <button className="btn btn-primary w-full">زيارة الموقع</button>
        </form>
      </div>
    </article>
  );
}
