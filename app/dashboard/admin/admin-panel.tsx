"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { CATEGORY_LABEL, formatDay, timeAgo } from "@/lib/labels";
import { Badge, Button, Empty, ErrorNote, Loading, PageHeader } from "@/components/ui";
import { Avatar, CategoryIcon } from "@/components/icons";
import { ActivityLine, StatusBadge } from "@/components/LoanRow";
import { useRunner } from "@/lib/useRunner";

const TABS = ["Loans", "Listings", "Lenders", "Automation"] as const;

export default function AdminPage() {
  const me = useQuery(api.users.me);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Loans");
  const failures = useQuery(api.activity.badges)?.failures ?? 0;

  if (me === undefined) return <Loading />;
  // just UX, the queries below throw FORBIDDEN for non admins anyway
  if (me?.role !== "admin") return <Empty art="wait" title="Admins only">This page is for the people who look after LendLoop</Empty>;

  return (
    <div className="space-y-4">
      <PageHeader title="Admin" subtitle="Keep an eye on loans, listings, lenders and the automations" />
      <div className="no-scrollbar inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-stone-200/50 p-1">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`inline-flex items-center whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
              tab === t ? "bg-white text-ink shadow-sm" : "text-stone-500 hover:text-ink"
            }`}
          >
            {t}
            {t === "Automation" && failures > 0 && (
              <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-bold text-white">
                {failures}
              </span>
            )}
          </button>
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
  if (loans.length === 0) return <Empty art="wait" title="No loans yet" />;
  return (
    <div className="card anim-fade-up overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-stone-100 bg-stone-50/60 text-stone-500">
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
  if (tools.length === 0) return <Empty art="box" title="No listings" />;
  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      <ul className="card anim-fade-up divide-y divide-stone-100">
        {tools.map((t) => (
          <li key={t._id} className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <CategoryIcon category={t.category} size="sm" />
              <div>
                <p className="font-medium">{t.name}</p>
                <p className="text-sm text-stone-500">
                  {CATEGORY_LABEL[t.category]} · by {t.owner.name}
                </p>
              </div>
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
  if (lenders.length === 0) return <Empty art="box" title="Nobody has listed a tool yet" />;
  return (
    <ul className="card anim-fade-up divide-y divide-stone-100">
      {lenders.map((u) => (
        <li key={u._id} className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <Avatar name={u.name} />
            <div>
              <p className="font-medium">
                {u.name} {u.trustedLender && <Badge tone="blue">Trusted Lender</Badge>}{" "}
                {u.role === "admin" && <Badge>admin</Badge>}
              </p>
              {u.email && <p className="text-sm text-stone-500">{u.email}</p>}
            </div>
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
  const markSeen = useMutation(api.activity.markSeen);
  // looking at this list counts as seen, clears the red number. again when new ones come in
  const unseen = useQuery(api.activity.badges)?.failures ?? 0;
  useEffect(() => {
    markSeen({ what: "failures" });
  }, [unseen, markSeen]);
  if (failures === undefined) return <Loading />;
  if (failures.length === 0) return <Empty art="wave" title="All good">No failed automations</Empty>;
  return (
    <ul className="card anim-fade-up divide-y divide-stone-100 !border-red-200">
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
