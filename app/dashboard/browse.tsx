"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { CATEGORY_LABEL, CONDITION_LABEL, CategoryKey } from "@/lib/labels";
import { AvailabilityBadge, Badge, Button, CategoryFilter, Empty, Loading, PageHeader } from "@/components/ui";
import { Avatar, CategoryIcon } from "@/components/icons";
import { BorrowDialog } from "@/components/BorrowDialog";

export default function BrowsePage() {
  const [category, setCategory] = useState<CategoryKey | undefined>();
  const [borrowing, setBorrowing] = useState<{ id: Id<"tools">; name: string; booked: { startDate: string; endDate: string }[] } | null>(null);
  const tools = useQuery(api.tools.list, { category });
  // the guide points at the first button you can actually press
  const firstAskable = tools?.find((t) => !t.isMine && !t.iRequested)?._id;

  return (
    <div className="space-y-5">
      <PageHeader title="Around the neighbourhood" subtitle="Things your neighbours are happy to lend. Ask for the days you need" />
      <div data-tour="category-filter">
        <CategoryFilter value={category} onChange={setCategory} />
      </div>
      {tools === undefined ? (
        <Loading />
      ) : tools.length === 0 ? (
        <Empty art="box" title={category ? "Nothing in this category yet" : "No tools listed yet"}>
          Maybe you have one? List it from My listings and your neighbours will see it here
        </Empty>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2" data-tour="tool-list">
          {tools.map((t, i) => (
            <li
              key={t._id}
              className="card card-hover anim-fade-up flex flex-col p-4"
              style={{ animationDelay: `${Math.min(i, 8) * 0.04}s` }}
            >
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
                <span className="flex min-w-0 items-center gap-2 text-sm text-stone-600">
                  <Avatar name={t.owner.name} />
                  <span className="truncate">{t.isMine ? "Your listing" : t.owner.name}</span>
                  {t.owner.trustedLender && <Badge tone="blue">★ Trusted</Badge>}
                </span>
                {!t.isMine &&
                  (t.iRequested ? (
                    <Button variant="ghost" disabled title="Waiting for the owner, see My requests">
                      Requested ✓
                    </Button>
                  ) : (
                    <Button
                      data-tour={t._id === firstAskable ? "borrow-button" : undefined}
                      onClick={() => setBorrowing({ id: t._id, name: t.name, booked: t.booked })}
                    >
                      Ask to borrow
                    </Button>
                  ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      {borrowing && <BorrowDialog tool={borrowing} onClose={() => setBorrowing(null)} />}
    </div>
  );
}
