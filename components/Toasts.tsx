"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { playChime } from "@/lib/notifySound";

type FeedItem = NonNullable<ReturnType<typeof useQuery<typeof api.activity.feed>>>[number];
type Toast = FeedItem & { text: string; href: string; tone: "good" | "info" | "bad" };

function describe(i: FeedItem): Omit<Toast, keyof FeedItem> {
  switch (i.type) {
    case "requested":
      return { text: `${i.who} wants to borrow your ${i.toolName}`, href: "/dashboard/incoming", tone: "info" };
    case "return_reported":
      return { text: `${i.who} says the ${i.toolName} is back. Please confirm`, href: "/dashboard/incoming", tone: "info" };
    case "removed_by_admin":
      return { text: `An admin removed your listing ${i.toolName}`, href: "/dashboard/listings", tone: "bad" };
    case "cancelled_by_borrower":
      return { text: `${i.who} cancelled the request for ${i.toolName}`, href: "/dashboard/incoming", tone: "info" };
    case "approved":
      return { text: `${i.who} approved your request for ${i.toolName} 🎉`, href: "/dashboard/requests", tone: "good" };
    case "declined":
      return { text: `${i.who} declined your request for ${i.toolName}`, href: "/dashboard/requests", tone: "bad" };
    case "cancelled_by_owner":
      return { text: `${i.who} cancelled your booking of ${i.toolName}`, href: "/dashboard/requests", tone: "bad" };
    case "listing_removed":
      return { text: `${i.toolName} was removed, so your request got cancelled`, href: "/dashboard/requests", tone: "bad" };
  }
}

const DOT = { good: "bg-leaf-500", info: "bg-sky-500", bad: "bg-stone-400" };

// small cards top right when something happens while the page is open.
// first load only remembers what's there, so old stuff doesnt pop up on every refresh
export function Toasts() {
  const feed = useQuery(api.activity.feed);
  const known = useRef<Set<string> | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    if (!feed) return;
    if (known.current === null) {
      known.current = new Set(feed.map((i) => i.key));
      return;
    }
    const fresh = feed.filter((i) => !known.current!.has(i.key));
    if (fresh.length === 0) return;
    fresh.forEach((i) => known.current!.add(i.key));
    // also for events that dont move a number (eg an approved booking that gets cancelled)
    playChime();
    const add = fresh.map((i) => ({ ...i, ...describe(i) }));
    const t = setTimeout(() => setToasts((cur) => [...add, ...cur].slice(0, 4)), 0);
    return () => clearTimeout(t);
  }, [feed]);

  // each toast goes away by itself after a few seconds
  useEffect(() => {
    if (toasts.length === 0) return;
    const t = setTimeout(() => setToasts((cur) => cur.slice(0, -1)), 6000);
    return () => clearTimeout(t);
  }, [toasts]);

  if (toasts.length === 0) return null;
  return (
    // bottom right above the quick guide button on smaller screens (top would cover the tabs), top right on wide ones
    <div
      className="pointer-events-none fixed bottom-20 right-4 z-[58] flex w-[min(22rem,calc(100vw-2rem))] flex-col-reverse gap-2 lg:bottom-auto lg:top-4 lg:flex-col"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div key={t.key} className="anim-pop pointer-events-auto flex items-start gap-3 rounded-2xl bg-white p-3 pr-2 shadow-xl ring-1 ring-stone-200">
          <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${DOT[t.tone]}`} />
          <Link href={t.href} className="flex-1 text-sm font-medium text-ink hover:underline" onClick={() => setToasts((c) => c.filter((x) => x.key !== t.key))}>
            {t.text}
          </Link>
          <button
            onClick={() => setToasts((c) => c.filter((x) => x.key !== t.key))}
            className="rounded-lg px-1.5 text-stone-400 hover:bg-stone-100 hover:text-ink"
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
