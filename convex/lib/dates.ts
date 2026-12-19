import { badInput } from "./auth";

const DAY = 24 * 60 * 60 * 1000;
export const MAX_LOAN_DAYS = 30;

export function todayUTC(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10);
}

export function parseDay(s: string, field: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) badInput(`${field} must be YYYY-MM-DD`);
  const t = Date.parse(s + "T00:00:00Z");
  // Date.parse("2026-02-31") gives a date in march, so compare it back
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== s) badInput(`${field} is not a real date`);
  return t;
}

export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / DAY);
}

// inclusive ranges, so 1-3 and 3-5 overlap (same day handover is not allowed, keep it simple)
export function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return aStart <= bEnd && bStart <= aEnd;
}
