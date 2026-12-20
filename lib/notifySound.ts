"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

// sound on/off is a per browser preference, kept in localStorage
const KEY = "lendloop.sound";
const EVENT = "lendloop-sound-change";

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useSoundOn() {
  return useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(KEY) !== "off",
    () => true,
  );
}

export function setSoundOn(on: boolean) {
  localStorage.setItem(KEY, on ? "on" : "off");
  window.dispatchEvent(new Event(EVENT));
}

// plays the chime when the count goes up while the page is open.
// not on first load, otherwise every refresh would ding
export function useChimeOnIncrease(count: number | undefined) {
  const prev = useRef<number | undefined>(undefined);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (count === undefined) return;
    const before = prev.current;
    prev.current = count;
    if (before === undefined || count <= before) return;
    if (localStorage.getItem(KEY) === "off") return;
    audio.current ??= new Audio("/sounds/new-request.wav");
    audio.current.currentTime = 0;
    audio.current.volume = 0.6;
    // browsers block sound until the user clicked something on the page, thats fine, the badge still shows
    audio.current.play().catch(() => {});
  }, [count]);
}

// "(2) LendLoop" in the browser tab, so you see it even when you're in another tab
export function useTitleCount(count: number | undefined) {
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\)\s*/, "");
    document.title = count ? `(${count}) ${base}` : base;
  }, [count]);
}
