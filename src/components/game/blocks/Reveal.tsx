"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "../ui";
import { emitFx } from "../fx";
import { Avatar } from "../activity/Avatar";
import { TEAMS } from "../activity/types";
import { playSfx } from "../activity/sound";
import BlockIcon, { PixelBlock } from "./BlockIcon";
import { BLOCK, myGroup, playerOf, type ClientMessage, type Group, type LobbyView } from "./types";

const COUNTDOWN = 3;
const BEAT = 650;
/** Cards sharpen in random jumps until here, then hold blurry for the suspense, then all turn sharp together */
const UNVEIL = 6000;
const HOLD = 1500;
const CAP = 0.72;
const SIZE = 96;

/** Same random numbers on every client, from the round and the player */
function seeded(key: string) {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Unveil = { effect: "pixel" | "blur"; steps: { at: number; p: number }[] };

function unveilPlan(key: string): Unveil {
  const rnd = seeded(key);
  const n = 4 + Math.floor(rnd() * 5);
  const at = Array.from({ length: n }, () => 200 + rnd() * (UNVEIL - 400)).sort((a, b) => a - b);
  const p = Array.from({ length: n }, () => 0.05 + rnd() * (CAP - 0.05)).sort((a, b) => a - b);
  return { effect: rnd() < 0.5 ? "pixel" : "blur", steps: at.map((t, i) => ({ at: t, p: p[i] })) };
}

const progress = (plan: Unveil, t: number) => plan.steps.reduce((p, s) => (s.at <= t ? s.p : p), 0);

type Step = { kind: "count"; n: number } | { kind: "unveil" } | { kind: "done" };

export default function RevealView({ state, send }: { state: LobbyView; send: (m: ClientMessage) => void }) {
  const group = myGroup(state);
  const playedNow = group && group.played === state.round && group.rounds;
  const [done, setDone] = useState(!playedNow);
  const isHost = state.you === state.host;
  const over = state.groups.every((g) => g.matched) || state.round >= state.maxRounds;
  const others = state.groups.filter((g) => g !== group && g.played === state.round);

  return (
    <div className="flex flex-1 flex-col items-center gap-8">
      {playedNow ? <Cards state={state} group={group} onDone={() => setDone(true)} /> : (
        <div className="flex flex-col items-center gap-3 pt-10 text-center">
          <p className="text-sm font-bold tracking-[0.2em] text-show-green">IHR HABT IN RUNDE {group?.matched} GEMATCHT</p>
          <h1 className="font-unbounded text-3xl font-extrabold">Die anderen decken auf…</h1>
        </div>
      )}
      {done && (
        <div className="fx-enter flex flex-col items-center gap-5">
          {others.map((g) => {
            const team = TEAMS[g.team ?? 0];
            return (
              <p key={g.team} className="rounded-full border border-white/10 bg-show-panel/90 px-5 py-2.5 text-[15px] backdrop-blur-sm">
                Team <b style={{ color: team.light }}>{team.name}</b>: {g.matched === state.round ? <b className="text-show-green">Match in Runde {g.matched}!</b> : "noch kein Match"}
              </p>
            );
          })}
          {isHost ? (
            <Button variant="gold" onClick={() => send({ t: "next" })} className="rounded-2xl px-12 py-4 font-unbounded text-lg">{over ? "Zum Ergebnis" : "Nächste Runde"}</Button>
          ) : <p className="text-show-muted">Warte auf den Host…</p>}
        </div>
      )}
    </div>
  );
}

function Cards({ state, group, onDone }: { state: LobbyView; group: Group; onDone: () => void }) {
  const picks = useMemo(() => group.rounds![state.round - 1] ?? {}, [group, state.round]);
  const plans = useMemo(() => Object.fromEntries(group.players.map((id) => [id, unveilPlan(`${state.code}:${state.round}:${id}`)])), [group.players, state.code, state.round]);
  const counts = useMemo(() => {
    const c = new Map<string, number>();
    Object.values(picks).forEach((b) => c.set(b, (c.get(b) ?? 0) + 1));
    return c;
  }, [picks]);
  const matched = group.matched === state.round;
  const [step, setStep] = useState<Step>({ kind: "count", n: COUNTDOWN });
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (step.kind === "count") {
      playSfx("click");
      const id = setTimeout(() => setStep(step.n > 1 ? { kind: "count", n: step.n - 1 } : { kind: "unveil" }), BEAT);
      return () => clearTimeout(id);
    }
    if (step.kind === "unveil") {
      playSfx("select");
      const start = performance.now();
      const tick = setInterval(() => setElapsed(performance.now() - start), 80);
      const end = setTimeout(() => {
        clearInterval(tick);
        setStep({ kind: "done" });
        if (matched) {
          playSfx("correct");
          playSfx("finish");
          emitFx("ok");
        } else {
          playSfx("wrong");
          emitFx("skip");
        }
      }, UNVEIL + HOLD);
      return () => { clearInterval(tick); clearTimeout(end); };
    }
    onDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const finished = step.kind === "done";
  const hold = step.kind === "unveil" && elapsed >= UNVEIL;
  let headline: string;
  if (step.kind === "count") headline = `${step.n}`;
  else if (finished) headline = matched ? "MATCH!" : "Kein Match";
  else if (hold) headline = "Und…";
  else headline = "Erkennt ihr was?";

  return (
    <>
      <div className="flex flex-col items-center gap-2 text-center">
        <p className="text-sm font-bold tracking-[0.2em] text-show-gold">RUNDE {state.round} VON {state.maxRounds}</p>
        <h1
          key={headline}
          className={`font-unbounded font-extrabold ${step.kind === "count" ? "fx-count text-7xl text-show-gold" : "fx-pop text-4xl md:text-5xl"} ${finished ? (matched ? "text-show-green" : "fx-shake text-show-coral") : ""}`}
        >
          {headline}
        </h1>
      </div>
      <div className="flex flex-wrap justify-center gap-5">
        {group.players.map((id, i) => {
          const p = playerOf(state, id);
          const pick = picks[id];
          const block = pick ? BLOCK.get(pick) : undefined;
          const plan = plans[id];
          const sharp = finished ? 1 : step.kind === "unveil" ? progress(plan, elapsed) : 0;
          const shared = pick && (counts.get(pick) ?? 0) > 1;
          const ring = !finished ? "" : matched ? "shadow-[0_0_0_3px_#2fd47f,0_0_40px_rgba(47,212,127,.5)]" : shared ? "shadow-[0_0_0_3px_#ffc83d]" : "shadow-[0_0_0_3px_#ff5a6e]";
          return (
            <div key={id} className="flex flex-col items-center gap-2">
              {p && <Avatar player={p} size={40} />}
              <span className="max-w-[150px] truncate text-sm font-semibold">{p?.name}</span>
              <div className={`flip-card h-[190px] w-[150px] ${step.kind !== "count" ? "flipped" : "fx-wiggle"} ${hold ? "fx-suspense" : ""}`} style={{ animationDelay: `${i * -0.13}s` }}>
                <div className="flip-inner h-full w-full">
                  <div className="flip-face grid place-items-center rounded-3xl border-2 border-white/15 bg-gradient-to-br from-show-high to-show-raised font-unbounded text-6xl font-extrabold text-show-gold/80">?</div>
                  <div className={`flip-face flip-back flex flex-col items-center justify-center gap-3 rounded-3xl bg-show-panel p-3 text-center transition-shadow duration-500 ${ring}`}>
                    <div className="grid h-[96px] w-[96px] place-items-center overflow-hidden rounded-xl">
                      {!block ? <span className="text-5xl">⌛</span> : sharp >= 1 ? <BlockIcon id={block.id} size={SIZE} className={finished ? "fx-pop" : ""} /> : plan.effect === "pixel" ? (
                        <PixelBlock id={block.id} size={SIZE} res={Math.max(2, Math.round(2 ** (1 + 4 * sharp)))} />
                      ) : (
                        <BlockIcon id={block.id} size={SIZE} style={{ filter: `blur(${(26 * (1 - sharp) ** 1.4).toFixed(1)}px)`, transition: "filter .45s ease-out", transform: "scale(1.08)" }} />
                      )}
                    </div>
                    <span className="line-clamp-2 text-sm font-bold">{finished ? (block ? block.de : "Keine Wahl") : "???"}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
