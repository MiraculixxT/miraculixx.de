"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useSecondsLeft } from "../activity/Round";
import { Cam } from "../camera/Cameras";
import Controls from "./Controls";
import ResultDialog from "./Result";
import { ANSWER_AT } from "./usePokerSounds";
import { ACTIONS, distance, fmt, fmtAnswer, me, playerOf, withUnit, type LobbyView, type Player, type Send } from "./types";

type Slot = { x: number; y: number; side: "left" | "right" | "top" };
// Seat centers in em on the 100em × 56em table, clockwise from the viewer's left
const L1: Slot = { x: 11, y: 37, side: "left" }, L2: Slot = { x: 8.6, y: 25.5, side: "left" }, L3: Slot = { x: 13, y: 14, side: "left" };
const T: Slot = { x: 50, y: 9.4, side: "top" };
const R3: Slot = { x: 87, y: 14, side: "right" }, R2: Slot = { x: 91.4, y: 25.5, side: "right" }, R1: Slot = { x: 89, y: 37, side: "right" };
const SLOTS: Slot[][] = [[], [T], [L3, R3], [L2, T, R2], [L1, L3, R3, R1], [L1, L3, T, R3, R1], [L1, L2, L3, R3, R2, R1], [L1, L2, L3, T, R3, R2, R1]];

const CHIPS = [
  { x: 14.5, y: 45.5, color: "#c98a1b", label: "100" }, { x: 10.5, y: 50.5, color: "#7a3fd1", label: "25" },
  { x: 85.5, y: 45.5, color: "#1c9a68", label: "50" }, { x: 89.5, y: 50.5, color: "#c8203f", label: "♠\uFE0E" },
];

export function Chip({ color, children, className = "", style }: { color: string; children?: ReactNode; className?: string; style?: CSSProperties }) {
  return <span aria-hidden className={`pk-chip ${className}`} style={{ "--c": color, ...style } as CSSProperties}>{children}</span>;
}

/** Holds the correct answer back until the drum roll is almost over, the result shows it right away */
function useHeldAnswer(state: LobbyView): LobbyView {
  const { round, question } = state;
  const [shownRound, setShownRound] = useState(0);
  const holding = state.phase === "bet" && state.stage === 3 && shownRound !== round;
  useEffect(() => {
    if (!holding) return;
    const id = setTimeout(() => setShownRound(round), ANSWER_AT);
    return () => clearTimeout(id);
  }, [holding, round]);
  return holding && question ? { ...state, question: { ...question, answer: undefined } } : state;
}

export default function Table({ state: live, send, now }: { state: LobbyView; send: Send; now: () => number }) {
  const state = useHeldAnswer(live);
  const left = useSecondsLeft(state.endsAt, now);
  const [closedRound, setClosedRound] = useState(0);
  const mine = state.players.findIndex((p) => p.id === state.you);
  const others = [...state.players.slice(mine + 1), ...state.players.slice(0, mine)];

  return (
    <main className="pk-table">
      <Link href="/game" className="pk-logo pk-display">Trivia Poker<small>{state.code}</small></Link>
      <header className="pk-stats">
        <Stat suit="♠" label="Runde" value={state.round} />
        <Stat suit="♦" label="Gesamtpot" value={<span key={state.pot} className="fx-bump">{fmt(state.pot)}</span>} gold />
        <Stat suit="♥" label="Aktueller Einsatz" value={fmt(state.currentBet)} />
        <Stat suit="♣" label={state.blindsIn === 1 ? "Blinds · bald doppelt" : "Blinds"} value={`${fmt(state.smallBlind)} / ${fmt(state.bigBlind)}`} />
      </header>
      <div className="pk-oval" aria-hidden />
      {CHIPS.map((c, i) => <Chip key={c.label} color={c.color} className="pk-deco fx-float" style={{ left: `${c.x / 0.9}em`, top: `${c.y / 0.9}em`, animationDelay: `${i * -0.8}s` }}>{c.label}</Chip>)}

      <div className="pk-seats">
        {others.map((p, i) => <Seat key={p.id} state={state} player={p} slot={SLOTS[others.length][i]} left={left} />)}
      </div>

      <Board state={state} />

      <div className="pk-bottom">
        <Seat state={state} player={me(state)} left={left} />
        <Controls state={state} send={send} left={left} openResult={() => setClosedRound(0)} />
      </div>

      {state.phase === "result" && closedRound !== state.round && <ResultDialog state={state} send={send} close={() => setClosedRound(state.round)} />}
    </main>
  );
}

function Stat({ suit, label, value, gold }: { suit: string; label: string; value: ReactNode; gold?: boolean }) {
  return (
    <div className="pk-stat">
      <span className="pk-stat-icon" aria-hidden>{suit}{"\uFE0E"}</span>
      <span><small>{label}</small><b className={`pk-display ${gold ? "pk-glow" : ""}`}>{value}</b></span>
    </div>
  );
}

