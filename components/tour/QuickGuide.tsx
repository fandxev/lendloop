"use client";

import { useEffect, useRef, useState } from "react";
import { GUIDES, WELCOME } from "./guides";
import { useTour } from "./Tour";

const ICONS: Record<string, string> = {
  borrow: "M4 12h12 M12 8l4 4-4 4 M20 5v14",
  lend: "M12 5v14 M5 12h14",
  incoming: "M5 12.5l4.5 4.5L19 7.5",
};

export function QuickGuide() {
  const { start, running } = useTour();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  function run(id: string) {
    setOpen(false);
    start(id);
  }

  return (
    <div ref={box} className={`fixed bottom-5 right-5 z-50 ${running ? "pointer-events-none" : ""}`}>
      {open && (
        <div className="anim-pop absolute bottom-14 right-0 w-[min(20rem,calc(100vw-2.5rem))] rounded-2xl bg-white p-3 shadow-2xl ring-1 ring-stone-200">
          <p className="px-2 pt-1 font-display text-lg font-extrabold">Quick guide</p>
          <p className="px-2 pb-2 text-xs text-stone-500">Pick one and I&apos;ll walk you through it</p>
          <ul className="space-y-1">
            {GUIDES.map((g) => (
              <li key={g.id}>
                <button onClick={() => run(g.id)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-leaf-50">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-leaf-100 text-leaf-700">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d={ICONS[g.id]} />
                    </svg>
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{g.title}</span>
                    <span className="block text-xs text-stone-500">{g.blurb}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <button onClick={() => run(WELCOME.id)} className="mt-2 w-full rounded-xl border-t border-stone-100 px-2 pt-2.5 text-left text-xs font-semibold text-leaf-700 hover:underline">
            ↺ Replay the welcome tour
          </button>
        </div>
      )}
      <button
        data-tour="guide-button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full bg-leaf-600 py-2.5 pl-3 pr-4 text-sm font-semibold text-white shadow-lg shadow-leaf-700/20 transition hover:-translate-y-0.5 hover:bg-leaf-700"
      >
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/20 font-display font-extrabold">?</span>
        Quick guide
      </button>
    </div>
  );
}
