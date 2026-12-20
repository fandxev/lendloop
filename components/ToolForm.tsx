"use client";

import { FormEvent, useRef, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import {
  CATEGORY_KEYS,
  CATEGORY_LABEL,
  CONDITION_KEYS,
  CONDITION_LABEL,
  CategoryKey,
  ConditionKey,
  errorMessage,
} from "@/lib/labels";
import { Button, ErrorNote } from "./ui";
import { Modal } from "./Modal";

type Values = { name: string; category: CategoryKey; condition: ConditionKey; description: string };

export function ToolForm({
  existing,
  onClose,
}: {
  existing?: Values & { _id: Id<"tools"> };
  onClose: () => void;
}) {
  const create = useMutation(api.tools.create);
  const update = useMutation(api.tools.update);
  const [v, setV] = useState<Values>(
    existing ?? { name: "", category: "power_tools", condition: "good", description: "" },
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // state updates are async, a fast double click can get in before the button is disabled.
  // a ref flips right away (saw two listings on the VPS where the round trip is slower)
  const sending = useRef(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!v.name.trim()) {
      setError("Please give the tool a name");
      return;
    }
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      const values = { name: v.name, category: v.category, condition: v.condition, description: v.description };
      if (existing) await update({ toolId: existing._id, ...values });
      else await create(values);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
      sending.current = false;
    }
  }

  return (
    <Modal title={existing ? "Edit listing" : "List a tool"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm">
          Name
          <input
            required
            maxLength={60}
            value={v.name}
            onChange={(e) => setV({ ...v, name: e.target.value })}
            className="input"
            placeholder="Cordless drill"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">
            Category
            <select value={v.category} onChange={(e) => setV({ ...v, category: e.target.value as CategoryKey })} className="input">
              {CATEGORY_KEYS.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABEL[c]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Condition
            <select value={v.condition} onChange={(e) => setV({ ...v, condition: e.target.value as ConditionKey })} className="input">
              {CONDITION_KEYS.map((c) => (
                <option key={c} value={c}>
                  {CONDITION_LABEL[c]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-sm">
          Short description
          <textarea
            maxLength={500}
            rows={3}
            value={v.description}
            onChange={(e) => setV({ ...v, description: e.target.value })}
            className="input"
            placeholder="Comes with 2 batteries and a basic bit set"
          />
        </label>
        <ErrorNote>{error}</ErrorNote>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : existing ? "Save" : "List it"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
