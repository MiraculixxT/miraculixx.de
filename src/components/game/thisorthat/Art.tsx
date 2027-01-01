import { MODELS, type Model, type Side } from "./types";

const SHEET = "/img/game/thisorthat.svg";
const nameOf = (id: Model) => MODELS.find((m) => m.id === id)!.name;

/** Sized in units of the board, see --u in thisorthat.css */
export function Bot({ id, className = "" }: { id: Model; className?: string }) {
  return <svg className={`tt-bot ${className}`} role="img" aria-label={nameOf(id)}><use href={`${SHEET}#bot-${id}`} /></svg>;
}

/** What stands on one side's track */
export function TrackObjects({ side, className }: { side: Side; className: string }) {
  if (!side.sprite) return null;
  return (
    <div className={`tt-objects ${side.count > 1 ? "tt-many" : ""} ${className}`} aria-hidden>
      {Array.from({ length: side.count }, (_, i) => <svg key={i} viewBox="0 0 64 80"><use href={`${SHEET}#s-${side.sprite}`} /></svg>)}
    </div>
  );
}

const TRACKS = "M640 250C640 150 560 112 430 112H-2000M640 250C640 150 720 112 850 112H3280";

/** The switch in the middle, tracks and hills run on to both screen edges */
export function Switch() {
  return (
    <svg className="tt-switch" viewBox="0 0 1280 240" aria-hidden>
      <path d="M-2000 96H0Q170 26 380 78T640 60V400H-2000z" fill="#d93c55" />
      <path d="M640 60Q800 20 980 74T1280 50H3280V400H640z" fill="#2f69d6" />
      <g fill="none">
        <path d={TRACKS} stroke="#f4f2ff" strokeWidth="30" />
        <path d={TRACKS} stroke="#1b1d4a" strokeWidth="22" />
        <path d={TRACKS} stroke="#7b6fb0" strokeWidth="22" strokeDasharray="7 13" />
      </g>
      <g stroke="#0f1030" strokeWidth="4">
        <rect x="584" y="124" width="112" height="124" rx="18" fill="#ffc83d" />
        <rect x="606" y="112" width="68" height="14" rx="6" fill="#0f1030" />
        <path d="M598 146h84v36h-84zM640 146v36" fill="#cfe3ff" />
        <path d="M588 196h104v10H588z" fill="#ff5a6e" stroke="none" />
        <circle cx="640" cy="220" r="10" fill="#fff" />
      </g>
    </svg>
  );
}

export function Cart() {
  return (
    <svg className="tt-cart" viewBox="0 0 280 90" aria-hidden stroke="#0f1030" strokeWidth="4" strokeLinejoin="round">
      <path d="M6 10h268l-16 44H22z" fill="#ff5a6e" />
      <path d="M13 28h254" />
      <circle cx="62" cy="58" r="16" fill="#f4f2ff" />
      <circle cx="218" cy="58" r="16" fill="#f4f2ff" />
      <path d="M62 58h.1M218 58h.1" strokeWidth="9" strokeLinecap="round" />
      <path d="M126 62h28l-14 24z" fill="#f4f2ff" />
    </svg>
  );
}
