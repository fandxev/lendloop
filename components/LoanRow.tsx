"use client";

import { ReactNode } from "react";
import { formatDay, timeAgo, todayUTC, tomorrowUTC } from "@/lib/labels";
import { Badge } from "./ui";
import { Avatar } from "./icons";

type Status = "pending" | "approved" | "declined" | "cancelled" | "returned";

export type LoanView = {
  _id: string;
  toolName: string;
  startDate: string;
  endDate: string;
  status: Status;
  note?: string | null;
  otherPartyName?: string;
  otherPartyContact?: string | null;
  decidedAt?: number | null;
  returnReportedAt?: number | null;
  lastActivity: { kind: string; status: string; at: number } | null;
};

function isOverdue(status: Status, endDate: string) {
  return status === "approved" && endDate < todayUTC();
}

// a request nobody answered before its dates passed. cant be approved anymore
export function isExpired(loan: { status: Status; endDate: string }) {
  return loan.status === "pending" && loan.endDate < todayUTC();
}

export function hasStarted(loan: { startDate: string }) {
  return loan.startDate <= todayUTC();
}

type Viewer = "owner" | "borrower" | "admin";

export function StatusBadge({
  status,
  startDate,
  endDate,
  viewer = "admin",
  returnReported = false,
}: {
  status: Status;
  startDate: string;
  endDate: string;
  viewer?: Viewer;
  returnReported?: boolean;
}) {
  if (status === "approved" && returnReported) {
    return <Badge tone="amber">{viewer === "owner" ? "Says it's back" : "Waiting for confirm"}</Badge>;
  }
  if (isOverdue(status, endDate)) return <Badge tone="red">Overdue</Badge>;
  if (isExpired({ status, endDate })) return <Badge>Expired</Badge>;
  if (status === "approved" && startDate > todayUTC()) return <Badge tone="blue">Approved</Badge>;
  // nudge both sides before it becomes overdue
  if (status === "approved" && endDate === todayUTC()) return <Badge tone="amber">Due back today</Badge>;
  if (status === "approved" && endDate === tomorrowUTC()) return <Badge tone="amber">Due back tomorrow</Badge>;
  const map: Record<Status, ReactNode> = {
    pending: <Badge tone="amber">{viewer === "owner" ? "New request" : viewer === "borrower" ? "Waiting for owner" : "Pending"}</Badge>,
    approved: <Badge tone="green">On loan</Badge>,
    declined: <Badge>Declined</Badge>,
    cancelled: <Badge>Cancelled</Badge>,
    returned: <Badge tone="blue">Returned</Badge>,
  };
  return <>{map[status]}</>;
}

// where the loan is in its life, so people dont have to guess what happens next
function Timeline({ status, startDate, endDate }: { status: Status; startDate: string; endDate: string }) {
  const expired = isExpired({ status, endDate });
  if (status === "declined" || status === "cancelled" || expired) {
    return (
      <ol className="flex items-center gap-2 text-[11px] text-stone-400">
        <li className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-stone-300" />
          Requested
        </li>
        <span className="h-px w-6 bg-stone-200" />
        <li className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-stone-400" />
          {expired ? "Expired" : status === "declined" ? "Declined" : "Cancelled"}
        </li>
      </ol>
    );
  }
  const steps = ["Requested", "Approved", "With borrower", "Returned"];
  const at =
    status === "pending" ? 0 : status === "returned" ? 3 : startDate > todayUTC() ? 1 : 2;
  const late = isOverdue(status, endDate);
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px]">
      {steps.map((s, i) => {
        const done = i <= at;
        const current = i === at;
        const dot = !done ? "bg-stone-200" : current && late ? "bg-red-500" : current ? "bg-leaf-500 ring-4 ring-leaf-100" : "bg-leaf-500";
        return (
          <li key={s} className="flex items-center gap-2">
            {i > 0 && <span className={`h-px w-4 sm:w-6 ${i <= at ? "bg-leaf-200" : "bg-stone-200"}`} />}
            <span className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full transition ${dot}`} />
              <span className={done ? (current ? "font-semibold text-stone-700" : "text-stone-500") : "text-stone-400"}>
                {current && late ? "Overdue" : s}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

// the "bonus" part, show what the automation did last for this loan
export function ActivityLine({ activity }: { activity: LoanView["lastActivity"] }) {
  if (!activity) return null;
  const what = activity.kind === "overdue_reminder" ? "Reminder" : "Notification";
  const verb = activity.status === "sent" ? "sent" : activity.status === "failed" ? "failed" : "queued";
  return (
    <p className={`flex items-center gap-1 text-xs ${activity.status === "failed" ? "text-red-600" : "text-stone-400"}`}>
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
        <path d="M6 8a6 6 0 1112 0c0 7 3 9 3 9H3s3-2 3-9 M10.3 21a1.9 1.9 0 003.4 0" />
      </svg>
      {what} {verb} {timeAgo(activity.at)}
    </p>
  );
}

export function LoanRow({
  loan,
  who,
  viewer,
  actions,
  actionsTour,
  hint,
  hintTone = "warn",
  error,
  fresh = false,
  index = 0,
}: {
  loan: LoanView;
  who: string;
  viewer: Viewer;
  actions?: ReactNode;
  actionsTour?: string;
  hint?: ReactNode;
  hintTone?: "info" | "warn";
  error?: string | null;
  fresh?: boolean;
  index?: number;
}) {
  return (
    <li
      className={`card anim-fade-up relative p-4 ${fresh ? "ring-2 ring-sun-400/60" : ""}`}
      style={{ animationDelay: `${Math.min(index, 8) * 0.04}s` }}
    >
      {fresh && (
        <span className="absolute -top-2 right-4 rounded-full bg-sun-500 px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">New update</span>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            {loan.toolName} <StatusBadge
              status={loan.status}
              startDate={loan.startDate}
              endDate={loan.endDate}
              viewer={viewer}
              returnReported={!!loan.returnReportedAt}
            />
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-stone-500">
            <span className="inline-flex items-center gap-1">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
                <path d="M4 6.5h16v13H4z M4 10.5h16 M8.5 4v4 M15.5 4v4" />
              </svg>
              {formatDay(loan.startDate)} – {formatDay(loan.endDate)}
            </span>
            {loan.otherPartyName && (
              <span className="inline-flex items-center gap-1.5">
                · <Avatar name={loan.otherPartyName} /> {who}
              </span>
            )}
          </p>
        </div>
        {actions && (
          <div className="flex gap-2" data-tour={actionsTour}>
            {actions}
          </div>
        )}
      </div>
      {hint && (
        <p
          className={`mt-3 rounded-xl px-3 py-2 text-sm ring-1 ${
            hintTone === "info" ? "bg-leaf-50 text-leaf-700 ring-leaf-100" : "bg-amber-50 text-amber-800 ring-amber-100"
          }`}
        >
          {hint}
        </p>
      )}
      {error && <p className="anim-pop mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-100">{error}</p>}
      {loan.note && (
        <p className="relative mt-3 rounded-xl rounded-tl-sm bg-sun-50 px-3 py-2 text-sm text-stone-700">&ldquo;{loan.note}&rdquo;</p>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
        <Timeline status={loan.status} startDate={loan.startDate} endDate={loan.endDate} />
        <ActivityLine activity={loan.lastActivity} />
      </div>
    </li>
  );
}
