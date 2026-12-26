"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Player } from "./types";

export function Avatar({ player, src, size = 48 }: { player: Pick<Player, "name" | "color" | "online">; src?: string; size?: number }) {
  return (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-white ${player.online ? "" : "opacity-40 grayscale"}`}
      style={{ width: size, height: size, boxShadow: `0 0 0 3px ${player.color}` }}
      title={player.name}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="font-unbounded font-bold" style={{ color: player.color, fontSize: size * 0.4 }}>{player.name.slice(0, 1).toUpperCase()}</span>
      )}
    </span>
  );
}

const SIZE = 160;

/** Lobby avatar canvas in the player's color, every finished stroke is sent, empty = no drawing */
export function AvatarEditor({ color, initial, onChange }: { color: string; initial?: string; onChange: (data: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<[number, number] | null>(null);
  const [eraser, setEraser] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current) return;
    const ctx = canvas.current!.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, SIZE, SIZE);
    if (initial) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, SIZE, SIZE);
      img.src = initial;
    }
    loaded.current = true;
  }, [initial]);

  const point = (e: ReactPointerEvent): [number, number] => {
    const rect = canvas.current!.getBoundingClientRect();
    return [((e.clientX - rect.left) / rect.width) * SIZE, ((e.clientY - rect.top) / rect.height) * SIZE];
  };

  const line = (from: [number, number], to: [number, number]) => {
    const ctx = canvas.current!.getContext("2d")!;
    ctx.strokeStyle = eraser ? "#fff" : color;
    ctx.lineWidth = eraser ? 16 : 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.stroke();
  };

  const down = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = point(e);
    last.current = p;
    line(p, p);
  };
  const move = (e: ReactPointerEvent) => {
    if (!last.current) return;
    const p = point(e);
    line(last.current, p);
    last.current = p;
  };
  const up = () => {
    if (!last.current) return;
    last.current = null;
    onChange(canvas.current!.toDataURL("image/png"));
  };
  const wipe = () => {
    const ctx = canvas.current!.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, SIZE, SIZE);
    onChange("");
  };

  return (
    <div className="flex flex-wrap items-center gap-5">
      <canvas
        ref={canvas}
        width={SIZE}
        height={SIZE}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        className="h-32 w-32 cursor-crosshair touch-none rounded-[20px] bg-white"
        style={{ boxShadow: `0 0 0 4px ${color}` }}
        aria-label="Avatar zeichnen"
      />
      <div className="flex min-w-[180px] flex-1 flex-col gap-3">
        <h2 className="font-unbounded text-base font-bold">Dein Avatar</h2>
        <p className="text-sm leading-relaxed text-show-muted">Male dich selbst in deiner Farbe <b style={{ color }}>●</b>. Ohne Zeichnung zeigen wir dein Discord-Bild, mit Kamera dein Live-Bild.</p>
        <div className="flex gap-2">
          <ToolButton active={!eraser} onClick={() => setEraser(false)}>Stift</ToolButton>
          <ToolButton active={eraser} onClick={() => setEraser(true)}>Radierer</ToolButton>
          <ToolButton active={false} onClick={wipe}>Leeren</ToolButton>
        </div>
      </div>
    </div>
  );
}

function ToolButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" onClick={onClick} className={`rounded-lg px-3.5 py-2.5 text-sm font-semibold transition ${active ? "bg-show-text text-show-bg" : "bg-show-raised text-show-text hover:bg-show-high"}`}>
      {children}
    </button>
  );
}
