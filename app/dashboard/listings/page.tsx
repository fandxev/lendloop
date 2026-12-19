"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Doc } from "@/convex/_generated/dataModel";
import { CATEGORY_LABEL, CONDITION_LABEL, errorMessage } from "@/lib/labels";
import { Badge, Button, Empty, Loading } from "@/components/ui";
import { ToolForm } from "@/components/ToolForm";

export default function MyListingsPage() {
  const tools = useQuery(api.tools.mine);
  const remove = useMutation(api.tools.remove);
  const [editing, setEditing] = useState<Doc<"tools"> | "new" | null>(null);

  async function onDelete(t: Doc<"tools">) {
    if (!confirm(`Delete "${t.name}"? Pending requests for it will be cancelled`)) return;
    try {
      await remove({ toolId: t._id });
    } catch (err) {
      alert(errorMessage(err));
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-stone-500">Tools you lend to the neighbourhood</p>
        <Button onClick={() => setEditing("new")}>+ List a tool</Button>
      </div>

      {tools === undefined ? (
        <Loading />
      ) : tools.length === 0 ? (
        <Empty>You haven&apos;t listed anything yet</Empty>
      ) : (
        <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
          {tools.map((t) => (
            <li key={t._id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-medium">
                  {t.name}{" "}
                  {t.available ? <Badge tone="green">Available</Badge> : <Badge tone="amber">On loan</Badge>}
                </p>
                <p className="text-sm text-stone-500">
                  {CATEGORY_LABEL[t.category]} · {CONDITION_LABEL[t.condition]}
                  {t.pendingCount > 0 && (
                    <Link href="/dashboard/incoming" className="ml-2 text-emerald-700 underline">
                      {t.pendingCount} pending request{t.pendingCount > 1 ? "s" : ""}
                    </Link>
                  )}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => setEditing(t)}>
                  Edit
                </Button>
                <Button variant="danger" onClick={() => onDelete(t)}>
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <ToolForm existing={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
