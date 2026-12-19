"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { CATEGORY_LABEL, formatDay, timeAgo } from "@/lib/labels";
import { Badge, Button, Empty, Loading } from "@/components/ui";
import { ActivityLine, StatusBadge } from "@/components/LoanRow";
import { useRunner } from "@/lib/useRunner";

const TABS = ["Loans", "Listings", "Lenders", "Automation"] as const;

export default function AdminPage() {
  const me = useQuery(api.users.me);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Loans");

  if (me === undefined) return <Loading />;
  // just UX, the queries below throw FORBIDDEN for non admins anyway
  if (me?.role !== "admin") return <Empty>This page is for admins</Empty>;

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {TABS.map((t) => (
          <Button key={t} variant={tab === t ? "primary" : "ghost"} onClick={() => setTab(t)}>
            {t}
          </Button>
        ))}
      </div>
      {tab === "Loans" && <AllLoans />}
      {tab === "Listings" && <AllListings />}
      {tab === "Lenders" && <Lenders />}
      {tab === "Automation" && <AutomationFailures />}
    </div>
  );
}

function AllLoans() {
  const loans = useQuery(api.loans.all, {});
  if (loans === undefined) return <Loading />;
  if (loans.length === 0) return <Empty>No loans yet</Empty>;
  return (
    <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-stone-200 text-stone-500">
          <tr>
            <th className="p-3 font-medium">Tool</th>
            <th className="p-3 font-medium">Lender → Borrower</th>
            <th className="p-3 font-medium">Dates</th>
            <th className="p-3 font-medium">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          {loans.map((l) => (
            <tr key={l._id}>
              <td className="p-3">{l.toolName}</td>
              <td className="p-3">
                {l.ownerName} → {l.borrowerName}
              </td>
              <td className="p-3 whitespace-nowrap">
                {formatDay(l.startDate)} – {formatDay(l.endDate)}
              </td>
              <td className="p-3">
                <StatusBadge status={l.status} startDate={l.startDate} endDate={l.endDate} />
                <ActivityLine activity={l.lastActivity} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AllListings() {
  const tools = useQuery(api.tools.list, {});
  const remove = useMutation(api.tools.remove);
  const { busyId, error, run } = useRunner();
  if (tools === undefined) return <Loading />;
  if (tools.length === 0) return <Empty>No listings</Empty>;
  return (
    <>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
        {tools.map((t) => (
          <li key={t._id} className="flex items-center justify-between gap-3 p-4">
            <div>
              <p className="font-medium">{t.name}</p>
              <p className="text-sm text-stone-500">
                {CATEGORY_LABEL[t.category]} · by {t.owner.name}
              </p>
            </div>
            <Button
              variant="danger"
              disabled={busyId === t._id}
              onClick={() => {
                if (confirm(`Remove "${t.name}"? Open requests for it get cancelled`)) {
                  run(t._id, () => remove({ toolId: t._id }));
                }
              }}
            >
              Remove
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Lenders() {
  const lenders = useQuery(api.users.listLenders);
  const setTrusted = useMutation(api.users.setTrustedLender);
  const { busyId, run } = useRunner();
  if (lenders === undefined) return <Loading />;
  if (lenders.length === 0) return <Empty>Nobody has listed a tool yet</Empty>;
  return (
    <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
      {lenders.map((u) => (
        <li key={u._id} className="flex items-center justify-between gap-3 p-4">
          <div>
            <p className="font-medium">
              {u.name} {u.trustedLender && <Badge tone="blue">Trusted Lender</Badge>}{" "}
              {u.role === "admin" && <Badge>admin</Badge>}
            </p>
            {u.email && <p className="text-sm text-stone-500">{u.email}</p>}
          </div>
          <Button
            variant={u.trustedLender ? "ghost" : "primary"}
            disabled={busyId === u._id}
            onClick={() => run(u._id, () => setTrusted({ userId: u._id, trusted: !u.trustedLender }))}
          >
            {u.trustedLender ? "Remove badge" : "Mark trusted"}
          </Button>
        </li>
      ))}
    </ul>
  );
}

function AutomationFailures() {
  const failures = useQuery(api.automation.recentFailures);
  if (failures === undefined) return <Loading />;
  if (failures.length === 0) return <Empty>No failed automations. All good</Empty>;
  return (
    <ul className="divide-y divide-stone-200 rounded-xl border border-red-200 bg-white">
      {failures.map((f) => (
        <li key={f._id} className="p-4 text-sm">
          <p className="font-medium text-red-700">
            {f.kind.replace(/_/g, " ")} <span className="font-normal text-stone-400">· {timeAgo(f.at)} · {f.attempts} tries</span>
          </p>
          {f.detail && <p className="mt-1 text-stone-600">{f.detail}</p>}
          <p className="mt-1 font-mono text-xs text-stone-400">{f.key}</p>
        </li>
      ))}
    </ul>
  );
}
