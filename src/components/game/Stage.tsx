"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { onFx, onStageFast, type FxEvent } from "./fx";
import "./game.css";

const BEAMS = [
  { left: "12%", beam: "rgba(255,90,110,.9)", from: "-18deg", to: "6deg", speed: "17s" },
  { left: "36%", beam: "rgba(255,200,61,.9)", from: "10deg", to: "-12deg", speed: "13s" },
  { left: "64%", beam: "rgba(77,139,255,.9)", from: "-8deg", to: "14deg", speed: "15s" },
  { left: "88%", beam: "rgba(164,107,255,.9)", from: "16deg", to: "-6deg", speed: "19s" },
];
const FAST_RATE = 4;
const SWAYING = ["stage-sway", "stage-floor"];

/** Dark stage with spotlights swaying slowly from below, faster in a turn's last seconds, flashing on word results */
export default function Stage() {
  const root = useRef<HTMLDivElement>(null);
  const [fast, setFast] = useState(false);
  const [flash, setFlash] = useState<{ kind: FxEvent; key: number } | null>(null);

  useEffect(() => onFx((kind) => {
    setFlash({ kind, key: performance.now() });
    const el = root.current;
    if (!el) return;
    el.classList.remove("beams-ok", "beams-skip");
    void el.offsetWidth; // restart the beam animation
    el.classList.add(kind === "ok" ? "beams-ok" : "beams-skip");
  }), []);
  useEffect(() => onStageFast((value) => {
    setFast(value);
    // Playback rate instead of a new duration, so the beams speed up without jumping
    root.current?.getAnimations({ subtree: true }).forEach((a) => {
      if (a instanceof CSSAnimation && SWAYING.includes(a.animationName)) a.updatePlaybackRate(value ? FAST_RATE : 1);
    });
  }), []);

  return (
    <div ref={root} className={`stage ${fast ? "stage-fast" : ""}`} aria-hidden>
      {BEAMS.map((b) => (
        <span key={b.left} className="stage-beam" style={{ left: b.left, "--beam": b.beam, "--from": b.from, "--to": b.to, "--speed": b.speed } as CSSProperties} />
      ))}
      {flash && <span key={flash.key} className={`stage-flash ${flash.kind}`} />}
    </div>
  );
}
