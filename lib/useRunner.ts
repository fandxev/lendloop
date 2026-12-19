"use client";

import { useState } from "react";
import { errorMessage } from "./labels";

// tiny helper so every button shows busy state and the server error message
export function useRunner() {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(id: string, fn: () => Promise<unknown>) {
    setBusyId(id);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }
  return { busyId, error, run };
}
