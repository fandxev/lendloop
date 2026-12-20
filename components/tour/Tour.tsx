"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { GUIDES, Guide, WELCOME } from "./guides";

const SEEN_KEY = "lendloop.welcomeTour.v1";
const PAD = 6;

type Ctx = { start: (id: string) => void; running: boolean };
const TourContext = createContext<Ctx>({ start: () => {}, running: false });
export const useTour = () => useContext(TourContext);

const findGuide = (id: string): Guide | undefined => (id === WELCOME.id ? WELCOME : GUIDES.find((g) => g.id === id));

export function TourProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [guide, setGuide] = useState<Guide | null>(null);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [missing, setMissing] = useState(false);
  const [ready, setReady] = useState(false);
  const elRef = useRef<Element | null>(null);
  // the route we pushed for the current step, to tell our navigation apart from the user's
  const pushedFor = useRef<string | null>(null);

  const start = useCallback((id: string) => {
    const g = findGuide(id);
    if (!g) return;
    setRect(null);
    setReady(false);
    pushedFor.current = null;
    setIndex(0);
    setGuide(g);
  }, []);

  const close = useCallback(() => {
    if (guide?.id === WELCOME.id) localStorage.setItem(SEEN_KEY, "1");
    elRef.current = null;
    setGuide(null);
    setRect(null);
  }, [guide]);

  const go = useCallback(
    (to: number) => {
      if (!guide) return;
      if (to >= guide.steps.length) return close();
      setReady(false);
      pushedFor.current = null;
      setIndex(Math.max(0, to));
    },
    [guide, close],
  );

  // first time on the dashboard, show the welcome tour once (per browser)
  useEffect(() => {
    if (localStorage.getItem(SEEN_KEY)) return;
    const t = setTimeout(() => start(WELCOME.id), 800);
    return () => clearTimeout(t);
  }, [start]);

  const step = guide?.steps[index];

  // move to the right page, wait for the element, scroll it into view
  useEffect(() => {
    if (!step) return;
    if (step.route && path !== step.route) {
      if (pushedFor.current === step.route) {
        // we already took them there and now they went somewhere else (back button), let them go
        const t = setTimeout(close, 0);
        return () => clearTimeout(t);
      }
      pushedFor.current = step.route;
      router.push(step.route);
      return; // runs again when path changes
    }
    if (step.route) pushedFor.current = step.route;
    let cancelled = false;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    const look = () => {
      if (cancelled) return;
      const el = step.target ? document.querySelector(`[data-tour="${step.target}"]`) : null;
      if (el) {
        elRef.current = el;
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        timer = setTimeout(() => {
          if (cancelled) return;
          setRect(el.getBoundingClientRect());
          setMissing(false);
          setReady(true);
        }, 320);
      } else if (step.target && tries++ < 20) {
        // data is loaded from convex after the page renders, give it a moment
        timer = setTimeout(look, 150);
      } else {
        elRef.current = null;
        setRect(null);
        setMissing(Boolean(step.target));
        setReady(true);
      }
    };
    timer = setTimeout(look, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [step, path, router, close]);

  // keep the spotlight on the element when scrolling / resizing
  useEffect(() => {
    if (!guide) return;
    const update = () => elRef.current && setRect(elRef.current.getBoundingClientRect());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [guide, index, go, close]);

  return (
    <TourContext.Provider value={{ start, running: Boolean(guide) }}>
      {children}
      {guide && step && (
        <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={guide.title}>
          {rect ? (
            <div
              className="pointer-events-none fixed rounded-2xl ring-2 ring-white/90 transition-all duration-300 ease-out"
              style={{
                top: rect.top - PAD,
                left: rect.left - PAD,
                width: rect.width + PAD * 2,
                height: rect.height + PAD * 2,
                boxShadow: "0 0 0 9999px rgba(43, 42, 40, 0.5)",
              }}
            />
          ) : (
            <div className="anim-fade fixed inset-0 bg-ink/50" />
          )}
          {ready && (
            <TourCard
              key={`${guide.id}-${index}`}
              rect={rect}
              title={step.title}
              body={missing && step.missing ? step.missing : step.body}
              index={index}
              total={guide.steps.length}
              onBack={() => go(index - 1)}
              onNext={() => go(index + 1)}
              onClose={close}
            />
          )}
        </div>
      )}
    </TourContext.Provider>
  );
}

function TourCard({
  rect,
  title,
  body,
  index,
  total,
  onBack,
  onNext,
  onClose,
}: {
  rect: DOMRect | null;
  title: string;
  body: string;
  index: number;
  total: number;
  onBack: () => void;
  onNext: () => void;
  onClose: () => void;
}) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(340, vw - 24);
  let style: React.CSSProperties;
  if (!rect) {
    style = { width, left: (vw - width) / 2, top: "50%", transform: "translateY(-50%)" };
  } else {
    const left = Math.min(Math.max(rect.left + rect.width / 2 - width / 2, 12), vw - width - 12);
    // below the element if there is room, otherwise above it
    style = rect.bottom + 220 < vh ? { width, left, top: rect.bottom + PAD + 12 } : { width, left, bottom: vh - rect.top + PAD + 12 };
  }
  const last = index === total - 1;

  return (
    <div className="anim-pop fixed rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-stone-200" style={style}>
      <div className="flex items-start justify-between gap-3">
        <p className="font-display text-lg font-extrabold leading-tight">{title}</p>
        <button onClick={onClose} className="-mr-1 -mt-1 rounded-lg px-2 py-1 text-stone-400 hover:bg-stone-100 hover:text-ink" aria-label="Close guide">
          ✕
        </button>
      </div>
      <p className="mt-1.5 text-sm text-stone-600">{body}</p>
      <div className="mt-4 flex items-center justify-between">
        <div className="flex gap-1.5" aria-label={`Step ${index + 1} of ${total}`}>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-leaf-600" : "w-1.5 bg-stone-300"}`} />
          ))}
        </div>
        <div className="flex gap-2">
          {index > 0 && (
            <button onClick={onBack} className="rounded-xl px-3 py-1.5 text-sm font-semibold text-stone-600 hover:bg-stone-100">
              Back
            </button>
          )}
          <button onClick={onNext} className="rounded-xl bg-leaf-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-leaf-700">
            {last ? "Got it" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
