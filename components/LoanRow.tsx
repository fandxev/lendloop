"use client";

import { ReactNode } from "react";
import { formatDay, timeAgo, todayUTC } from "@/lib/labels";
import { Badge } from "./ui";

type Status = "pending" | "approved" | "declined" | "cancelled" | "returned";

export type LoanView = {
  _id: string;
  toolName: string;
  startDate: string;
  endDate: string;
  status: Status;
  note?: string | null;
  lastActivity: { kind: string; status: string; at: number } | null;
};

export function StatusBadge({ status, startDate, endDate }: { status: Status; startDate: string; endDate: string }) {
  if (status === "approved" && endDate < todayUTC()) return <Badge tone="red">Overdue</Badge>;
  if (status === "approved" && startDate > todayUTC()) return <Badge tone="blue">Approved</Badge>;
  const map: Record<Status, ReactNode> = {
    pending: <Badge tone="amber">Pending</Badge>,
    approved: <Badge tone="green">On loan</Badge>,
    declined: <Badge>Declined</Badge>,
    cancelled: <Badge>Cancelled</Badge>,
    returned: <Badge tone="blue">Returned</Badge>,
  };
  return <>{map[status]}</>;
}

// the "bonus" part, show what the automation did last for this loan
export function ActivityLine({ activity }: { activity: LoanView["lastActivity"] }) {
  if (!activity) return null;
  const what = activity.kind === "overdue_reminder" ? "Reminder" : "Notification";
  const verb =
    activity.status === "sent" ? "sent" : activity.status === "failed" ? "failed" : "queued";
  return (
    <p className={`text-xs ${activity.status === "failed" ? "text-red-600" : "text-stone-400"}`}>
      {what} {verb} {timeAgo(activity.at)}
    </p>
  );
}

export function LoanRow({ loan, who, actions }: { loan: LoanView; who: string; actions?: ReactNode }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 p-4">
      <div className="space-y-0.5">
        <p className="font-medium">
          {loan.toolName} <StatusBadge status={loan.status} startDate={loan.startDate} endDate={loan.endDate} />
        </p>
        <p className="text-sm text-stone-500">
          {formatDay(loan.startDate)} – {formatDay(loan.endDate)} · {who}
        </p>
        {loan.note && <p className="text-sm text-stone-600">&ldquo;{loan.note}&rdquo;</p>}
        <ActivityLine activity={loan.lastActivity} />
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </li>
  );
}