function Seat({ state, player: p, slot, left }: { state: LobbyView; player: Player; slot?: Slot; left: number | null }) {
  const active = state.turn === p.id;
  const won = state.result?.won[p.id];
  const delta = state.question && distance(state.question, p);
  const chip = p.bet >= state.bigBlind * 10 ? "#c8203f" : p.bet > state.bigBlind ? "#c98a1b" : "#1c9a68";
  let tag: ReactNode = null;
  if (p.out) tag = <span className="pk-tag">Raus</span>;
  else if (!p.online) tag = <span className="pk-tag">Offline</span>;
  else if (active) tag = <span className="pk-tag pk-tag-turn">Am Zug{left !== null && ` · ${left}`}</span>;
  else if (state.phase === "answer") tag = <span className={`pk-tag ${p.answered ? "pk-tag-ok" : ""}`}>{p.answered ? "Eingeloggt" : "Überlegt…"}</span>;
  else if (p.action) tag = <span key={p.action} className={`fx-pop pk-tag pk-tag-${p.action}`}>{p.action === "raise" ? "Raise" : ACTIONS[p.action]}</span>;

  return (
    <div
      className={`pk-seat ${slot ? `pk-${slot.side}` : "pk-me"} ${active ? "pk-active" : ""} ${p.out || p.folded ? "pk-gone" : ""} ${p.out ? "pk-out" : ""} ${won ? "pk-won" : ""}`}
      style={slot && { left: `${slot.x}em`, top: `${slot.y}em` }}
    >
      <div className="pk-cam">
        <Cam id={p.id}>
          <span className="pk-blur" style={{ backgroundImage: `url(${p.avatar})` }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.avatar} alt="" />
        </Cam>
      </div>
      {tag && <div className="pk-seat-tag">{tag}</div>}
      {p.answer !== undefined && state.question && (
        <div key={delta} className="pk-answer fx-pop">{fmtAnswer(state.question, p.answer)}{delta !== undefined && <small>Δ {fmt(delta)}</small>}</div>
      )}
      <span className="pk-pill pk-stack" title="Chips">{fmt(p.stack)}</span>
      {p.total > 0 && <span className="pk-pill pk-in" title="Einsatz in dieser Runde">{p.folded ? "OUT" : "IN"} {fmt(p.total)}</span>}
      <div className="pk-name">
        <span>{p.name}</span>
        {state.dealer === p.id && <i className="pk-badge" title="Dealer">D</i>}
        {state.small === p.id && <i className="pk-badge pk-sb" title="Small Blind">SB</i>}
        {state.big === p.id && <i className="pk-badge pk-bb" title="Big Blind">BB</i>}
      </div>
      {won !== undefined && <span className="pk-bet pk-bet-won fx-pop">+{fmt(won)}</span>}
      {p.bet > 0 && state.phase !== "result" && <span key={p.bet} className="pk-bet fx-pop"><Chip color={chip} />{fmt(p.bet)}</span>}
    </div>
  );
}

const Lock = () => (
  <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><rect x="3" y="7" width="10" height="7" rx="1.5" /><path d="M5 7V5a3 3 0 0 1 6 0v2" /></svg>
);

function Board({ state }: { state: LobbyView }) {
  const q = state.question;
  if (!q) return null;
  return (
    <section className="pk-board">
      <h1 key={q.text} className="pk-question fx-pop"><span aria-hidden>♣{"\uFE0E"}</span>{q.text}<span aria-hidden>♣{"\uFE0E"}</span></h1>
      <h2 className="pk-heading pk-display">♠{"\uFE0E"} Hinweise & Antwort ♠{"\uFE0E"}</h2>
      <Hint suit="♦" label="Hinweis 1" text={q.hints[0]} />
      <Hint suit="♠" label="Hinweis 2" text={q.hints[1]} className="pk-dark" />
      <Hint suit="♥" label="Richtige Antwort" text={q.answer === undefined ? undefined : withUnit(q, q.answer)} className="pk-solution" />
      <Ticker state={state} />
    </section>
  );
}

function Hint({ suit, label, text, className = "" }: { suit: string; label: string; text?: string; className?: string }) {
  return (
    <div className={`pk-hint ${className} ${text ? "pk-open" : ""}`} aria-live="polite">
      {text ? <><span className="pk-hint-label">{label}</span><span className="pk-hint-text">{text}</span></> : <span className="pk-hint-lock"><Lock /> {label}</span>}
      <span className="pk-suit" aria-hidden>{suit}{"\uFE0E"}</span>
    </div>
  );
}

/** Last move at the table */
function Ticker({ state }: { state: LobbyView }) {
  const { last } = state;
  const mover = playerOf(state, last?.player);
  const inRound = state.players.filter((p) => !p.out);
  let title = "Alle Antworten sind drin", text = "Die Einsätze bitte!", amount: number | undefined, avatar: string | undefined;
  if (state.phase === "answer") {
    title = "Alle schätzen";
    text = `${inRound.filter((p) => p.answered).length} von ${inRound.length} eingeloggt`;
  } else if (state.phase === "bet" && !state.turn) {
    title = "Keine Einsätze mehr möglich";
    text = "All-in! Es wird aufgedeckt…";
  } else if (last && mover) {
    title = mover.name;
    text = ACTIONS[last.action];
    avatar = mover.avatar;
    if (last.action !== "fold" && last.action !== "check") amount = last.amount;
  }
  return (
    <div key={`${title}|${text}|${amount}|${state.turn}`} className="pk-ticker fx-enter">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {avatar && <img src={avatar} alt="" />}
      <span><small>{title}</small><b className="pk-display">{text}</b></span>
      {amount !== undefined && <strong className="pk-amount">{fmt(amount)}</strong>}
    </div>
  );
}
