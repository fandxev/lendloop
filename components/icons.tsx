import { CategoryKey } from "@/lib/labels";

// simple line icons, one per category, each with its own soft colour
const PATHS: Record<CategoryKey, string> = {
  power_tools: "M4 8h10l3 2.5L14 13H4z M7 13v6h3.5v-6 M17 10.5h3.5",
  hand_tools: "M14.5 3.5l6 6-3 3-6-6z M12 9l-7.5 7.5a2.1 2.1 0 003 3L15 12",
  garden: "M12 21v-8 M12 13c0-4.5 3-7.5 8-7.5 0 5-3 8-8 7.5z M12 15.5c0-3.5-2.2-5.5-6.5-5.5 0 4 2.2 6 6.5 5.5z",
  kitchen: "M4 10h16v5.5a4.5 4.5 0 01-4.5 4.5h-7A4.5 4.5 0 014 15.5z M2 10h2 M20 10h2 M9 6.5c0-1.4 1.3-2.5 3-2.5s3 1.1 3 2.5",
  camping: "M3 20L12 4l9 16z M9.5 20l2.5-5.5 2.5 5.5",
  cleaning: "M15 3l-3.5 8 M6 11h10l2 10H4z M8.5 15v6 M12 15v6 M15.5 15v6",
  other: "M3 8l9-5 9 5v8.5L12 21l-9-4.5z M3 8l9 5 9-5 M12 13v8",
};

const TONES: Record<CategoryKey, string> = {
  power_tools: "bg-sun-100 text-sun-500",
  hand_tools: "bg-amber-100 text-amber-700",
  garden: "bg-leaf-100 text-leaf-600",
  kitchen: "bg-rose-100 text-rose-500",
  camping: "bg-teal-100 text-teal-600",
  cleaning: "bg-sky-100 text-sky-600",
  other: "bg-violet-100 text-violet-500",
};

export function CategoryIcon({ category, size = "md" }: { category: CategoryKey; size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-8 w-8 rounded-lg" : "h-11 w-11 rounded-xl";
  const icon = size === "sm" ? "h-4 w-4" : "h-6 w-6";
  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${box} ${TONES[category]}`}>
      <svg viewBox="0 0 24 24" className={icon} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={PATHS[category]} />
      </svg>
    </span>
  );
}

const AVATAR_TONES = ["bg-sun-100 text-sun-500", "bg-leaf-100 text-leaf-700", "bg-sky-100 text-sky-700", "bg-rose-100 text-rose-600", "bg-violet-100 text-violet-600"];

export function Avatar({ name }: { name: string }) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (
    <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${AVATAR_TONES[h % AVATAR_TONES.length]}`}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

export function LogoMark() {
  return (
    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-leaf-600 text-white shadow-sm">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 11.5L12 5l8 6.5 M6.5 10v9h11v-9" />
        <path d="M10 15.5a2 2 0 104 0 2 2 0 00-4 0" />
      </svg>
    </span>
  );
}

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight">
      <LogoMark />
      <span>
        Lend<span className="text-leaf-600">Loop</span>
      </span>
    </span>
  );
}
