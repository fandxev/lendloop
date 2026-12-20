"use client";

import { FormEvent, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { errorMessage, todayUTC } from "@/lib/labels";
import { Button, ErrorNote } from "./ui";
import { Modal } from "./Modal";
import { EmptyArt } from "./illustrations";

export function BorrowDialog({ tool, onClose }: { tool: { id: Id<"tools">; name: string }; onClose: () => void }) {
  const request = useMutation(api.loans.request);
  const today = todayUTC();
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await request({ toolId: tool.id, startDate: start, endDate: end, note: note || undefined });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={`Borrow ${tool.name}`} onClose={onClose}>
      {done ? (
        <div className="anim-fade-up space-y-3 text-center">
          <EmptyArt kind="wave" />
          <p className="font-display text-lg font-bold">Request sent!</p>
          <p className="text-sm text-stone-600">The owner gets a notification. You can follow it in My requests</p>
          <Button onClick={onClose}>Ok, got it</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm">
              From
              <input
                type="date"
                required
                min={today}
                value={start}
                onChange={(e) => {
                  const v = e.target.value;
                  setStart(v);
                  // moving "from" past "until" happens a lot, just push "until" along
                  if (v && end < v) setEnd(v);
                }}
                className="input"
              />
            </label>
            <label className="text-sm">
              Until
              <input type="date" required min={start} value={end} onChange={(e) => setEnd(e.target.value)} className="input" />
            </label>
          </div>
          <label className="block text-sm">
            Note for the owner <span className="text-stone-400">(optional)</span>
            <textarea
              value={note}
              maxLength={300}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              className="input"
              placeholder="e.g. need it to hang some shelves, can pick up after 5pm"
            />
          </label>
          <ErrorNote>{error}</ErrorNote>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Sending…" : "Send request"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
