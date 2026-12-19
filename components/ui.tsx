import { ButtonHTMLAttributes, ReactNode } from "react";
import { CATEGORY_KEYS, CATEGORY_LABEL, CategoryKey, formatDay, todayUTC } from "@/lib/labels";

type Variant = "primary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-emerald-700 text-white hover:bg-emerald-800 disabled:bg-emerald-700/50",
  ghost: "border border-stone-300 bg-white hover:bg-stone-100 disabled:opacity-50",
  danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50 disabled:opacity-50",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export function Badge({ children, tone = "stone" }: { children: ReactNode; tone?: "stone" | "green" | "amber" | "red" | "blue" }) {
  const tones = {
    stone: "bg-stone-100 text-stone-700",
    green: "bg-emerald-50 text-emerald-800",
    amber: "bg-amber-50 text-amber-800",
    red: "bg-red-50 text-red-700",
    blue: "bg-sky-50 text-sky-800",
  };
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function CategoryFilter({
  value,
  onChange,
}: {
  value: CategoryKey | undefined;
  onChange: (c: CategoryKey | undefined) => void;
}) {
  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-sm transition-colors ${
      active ? "border-emerald-700 bg-emerald-700 text-white" : "border-stone-300 bg-white hover:bg-stone-100"
    }`;
  return (
    <div className="flex flex-wrap gap-2">
      <button className={chip(!value)} onClick={() => onChange(undefined)}>
        All
      </button>
      {CATEGORY_KEYS.map((c) => (
        <button key={c} className={chip(value === c)} onClick={() => onChange(c)}>
          {CATEGORY_LABEL[c]}
        </button>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-stone-300 p-8 text-center text-sm text-stone-500">{children}</p>;
}

export function Loading() {
  return <p className="py-8 text-center text-sm text-stone-400">Loading…</p>;
}

export function AvailabilityBadge({ booking }: { booking: { startDate: string; endDate: string } | null }) {
  if (!booking) return <Badge tone="green">Available</Badge>;
  if (booking.startDate > todayUTC()) return <Badge tone="blue">Booked from {formatDay(booking.startDate)}</Badge>;
  return <Badge tone="amber">On loan until {formatDay(booking.endDate)}</Badge>;
}
