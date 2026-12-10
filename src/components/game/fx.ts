"use client";

import { useEffect, useRef } from "react";

/** Game → visuals channel: word results and the hurry phase of a turn */
export type FxEvent = "ok" | "skip";

const fxListeners = new Set<(e: FxEvent) => void>();
const fastListeners = new Set<(fast: boolean) => void>();
let fast = false;

export const emitFx = (e: FxEvent) => fxListeners.forEach((fn) => fn(e));

export function onFx(fn: (e: FxEvent) => void) {
  fxListeners.add(fn);
  return () => { fxListeners.delete(fn); };
}

export function setStageFast(value: boolean) {
  if (value === fast) return;
  fast = value;
  fastListeners.forEach((fn) => fn(value));
}

export function onStageFast(fn: (fast: boolean) => void) {
  fastListeners.add(fn);
  return () => { fastListeners.delete(fn); };
}

/** Blinks the element green or red on every word result */
export function useFxGlow<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  useEffect(() => onFx((e) => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove("fx-ok", "fx-skip");
    void el.offsetWidth; // restart the animation
    el.classList.add(e === "ok" ? "fx-ok" : "fx-skip");
  }), []);
  return ref;
}
