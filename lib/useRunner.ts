"use client";

import { useRef, useState } from "react";
import { errorMessage } from "./labels";

// tiny helper so every button shows busy state and the server error message.
// errorFor(id) gives the message for that row, so it shows where the user clicked
// (a message at the top of the page is easy to miss when you scrolled down)
export function useRunner() {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ id: string; message: string } | null>(null);

  // same double click guard as the forms, one action at a time
  const running = useRef(false);

  async function run(id: string, fn: () => Promise<unknown>) {
    if (running.current) return;
    running.current = true;
    setBusyId(id);
    setFailed(null);
    try {
      await fn();
    } catch (err) {
      setFailed({ id, message: errorMessage(err) });
    } finally {
      setBusyId(null);
      running.current = false;
    }
  }
  const errorFor = (id: string) => (failed?.id === id ? failed.message : null);
  return { busyId, error: failed?.message ?? null, errorFor, run };
}
