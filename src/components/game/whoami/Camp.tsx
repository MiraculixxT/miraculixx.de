"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { playSfx, startAmbience } from "../activity/sound";
import { useSecondsLeft } from "../activity/Round";
import { Cam } from "../camera/Cameras";
import { MAX_LABEL, playerOf, type LobbyView, type Player, type Send } from "./types";

/** Seat center in em on the 100 × 56 em camp and its size */
type Slot = { x: number; y: number; s: number };
const right = ({ x, y, s }: Slot): Slot => ({ x: 100 - x, y, s });
const ring = (left: Slot[], top?: Slot) => [...left, ...(top ? [top] : []), ...left.map(right).reverse()];
const ME: Slot = { x: 50, y: 47, s: 1 };
const L1 = { x: 11.5, y: 34, s: 0.98 }, L2 = { x: 16, y: 19.5, s: 0.82 }, L3 = { x: 31, y: 13, s: 0.75 };
// The others clockwise from the viewer's left, by their number
const SLOTS: Slot[][] = [
  [],
  [{ x: 50, y: 13, s: 0.9 }],
  ring([{ x: 26, y: 17, s: 0.92 }]),
  ring([{ x: 14, y: 27, s: 0.95 }], { x: 50, y: 12.5, s: 0.84 }),
  ring([{ x: 12, y: 33, s: 1 }, { x: 29, y: 15.5, s: 0.86 }]),
  ring([{ x: 12, y: 33, s: 1 }, { x: 23, y: 17, s: 0.86 }], { x: 50, y: 12.5, s: 0.8 }),
  ring([L1, L2, L3]),
  ring([L1, L2, L3], { x: 50, y: 11, s: 0.72 }),
];
const FIRE = { x: 50, y: 33 };
const TILT = [-3, 4, -5, 3, -4, 5, -2, 4];

type Stage = "write" | "play" | "grab" | "gone" | "out";

export default function Camp({ state, send, now }: { state: LobbyView; send: Send; now: () => number }) {
  const left = useSecondsLeft(state.endsAt, now);
  const [finale, setFinale] = useState<"gone" | "out" | null>(state.phase === "eaten" ? "out" : null);
  const stage: Stage = state.phase === "eaten" ? finale ?? "grab" : state.phase === "write" ? "write" : "play";

  useEffect(() => {
    if (stage !== "grab" && stage !== "gone") return;
    const id = setTimeout(() => {
      playSfx(stage === "grab" ? "whoami/eaten" : "whoami/fire_out");
      setFinale(stage === "grab" ? "gone" : "out");
    }, stage === "grab" ? 2200 : 1100);
    return () => clearTimeout(id);
  }, [stage]);

  const burning = stage !== "out";
  useEffect(() => (burning ? startAmbience("whoami/fire_loop") : undefined), [burning]);

  const mine = state.players.findIndex((p) => p.id === state.you);
  const others = [...state.players.slice(mine + 1), ...state.players.slice(0, mine)];
  const seats = [...others.map((p, i) => ({ p, slot: SLOTS[others.length][i] })), { p: state.players[mine], slot: ME }];
  const solved = state.players.filter((p) => p.solved).length;
  const last = solved === state.players.length - 1;
  const turn = playerOf(state, state.turn);
  const yours = state.turn === state.you;

  let fire = last ? 0.7 : 1;
  if (stage === "write") fire = 0.45 + 0.55 * ((left ?? 0) / state.seconds);
  if (stage === "grab") fire = 0.4;
  if (stage === "gone" || stage === "out") fire = 0;

  return (
    <main className={`wb-camp wb-${stage}`} style={{ "--fire": fire } as CSSProperties}>
      <div className="wb-dark" aria-hidden />
      <Link href="/game" className="wb-logo wb-display">Wer bin ich?<small>{state.code} · Runde {state.round}</small></Link>
      <Fire />
      {stage !== "write" && seats.map(({ p, slot }) => p.solved && <Stick key={p.id} from={slot === ME ? { x: 57, y: 44 } : slot} />)}
      <div className="wb-seats">
        {seats.map(({ p, slot }) => <Seat key={p.id} state={state} player={p} slot={slot} stage={stage} tilt={TILT[state.players.indexOf(p)]} />)}
      </div>

      {(stage === "play" || stage === "grab") && turn && (
        <section className="wb-info" aria-live="polite">
          <h1 className="wb-display">{stage === "grab" ? "Es raschelt…" : yours ? "Du bist dran" : `${turn.name} ist dran`}</h1>
          <p>
            {stage === "grab" && `Irgendetwas steht hinter ${yours ? "dir" : turn.name}.`}
            {stage === "play" && (last ? "Alle anderen haben es erraten. Das Feuer wird kleiner…" : `${yours ? "Frag laut in die Runde." : "Beantwortet die Fragen mit Ja oder Nein."} ${solved} von ${state.players.length} haben es erraten.`)}
          </p>
        </section>
      )}
      {stage === "write" && <WriteCard state={state} send={send} left={left} />}
      {stage === "out" && turn && (
        <section className="wb-over fx-enter">
          <h1 className="wb-display">{yours ? "Du wurdest geholt" : `${turn.name} wurde geholt`}</h1>
          <p>Auf dem Zettel stand: <b className="wb-hand">{turn.label}</b></p>
          {state.you !== state.host && <p>Der Host kann das Feuer neu anzünden.</p>}
        </section>
      )}
      {state.you === state.host && (
        <div className="wb-actions">
          {stage === "play" && turn && !last && (
            <>
              <button type="button" onClick={() => send({ t: "next", player: turn.id })} className="wb-btn">Nein, weiter</button>
              <button type="button" onClick={() => send({ t: "correct", player: turn.id })} className="wb-btn wb-gold">Erraten!</button>
            </>
          )}
          {stage === "play" && last && <button type="button" onClick={() => send({ t: "end" })} className="wb-btn wb-red">Runde beenden</button>}
          {stage === "out" && <button type="button" onClick={() => send({ t: "start" })} className="wb-btn wb-gold">Feuer neu anzünden</button>}
        </div>
      )}
    </main>
  );
}

