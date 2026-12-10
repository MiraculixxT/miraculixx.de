"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { useFxGlow } from "../fx";
import { BOARD_H, BOARD_W, paint, repaint } from "./paint";
import { ERASER_SCALE, PALETTE, SIZES } from "./types";
import type { DrawFeed } from "./useActivity";

type Tool = "pen" | "eraser" | "fill";
type Stroke = { c: string; w: number; pts: number[]; sent: number };

const FLUSH_MS = 30;
const TOOLS: { id: Tool | "clear"; label: string }[] = [
  { id: "pen", label: "Stift" }, { id: "eraser", label: "Radierer" }, { id: "fill", label: "Füllen" }, { id: "clear", label: "Leeren" },
];

/** Shared board, only the drawing player gets tools and input */
export default function DrawBoard({ feed, editable }: { feed: DrawFeed; editable: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<Stroke | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(PALETTE[0].hex);
  const [size, setSize] = useState(1);
  const glow = useFxGlow();

  useEffect(() => {
    const ctx = canvas.current!.getContext("2d", { willReadFrequently: true })!;
    repaint(ctx, feed.ops.current);
    return feed.subscribe((op) => (op ? paint(ctx, op) : repaint(ctx, feed.ops.current)));
  }, [feed]);

  const position = (e: ReactPointerEvent) => {
    const rect = canvas.current!.getBoundingClientRect();
    return [Math.round(((e.clientX - rect.left) / rect.width) * BOARD_W), Math.round(((e.clientY - rect.top) / rect.height) * BOARD_H)];
  };

  const flush = (final = false) => {
    timer.current = null;
    const s = stroke.current;
    if (!s) return;
    if (final && s.pts.length === 2) return feed.local({ k: "l", c: s.c, w: s.w, p: s.pts });
    if (s.pts.length <= s.sent) return;
    // Repeat the last sent point so segments join without gaps
    const from = Math.max(0, s.sent - 2);
    if (s.pts.length - from < 4) return;
    feed.local({ k: "l", c: s.c, w: s.w, p: s.pts.slice(from) });
    s.sent = s.pts.length;
  };

  const down = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!editable || e.button !== 0) return;
    const [x, y] = position(e);
    if (tool === "fill") return feed.local({ k: "f", x, y, c: color });
    e.currentTarget.setPointerCapture(e.pointerId);
    const w = SIZES[size].w * (tool === "eraser" ? ERASER_SCALE : 1);
    stroke.current = { c: tool === "eraser" ? "#ffffff" : color, w, pts: [x, y], sent: 0 };
  };

  const move = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const s = stroke.current;
    if (!s) return;
    const [x, y] = position(e);
    const n = s.pts.length;
    if (s.pts[n - 2] === x && s.pts[n - 1] === y) return;
    s.pts.push(x, y);
    if (!timer.current) timer.current = setTimeout(() => flush(), FLUSH_MS);
  };

  const up = () => {
    if (!stroke.current) return;
    if (timer.current) clearTimeout(timer.current);
    flush(true);
    stroke.current = null;
  };

  return (
    <div ref={glow} className="relative overflow-hidden rounded-3xl bg-white shadow-[0_24px_60px_rgba(0,0,0,.35)]">
      <canvas
        ref={canvas}
        width={BOARD_W}
        height={BOARD_H}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className={`block aspect-[4/3] w-full touch-none ${editable ? (tool === "fill" ? "cursor-cell" : "cursor-crosshair") : ""}`}
        aria-label="Zeichenfläche"
      />
      {editable && (
        <div className="absolute bottom-3 left-1/2 flex w-max max-w-[96%] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl bg-show-panel px-3 py-2 shadow-[0_10px_30px_rgba(15,16,48,.35)]">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => (t.id === "clear" ? feed.local({ k: "c" }) : setTool(t.id))}
              className={`rounded-lg px-3 py-2.5 text-[13px] font-semibold transition ${tool === t.id ? "bg-show-text text-show-bg" : "bg-show-raised text-show-text hover:bg-show-high"}`}
            >
              {t.label}
            </button>
          ))}
          <span aria-hidden className="h-7 w-px bg-white/15" />
          {SIZES.map((s, i) => (
            <button key={s.label} type="button" aria-label={s.label} onClick={() => setSize(i)} className={`grid h-10 w-10 place-items-center rounded-lg transition ${size === i ? "bg-show-high ring-2 ring-show-gold" : "bg-show-raised hover:bg-show-high"}`}>
              <span className="rounded-full bg-show-text" style={{ width: 4 + i * 6, height: 4 + i * 6 }} />
            </button>
          ))}
          <span aria-hidden className="h-7 w-px bg-white/15" />
          <div className="grid grid-cols-5 gap-1.5 sm:flex">
            {PALETTE.map((p) => (
              <button
                key={p.hex}
                type="button"
                aria-label={p.label}
                onClick={() => { setColor(p.hex); if (tool === "eraser") setTool("pen"); }}
                className={`h-7 w-7 rounded-full border-2 border-show-panel transition ${color === p.hex ? "ring-2 ring-show-gold" : "ring-1 ring-white/25 hover:scale-110"}`}
                style={{ background: p.hex }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
