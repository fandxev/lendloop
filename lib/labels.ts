// keep in sync with convex/lib/validators.ts
export const CATEGORY_LABEL: Record<string, string> = {
  power_tools: "Power tools",
  hand_tools: "Hand tools",
  garden: "Garden",
  kitchen: "Kitchen",
  camping: "Camping",
  cleaning: "Cleaning",
  other: "Other",
};

export const CONDITION_LABEL: Record<string, string> = {
  like_new: "Like new",
  good: "Good",
  fair: "Fair",
  worn: "Worn but works",
};

export const CATEGORY_KEYS = Object.keys(CATEGORY_LABEL) as Array<
  "power_tools" | "hand_tools" | "garden" | "kitchen" | "camping" | "cleaning" | "other"
>;
export const CONDITION_KEYS = Object.keys(CONDITION_LABEL) as Array<"like_new" | "good" | "fair" | "worn">;

export type CategoryKey = (typeof CATEGORY_KEYS)[number];
export type ConditionKey = (typeof CONDITION_KEYS)[number];

export function formatDay(day: string) {
  return new Date(day + "T00:00:00Z").toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function timeAgo(ms: number) {
  const s = Math.round((Date.now() - ms) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

export function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

export function tomorrowUTC() {
  return new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
}

// convex throws ConvexError with {code, message}, show the message, not the stack
export function errorMessage(err: unknown) {
  const data = (err as { data?: { message?: string } })?.data;
  if (data?.message) return data.message;
  return "Something went wrong, please try again";
}

// same rule as convex/lib/dates.ts, both ends inclusive
export function rangesOverlap(a: { startDate: string; endDate: string }, b: { startDate: string; endDate: string }) {
  return a.startDate <= b.endDate && b.startDate <= a.endDate;
}

export function formatRange(r: { startDate: string; endDate: string }) {
  return r.startDate === r.endDate ? formatDay(r.startDate) : `${formatDay(r.startDate)} – ${formatDay(r.endDate)}`;
}

export function askSure(message: string) {
  return typeof window === "undefined" || window.confirm(message);
}
