/* eslint-disable @next/next/no-img-element */

const COLORS = [
  "#126b62",
  "#bd9560",
  "#238b82",
  "#0b4945",
  "#9c805d",
  "#477b70",
  "#315b52",
  "#76a99b",
];

export default function Avatar({
  user,
  size = 40,
  className = "",
}: {
  user: { id: number; name: string; avatar?: string };
  size?: number;
  className?: string;
}) {
  const style = { width: size, height: size, minWidth: size };
  if (user.avatar) {
    return (
      <img
        src={user.avatar}
        alt={user.name}
        style={style}
        className={`rounded-full object-cover ${className}`}
      />
    );
  }
  return (
    <span style={style} className={`inline-flex items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-emerald-100 via-green-50 to-amber-50 ring-2 ring-white shadow-[0_2px_8px_rgba(15,70,150,.16)] ${className}`}>
      <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={`الصورة الافتراضية لـ ${user.name}`}>
        <circle cx="50" cy="39" r="19" fill="#d9a783" />
        <path d="M30 39c0-18 9-27 21-27 14 0 22 11 20 28-4-8-12-13-21-13-8 0-15 4-20 12Z" fill="#334155" />
        <path d="M12 102c2-25 16-38 38-38s36 13 38 38" fill="#126b62" />
        <path d="M39 67l11 10 11-10" fill="#ffffff" opacity=".9" />
        <path d="M39 61c3 6 7 9 11 9s9-3 12-9" fill="none" stroke="#c18a6b" strokeWidth="3" strokeLinecap="round" />
      </svg>
    </span>
  );
}