function Seat({ state, player: p, slot, stage, tilt }: { state: LobbyView; player: Player; slot: Slot; stage: Stage; tilt: number }) {
  const isMe = p.id === state.you;
  const active = state.turn === p.id;
  const eaten = active && state.phase === "eaten";
  const hidden = isMe && !p.solved && (stage === "play" || stage === "grab");
  const label = hidden ? "? ? ?" : p.label;
  const dx = slot.x - FIRE.x, dy = slot.y - FIRE.y, distance = Math.hypot(dx, dy);
  let tag = "";
  if (stage === "write") tag = p.written ? "Fertig" : "Schreibt…";
  else if (p.solved) tag = "Erraten";
  else if (active && stage === "play") tag = "Am Zug";
  if (!p.online) tag = "Offline";

  return (
    <div
      className={`wb-seat ${isMe ? "wb-me" : ""} ${active && stage === "play" ? "wb-active" : ""} ${eaten ? "wb-eaten" : ""} ${p.online ? "" : "wb-offline"}`}
      style={{ "--x": slot.x, "--y": slot.y, "--s": slot.s, "--dx": dx / distance, "--dy": dy / distance, "--away": dy > 0 ? 1.3 : 0.3 } as CSSProperties}
    >
      <div className="wb-body">
        <div className="wb-log"><span>{p.name}</span>{isMe && <small>(du)</small>}{p.id === state.host && <small>Host</small>}</div>
        <div className="wb-cam">
          <Cam id={p.id}>
            <span className="wb-blur" style={{ backgroundImage: `url(${p.avatar})` }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.avatar} alt="" />
          </Cam>
          {tag && <span className={`wb-tag wb-tag-${tag === "Am Zug" ? "turn" : tag === "Erraten" || tag === "Fertig" ? "ok" : "wait"}`}>{tag}</span>}
        </div>
        {label && (
          <div className="wb-label" style={{ rotate: `${tilt}deg` }}>
            <span key={label} className={`wb-hand ${label.length > 24 ? "wb-small" : label.length > 14 ? "wb-medium" : ""}`} title={hidden ? "Dein Zettel, nur die anderen können ihn lesen" : undefined}>{label}</span>
          </div>
        )}
        {eaten && <Claws />}
      </div>
      {eaten && (
        <svg className="wb-eyes" viewBox="0 0 120 40" aria-hidden>
          <path d="M8 8Q30 10 48 30Q18 34 8 8ZM112 8Q90 10 72 30Q102 34 112 8Z" fill="#ffe27a" />
          <path d="M28 13v16M92 13v16" stroke="#04060c" strokeWidth="6" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
}

const finger = (y: number, l: number) => `M0 ${y}C${l * 0.4} ${y - 6} ${l * 0.8} ${y - 3} ${l} ${y + 9}C${l * 0.8} ${y + 7} ${l * 0.4} ${y + 13} 0 ${y + 13}Z`;
const HAND = finger(10, 46) + finger(28, 62) + finger(47, 58) + finger(66, 42);

const Claws = () => (
  <svg className="wb-claws" viewBox="0 0 180 94" fill="#04060c" stroke="#3b4260" strokeWidth="1.5" aria-hidden>
    <path d={HAND} /><path d={HAND} transform="translate(180 0) scale(-1 1)" />
  </svg>
);

/** From the seat to the edge of the flames, with the marshmallow at the tip */
function Stick({ from }: { from: { x: number; y: number } }) {
  const angle = Math.atan2(from.y - FIRE.y, from.x - FIRE.x);
  const x = FIRE.x + Math.cos(angle) * 6, y = FIRE.y + Math.sin(angle) * 6.5;
  const style = { left: `${x}em`, top: `${y}em`, width: `${Math.hypot(from.x - x, from.y - y)}em`, rotate: `${Math.atan2(from.y - y, from.x - x)}rad` };
  return <div className="wb-stick" style={style} aria-hidden><i /></div>;
}

const FLAME = "M60 4C66 34 100 52 98 92C97 120 80 134 60 134C40 134 22 120 22 92C22 70 36 64 38 44C46 52 50 56 50 62C56 44 52 24 60 4Z";

const Fire = () => (
  <div className="wb-fire" aria-hidden>
    <div className="wb-glow" />
    <svg className="wb-smoke" viewBox="0 0 60 120" fill="none" stroke="#8b93a8" strokeWidth="7" strokeLinecap="round"><path d="M30 118C10 92 50 78 30 54C14 34 44 24 32 4" /></svg>
    <svg className="wb-logs" viewBox="0 0 160 40">
      <g strokeLinecap="round" strokeWidth="13"><path d="M24 30L128 14" stroke="#4a2c17" /><path d="M136 30L32 14" stroke="#6b4022" /></g>
      {[14, 50, 80, 110, 146].map((x, i) => <ellipse key={x} cx={x} cy={i % 4 ? 37 : 34} rx="13" ry="5.5" fill={i % 2 ? "#807d79" : "#6c6a68"} />)}
    </svg>
    <svg className="wb-flames" viewBox="0 0 120 140">
      <g><path d={FLAME} fill="#e8501c" /></g>
      <g><path d={FLAME} fill="#ff9a2e" transform="translate(15 34) scale(.75)" /></g>
      <g><path d={FLAME} fill="#ffe3a0" transform="translate(30 72) scale(.5)" /></g>
      {[46, 72, 60, 52].map((x, i) => <circle key={x} cx={x} cy={30 - i * 6} r="2" fill="#ffb84a" style={{ animationDelay: `${i * -0.7}s` }} />)}
    </svg>
  </div>
);

function WriteCard({ state, send, left }: { state: LobbyView; send: Send; left: number | null }) {
  const [text, setText] = useState("");
  const written = playerOf(state, state.you)!.written;
  const target = playerOf(state, state.target);

  // Hands in an unfinished label just before the time is up
  useEffect(() => { if (left === 1 && !written && text.trim()) send({ t: "write", text }); }, [left, written, text, send]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) send({ t: "write", text });
  };

  return (
    <section className="wb-paper wb-note fx-enter">
      <header>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {target && <img src={target.avatar} alt="" />}
        <h1 className="wb-display">Dein Zettel für {target?.name}</h1>
        {left !== null && <span role="timer" className="wb-display">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>}
      </header>
      {written ? <p>Zettel ist fertig. {state.players.filter((p) => p.written).length} von {state.players.length} sind so weit, gleich wird geklebt…</p> : (
        <form onSubmit={submit}>
          <label htmlFor="wb-text">Wer oder was soll {target?.name} sein?</label>
          <input id="wb-text" autoFocus autoComplete="off" maxLength={MAX_LABEL} placeholder="z. B. Käpt’n Blaubär" value={text} onChange={(e) => setText(e.target.value)} className="wb-hand" />
          <button type="submit" disabled={!text.trim()} className="wb-btn wb-dark-btn">Zettel abgeben</button>
        </form>
      )}
    </section>
  );
}
