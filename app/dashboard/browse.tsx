"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { CATEGORY_LABEL, CONDITION_LABEL, CategoryKey } from "@/lib/labels";
import { AvailabilityBadge, Badge, Button, CategoryFilter, Empty, Loading } from "@/components/ui";
import { BorrowDialog } from "@/components/BorrowDialog";

export default function BrowsePage() {
  const [category, setCategory] = useState<CategoryKey | undefined>();
  const [borrowing, setBorrowing] = useState<{ id: Id<"tools">; name: string } | null>(null);
  const tools = useQuery(api.tools.list, { category });

  return (
    <div className="space-y-5">
      <CategoryFilter value={category} onChange={setCategory} />
      {tools === undefined ? (
        <Loading />
      ) : tools.length === 0 ? (
        <Empty>No tools in this category yet</Empty>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {tools.map((t) => (
            <li key={t._id} className="flex flex-col rounded-xl border border-stone-200 bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{t.name}</p>
                  <p className="text-sm text-stone-500">
                    {CATEGORY_LABEL[t.category]} · {CONDITION_LABEL[t.condition]}
                  </p>
                </div>
                <AvailabilityBadge booking={t.booking} />
              </div>
              {t.description && <p className="mt-2 text-sm text-stone-600">{t.description}</p>}
              <div className="mt-auto flex items-center justify-between pt-4">
                <span className="text-xs text-stone-500">
                  {t.isMine ? "Your listing" : `Lent by ${t.owner.name}`}
                  {t.owner.trustedLender && (
                    <span className="ml-1.5">
                      <Badge tone="blue">Trusted Lender</Badge>
                    </span>
                  )}
                </span>
                {!t.isMine &&
                  (t.iRequested ? (
                    <Button variant="ghost" disabled title="Waiting for the owner, see My requests">
                      Requested
                    </Button>
                  ) : (
                    <Button variant="ghost" onClick={() => setBorrowing({ id: t._id, name: t.name })}>
                      Request to borrow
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
