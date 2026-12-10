"use client";

import { useEffect, useRef, useState } from "react";
import { playSfx, TRACKS, updateSound, useSoundSettings } from "./sound";

/** Left click cycles the songs (last step = off), right click opens the volume bars */
export default function Boombox() {
  const { sfx, music, track } = useSoundSettings();
  const [panel, setPanel] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const playing = track >= 0 && music > 0;

  useEffect(() => {
    if (!panel) return;
    const close = (e: PointerEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !root.current?.contains(e.target as Node)) setPanel(false);
    };
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", close);
    };
  }, [panel]);

  useEffect(() => {
    if (!label) return;
    const id = setTimeout(() => setLabel(null), 2000);
    return () => clearTimeout(id);
  }, [label]);

  const next = () => {
    const t = track + 1 >= TRACKS.length ? -1 : track + 1;
    updateSound({ track: t });
    setLabel(t < 0 ? "Musik aus" : `♪ ${TRACKS[t].name}`);
  };

  return (
    <div ref={root} className="fixed bottom-4 left-4 z-40 select-none">
      {panel && (
        <div className="absolute bottom-[70px] left-0 flex w-56 flex-col gap-4 rounded-2xl border border-white/10 bg-show-panel p-4 shadow-[0_16px_40px_rgba(0,0,0,.45)]">
          <Volume label="Effekte" value={sfx} onChange={(v) => updateSound({ sfx: v })} onCommit={() => playSfx("correct2")} />
          <Volume label="Musik" value={music} onChange={(v) => updateSound({ music: v })} />
          <p className="text-xs text-show-muted">{track < 0 ? "Klick auf die Box startet Musik" : `Läuft: ${TRACKS[track].name}`}</p>
        </div>
      )}
      {label && !panel && (
        <div className="absolute bottom-[70px] left-0 whitespace-nowrap rounded-full bg-show-panel px-3 py-1.5 text-xs font-semibold text-show-text shadow-lg">{label}</div>
      )}
      <button
        type="button"
        onClick={next}
        onContextMenu={(e) => { e.preventDefault(); setPanel((v) => !v); }}
        aria-label={`Musik wechseln (${track < 0 ? "aus" : TRACKS[track].name}), Rechtsklick für Lautstärke`}
        title="Klick: Song wechseln · Rechtsklick: Lautstärke"
        className={`boombox block transition hover:-translate-y-0.5 ${playing ? "boombox-on" : "opacity-70 hover:opacity-100"}`}
      >
        <svg width="84" height="60" viewBox="0 0 84 60" aria-hidden>
          <path d="M24 14V8a4 4 0 0 1 4-4h28a4 4 0 0 1 4 4v6" fill="none" stroke="#ffc83d" strokeWidth="4" strokeLinecap="round" />
          <rect x="2" y="13" width="80" height="45" rx="10" fill="#24275c" stroke="#33377a" strokeWidth="2" />
          <g className="bb-cone" style={{ transformOrigin: "20px 37px" }}>
            <circle cx="20" cy="37" r="13" fill="#0f1030" />
            <circle cx="20" cy="37" r="9" fill="#ff5a6e" />
            <circle cx="20" cy="37" r="3.5" fill="#0f1030" />
          </g>
          <g className="bb-cone" style={{ transformOrigin: "64px 37px", animationDelay: ".2s" }}>
            <circle cx="64" cy="37" r="13" fill="#0f1030" />
            <circle cx="64" cy="37" r="9" fill="#4d8bff" />
            <circle cx="64" cy="37" r="3.5" fill="#0f1030" />
          </g>
          <rect x="35" y="21" width="14" height="10" rx="2" fill="#0f1030" />
          {[0, 1, 2].map((i) => <rect key={i} className="bb-bar" x={37.5 + i * 3.5} y="23" width="2" height="6" rx="1" fill="#ffc83d" style={{ animationDelay: `${i * 0.15}s` }} />)}
          <circle cx="38" cy="44" r="2.5" fill="#b9b8e3" />
          <circle cx="46" cy="44" r="2.5" fill={playing ? "#2fd47f" : "#b9b8e3"} />
        </svg>
      </button>
    </div>
  );
}

function Volume({ label, value, onChange, onCommit }: { label: string; value: number; onChange: (v: number) => void; onCommit?: () => void }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold text-show-text">
      <span className="flex justify-between">{label}<span className="text-show-muted">{Math.round(value * 100)}%</span></span>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(value * 100)}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
        className="w-full accent-show-gold"
      />
    </label>
  );
}
