"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Doc } from "@/convex/_generated/dataModel";
import { CATEGORY_LABEL, CONDITION_LABEL, errorMessage, timeAgo } from "@/lib/labels";
import { AvailabilityBadge, Button, Empty, ErrorNote, Loading, PageHeader } from "@/components/ui";
import { CategoryIcon } from "@/components/icons";
import { ToolForm } from "@/components/ToolForm";

export default function MyListingsPage() {
  const tools = useQuery(api.tools.mine);
  const remove = useMutation(api.tools.remove);
  const removed = useQuery(api.tools.removedByAdmin);
  const [editing, setEditing] = useState<Doc<"tools"> | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onDelete(t: Doc<"tools">) {
    if (!confirm(`Delete "${t.name}"? Pending requests and upcoming bookings for it get cancelled, and the borrowers are told`)) return;
    setError(null);
    try {
      await remove({ toolId: t._id });
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="My listings"
        subtitle="Tools you lend to the neighbourhood"
        action={
          <Button onClick={() => setEditing("new")} data-tour="add-tool">
            + List a tool
          </Button>
        }
      />
      <ErrorNote>{error}</ErrorNote>
      {removed?.map((r) => (
        <p key={r._id} className="anim-fade rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-100">
          An admin removed your listing <b>{r.toolName}</b> {timeAgo(r.removedAt)}. Open requests for it were cancelled and the
          borrowers were told
        </p>
      ))}

      {tools === undefined ? (
        <Loading />
      ) : tools.length === 0 ? (
        <Empty art="box" title="Nothing listed yet" action={<Button onClick={() => setEditing("new")}>List your first tool</Button>}>
          A ladder, a tent, a big pot for parties. Small things help a lot
        </Empty>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2" data-tour="listing-list">
          {tools.map((t, i) => (
            <li key={t._id} className="card card-hover anim-fade-up flex flex-col p-4" style={{ animationDelay: `${Math.min(i, 8) * 0.04}s` }}>
              <div className="flex items-start gap-3">
                <CategoryIcon category={t.category} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold leading-snug">{t.name}</p>
                    <AvailabilityBadge booking={t.booking} />
                  </div>
                  <p className="text-sm text-stone-500">
                    {CATEGORY_LABEL[t.category]} · {CONDITION_LABEL[t.condition]}
                  </p>
                </div>
              </div>
              {t.description && <p className="mt-3 text-sm text-stone-600">{t.description}</p>}
              <div className="flex-1" />
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
                {t.pendingCount > 0 ? (
                  <Link href="/dashboard/incoming" className="inline-flex items-center gap-1.5 text-sm font-semibold text-sun-500 hover:underline">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-sun-500" />
                    {t.pendingCount} new request{t.pendingCount > 1 ? "s" : ""}
                  </Link>
                ) : (
                  <span className="text-sm text-stone-400">No new requests</span>
                )}
                <div className="flex gap-2">
                  <Button variant="ghost" onClick={() => setEditing(t)}>
                    Edit
                  </Button>
                  <Button variant="danger" onClick={() => onDelete(t)}>
                    Delete
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && <ToolForm existing={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
