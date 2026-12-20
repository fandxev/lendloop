"use client";

import { FormEvent, useRef, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { errorMessage, formatRange, rangesOverlap, todayUTC } from "@/lib/labels";
import { Button, ErrorNote } from "./ui";
import { Modal } from "./Modal";
import { EmptyArt } from "./illustrations";

type Range = { startDate: string; endDate: string };

export function BorrowDialog({
  tool,
  onClose,
}: {
  tool: { id: Id<"tools">; name: string; booked?: Range[] };
  onClose: () => void;
}) {
  const request = useMutation(api.loans.request);
  const today = todayUTC();
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // state updates are async, a fast double click can get in before the button is disabled.
  // a ref flips right away (saw two listings on the VPS where the round trip is slower)
  const sending = useRef(false);
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    // quick check with what we already know, the server checks again anyway
    const clash = tool.booked?.find((b) => rangesOverlap(b, { startDate: start, endDate: end }));
    if (clash) {
      setError(`Those days clash with a booking (${formatRange(clash)}). Try other dates`);
      return;
    }
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    try {
      await request({ toolId: tool.id, startDate: start, endDate: end, note: note || undefined });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
      sending.current = false;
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
          {tool.booked && tool.booked.length > 0 && (
            <div className="rounded-xl bg-sky-50 px-3 py-2 text-sm text-sky-900 ring-1 ring-sky-100">
              <p className="font-semibold">Already booked</p>
              <p className="mt-0.5 flex flex-wrap gap-1.5">
                {tool.booked.map((b) => (
                  <span key={b.startDate} className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold ring-1 ring-sky-100">
                    {formatRange(b)}
                  </span>
                ))}
              </p>
              <p className="mt-1 text-xs text-sky-800">Pick days outside these and you&apos;re good</p>
            </div>
          )}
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
