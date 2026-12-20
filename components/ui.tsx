import { ButtonHTMLAttributes, ReactNode } from "react";
import { CATEGORY_KEYS, CATEGORY_LABEL, CategoryKey, formatDay, todayUTC } from "@/lib/labels";
import { CategoryIcon } from "./icons";
import { EmptyArt } from "./illustrations";

type Variant = "primary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-leaf-600 text-white shadow-sm hover:bg-leaf-700 disabled:bg-leaf-600/50",
  ghost: "border border-stone-300 bg-white hover:border-leaf-600 hover:text-leaf-700 disabled:opacity-50 disabled:hover:border-stone-300 disabled:hover:text-inherit",
  danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50 disabled:opacity-50",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition active:scale-[0.98] disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    />
  );
}

export function Badge({ children, tone = "stone" }: { children: ReactNode; tone?: "stone" | "green" | "amber" | "red" | "blue" }) {
  const tones = {
    stone: "bg-stone-100 text-stone-700",
    green: "bg-leaf-50 text-leaf-700 ring-1 ring-leaf-200",
    amber: "bg-sun-50 text-amber-800 ring-1 ring-sun-100",
    red: "bg-red-50 text-red-700 ring-1 ring-red-100",
    blue: "bg-sky-50 text-sky-800 ring-1 ring-sky-100",
  };
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function CategoryFilter({
  value,
  onChange,
}: {
  value: CategoryKey | undefined;
  onChange: (c: CategoryKey | undefined) => void;
}) {
  const chip = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-3 text-sm font-medium transition ${
      active ? "border-leaf-600 bg-leaf-600 text-white shadow-sm" : "border-stone-200 bg-white text-stone-700 hover:border-leaf-600"
    }`;
  return (
    <div className="flex flex-wrap gap-2">
      <button className={`${chip(!value)} pl-3`} onClick={() => onChange(undefined)}>
        All
      </button>
      {CATEGORY_KEYS.map((c) => (
        <button key={c} className={chip(value === c)} onClick={() => onChange(c)}>
          <CategoryIcon category={c} size="sm" />
          {CATEGORY_LABEL[c]}
        </button>
      ))}
    </div>
  );
}

export function Empty({
  children,
  title,
  art = "box",
  action,
}: {
  children?: ReactNode;
  title?: string;
  art?: "box" | "wave" | "wait";
  action?: ReactNode;
}) {
  return (
    <div className="anim-fade-up rounded-2xl border border-dashed border-stone-300 bg-white/60 px-6 py-8 text-center">
      <EmptyArt kind={art} />
      {title && <p className="mt-3 font-display text-lg font-bold">{title}</p>}
      {children && <p className="mx-auto mt-1 max-w-sm text-sm text-stone-500">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex justify-center gap-1.5 py-10" aria-label="Loading">
      {[0, 1, 2].map((i) => (
        <span key={i} className="anim-bob h-2 w-2 rounded-full bg-leaf-500" style={{ animationDelay: `${i * 0.15}s`, animationDuration: "0.9s" }} />
      ))}
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="anim-fade-up flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-stone-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function AvailabilityBadge({ booking }: { booking: { startDate: string; endDate: string } | null }) {
  if (!booking) return <Badge tone="green">Available</Badge>;
  if (booking.startDate > todayUTC()) return <Badge tone="blue">Booked from {formatDay(booking.startDate)}</Badge>;
  return <Badge tone="amber">On loan until {formatDay(booking.endDate)}</Badge>;
}

export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <p className="anim-pop rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-100">{children}</p>;
}

export function SectionTitle({ children, count }: { children: ReactNode; count?: number }) {
  return (
    <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-stone-500">
      {children}
      {count !== undefined && <span className="rounded-full bg-stone-200/70 px-2 text-xs text-stone-600">{count}</span>}
    </h2>
  );
}
