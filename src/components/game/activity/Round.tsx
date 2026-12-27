"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Button, Logo } from "../ui";
import { useFxGlow } from "../fx";
import { useCameras } from "../camera/Cameras";
import DrawBoard from "./DrawBoard";
import MimeStage from "./MimeStage";
import { Plate } from "./Plate";
import { TEAMS, points, signed, type ClientMessage, type LobbyView, type Player, type Task, type Turn } from "./types";
import type { DrawFeed } from "./useActivity";

export type RoundProps = {
  state: LobbyView;
  avatars: Record<string, string>;
  send: (m: ClientMessage) => void;
  feed: DrawFeed;
  now: () => number;
};

const TASK_LABEL: Record<Task, string> = { draw: "Zeichnen", explain: "Erklären", mime: "Pantomime" };
const VERB: Record<Task, string> = { draw: "zeichnet", explain: "erklärt", mime: "spielt Pantomime" };

export function useSecondsLeft(endsAt: number | undefined, now: () => number) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!endsAt) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((endsAt - now()) / 1000)));
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [endsAt, now]);
  return endsAt ? left : null;
}

export function GameHeader({ state, now }: { state: LobbyView; now: () => number }) {
  const left = useSecondsLeft(state.phase === "turn" ? state.turn?.endsAt : undefined, now);
  const ffa = state.settings.mode === "ffa";
  const pct = left === null ? 0 : (left / state.settings.seconds) * 100;
  const glow = useFxGlow();
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <Logo />
      <div ref={glow} className="flex max-w-full items-center rounded-[38px] border border-white/10 bg-show-panel/90 p-1.5 backdrop-blur-sm">
        {!ffa && <Score team={0} value={state.scores[0]} />}
        <div className={`timer-ring grid h-16 w-16 shrink-0 place-items-center rounded-full ${left !== null && left <= 10 && left > 0 ? "fx-urgent" : ""}`} style={{ "--p": pct } as CSSProperties}>
          <div className={`grid h-[52px] w-[52px] place-items-center rounded-full bg-show-bg font-unbounded text-[15px] font-bold ${left !== null && left <= 10 ? "text-show-coral" : ""}`}>
            {left === null ? "VS" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}
          </div>
        </div>
        {ffa ? (
          <div className="flex min-w-0 flex-wrap gap-x-5 gap-y-1 px-4 md:px-5">
            {state.players.map((p) => (
              <span key={p.id} className="flex min-w-0 items-center gap-2" style={{ color: p.color }}>
                <span className="max-w-32 truncate text-sm font-semibold">{p.name}</span>
                <span key={p.score} className="fx-bump font-unbounded text-2xl font-extrabold">{p.score}</span>
              </span>
            ))}
          </div>
        ) : <Score team={1} value={state.scores[1]} />}
      </div>
      <span className="text-sm text-show-muted">{state.phase === "end" ? "Finale" : `Zug ${state.turnNumber} von ${state.totalTurns}`}</span>
    </header>
  );
}

function Score({ team, value }: { team: number; value: number }) {
  const t = TEAMS[team];
  const label = <span className="text-sm font-semibold" style={{ color: t.light }}>{t.name}</span>;
  const score = <span key={value} className="fx-bump font-unbounded text-2xl font-extrabold" style={{ color: t.color }}>{value}</span>;
  return <div className="flex items-center gap-3 px-4 md:px-5">{team === 0 ? <>{label}{score}</> : <>{score}{label}</>}</div>;
}

function context(state: LobbyView) {
  const turn = state.turn!;
  const active = state.players.find((p) => p.id === turn.player)!;
  const me = state.players.find((p) => p.id === state.you)!;
  const ffa = state.settings.mode === "ffa";
  return { turn, active, me, ffa, isActive: me.id === active.id, isHost: state.you === state.host, guessers: state.players.filter((p) => (ffa || p.team === turn.team) && p.id !== active.id) };
}

const Name = ({ player }: { player: Player }) => <b style={{ color: player.color }}>{player.name}</b>;

export function ChooseView({ state, avatars, send }: RoundProps) {
  const { active, ffa, isActive, isHost } = context(state);
  const options = (Object.keys(TASK_LABEL) as Task[]).filter((t) => active[t] > 0);
  const camera = useCameras();
  const [noCamera, setNoCamera] = useState(false);

  // Pantomime first turns the camera on, the timer starts with the next click. Without a working one it can still be played
  const choose = async (task: Task) => {
    if (task !== "mime" || camera.on || noCamera) return send({ t: "choose", task });
    if (!(await camera.start())) setNoCamera(true);
  };
  const hint = (task: Task) => (task !== "mime" || camera.on ? `noch ${active[task]}× übrig` : noCamera ? "ohne Kamera spielen" : "erst Kamera einschalten");

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
      <div className="fx-float mb-3"><Plate player={active} drawing={avatars[active.id]} size={20} /></div>
      {!ffa && <p className="text-sm font-bold tracking-[0.2em]" style={{ color: TEAMS[state.turn!.team].light }}>TEAM {TEAMS[state.turn!.team].name.toUpperCase()}</p>}
      {isActive ? (
        <>
          <h1 className="font-unbounded text-3xl font-extrabold md:text-5xl">Du bist dran!</h1>
          <p className="text-show-muted">{options.length > 1 ? "Welche Aufgabe spielst du jetzt?" : "Der Timer startet mit deinem Klick."}</p>
          <div className="flex flex-wrap justify-center gap-4">
            {options.map((t) => (
              <button key={t} type="button" disabled={camera.starting} onClick={() => choose(t)} className="fx-pop w-56 rounded-3xl bg-show-gold px-6 py-6 text-show-bg transition hover:-translate-y-1 hover:shadow-[0_14px_40px_rgba(255,200,61,.35)] hover:brightness-110 active:scale-[.97]">
                <span className="block font-unbounded text-xl font-extrabold">{TASK_LABEL[t]}</span>
                <span className="mt-1 block text-sm font-semibold">{hint(t)}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <h1 className="font-unbounded text-3xl font-extrabold md:text-5xl"><Name player={active} /> ist dran</h1>
          <p className="text-show-muted">{active.online ? "Wählt gerade eine Aufgabe…" : "Ist gerade offline."}</p>
        </>
      )}
      {isHost && !isActive && <Button variant="ghost" onClick={() => send({ t: "next" })}>Zug überspringen</Button>}
    </div>
  );
}

export function TurnView({ state, avatars, send, feed }: RoundProps) {
  const { turn, active, me, ffa, isActive, guessers } = context(state);
  const listenGlow = useFxGlow();
  const watchers = TEAMS[1 - turn.team].name;
  const info = (
    <p className="text-[15px] text-show-muted">
      <Name player={active} /> {VERB[turn.task!]} · {guessers.map((g, i) => <span key={g.id}>{i > 0 && ", "}<Name player={g} /></span>)} {guessers.length === 1 ? "rät" : "raten"} {ffa ? "um die Wette" : `· Team ${watchers} sieht das Wort`}
    </p>
  );
  const skip = <Button onClick={() => send({ t: "result", ok: false })} className="rounded-2xl py-5 text-base font-bold">Skip <span className="text-[#ff8a9a]">−1</span></Button>;
  const actions = isActive && (ffa ? (
    <div className="flex flex-col gap-3">
      <h2 className="font-unbounded text-sm font-bold">Wer hat es zuerst erraten?</h2>
      <div className="grid grid-cols-2 gap-3">
        {guessers.map((g) => (
          <Button key={g.id} onClick={() => send({ t: "result", ok: true, player: g.id })} className="truncate rounded-2xl py-5 text-base font-bold !text-show-bg hover:brightness-110" style={{ background: g.color }}>{g.name}</Button>
        ))}
      </div>
      {skip}
    </div>
  ) : (
    <div className="grid grid-cols-2 gap-3">
      {skip}
      <Button variant="green" onClick={() => send({ t: "result", ok: true })} className="rounded-2xl py-5 text-base font-bold">Richtig +2</Button>
    </div>
  ));

  if (turn.task !== "explain") {
    return (
      <div className="flex flex-1 flex-wrap gap-6">
        <div className="flex min-w-0 flex-[999_1_620px] flex-col gap-3">
          {info}
          {turn.task === "draw" ? <DrawBoard feed={feed} editable={isActive} /> : <MimeStage player={active} drawing={avatars[active.id]} isActive={isActive} />}
        </div>
        <aside className="flex flex-[1_1_280px] flex-col gap-4">
          <WordCard turn={turn} guessing={ffa || me.team === turn.team} isActive={isActive} />
          {actions}
          <Results state={state} />
        </aside>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center gap-6">
      {info}
      <div className="flex flex-wrap items-center justify-center gap-8">
        {turn.word ? <TabuCard turn={turn} isActive={isActive} /> : (
          <div ref={listenGlow} className="flex w-[420px] max-w-full flex-col items-center gap-5 rounded-[28px] border border-white/10 bg-show-panel/90 p-6 text-center backdrop-blur-sm">
            <div className="fx-float mb-2"><Plate player={active} drawing={avatars[active.id]} size={20} /></div>
            <p className="font-unbounded text-2xl font-extrabold">Hör gut zu!</p>
            <p className="text-show-muted">{active.name} erklärt dir einen Begriff, ohne die Tabu-Wörter zu sagen.</p>
          </div>
        )}
        <div className="flex w-[280px] max-w-full flex-col gap-4">
          {actions}
          <Results state={state} />
        </div>
      </div>
    </div>
  );
}

function WordCard({ turn, guessing, isActive }: { turn: Turn; guessing: boolean; isActive: boolean }) {
  const glow = useFxGlow();
  if (!turn.word) {
    return (
      <div ref={glow} className="rounded-3xl border border-white/10 bg-show-panel/90 p-6 text-center backdrop-blur-sm">
        <div className="text-xs font-bold tracking-[0.15em] text-show-gold">{guessing ? "RATE DEN BEGRIFF" : "ZUSCHAUEN"}</div>
        <div className="mt-2 font-unbounded text-2xl font-extrabold">Was ist das?</div>
      </div>
    );
  }
  return (
    <div ref={glow} className="rounded-3xl bg-show-gold p-6 text-center text-show-bg">
      <div className="text-xs font-bold tracking-[0.15em]">{isActive ? "DEIN BEGRIFF" : "BEGRIFF · NUR GEGNER SEHEN IHN"}</div>
      <div key={turn.word} className="fx-pop mt-2 break-words font-unbounded text-3xl font-extrabold">{turn.word}</div>
    </div>
  );
}

function TabuCard({ turn, isActive }: { turn: Turn; isActive: boolean }) {
  const glow = useFxGlow();
  return (
    <div ref={glow} className="w-[420px] max-w-full overflow-hidden rounded-[28px] bg-white text-show-bg shadow-[0_24px_60px_rgba(0,0,0,.35)]">
      <div className="px-6 py-7 text-center text-white" style={{ background: TEAMS[turn.team].color }}>
        <div className="text-xs font-bold tracking-[0.2em] opacity-90">{isActive ? "ERKLÄRE" : "WIRD ERKLÄRT"}</div>
        <div key={turn.word} className="fx-pop mt-1.5 break-words font-unbounded text-3xl font-extrabold">{turn.word}</div>
      </div>
      <div key={turn.word} className="fx-enter px-7 pb-6 pt-5">
        <div className="mb-2 text-xs font-bold tracking-[0.2em] text-[#d61f45]">TABU</div>
        {turn.tabu?.map((w) => <div key={w} className="border-t border-[#ececf6] py-2.5 text-xl font-semibold">{w}</div>)}
      </div>
    </div>
  );
}

function Results({ state }: { state: LobbyView }) {
  const { turn, active, ffa } = context(state);
  const sum = points(turn.results);
  const guesser = (id: string) => state.players.find((p) => p.id === id)?.name;
  const glow = useFxGlow();
  return (
    <div ref={glow} className="rounded-3xl border border-white/10 bg-show-panel/90 px-5 py-4 backdrop-blur-sm">
      <div className="flex justify-between gap-3">
        <h2 className="shrink-0 font-unbounded text-sm font-bold">Dieser Zug</h2>
        <span className={`min-w-0 truncate font-unbounded text-sm ${sum >= 0 ? "text-show-green" : "text-[#ff8a9a]"}`}>{ffa && `${active.name} `}{signed(sum)}</span>
      </div>
      {turn.results.length === 0 && <p className="pt-3 text-sm text-show-muted">Noch keine Begriffe</p>}
      <ul>
        {turn.results.map((r, i) => (
          <li key={i} className="fx-pop flex justify-between gap-3 border-t border-white/10 py-2 text-[15px] first:mt-2">
            <span>{r.word}</span>
            <span className={`font-bold ${r.ok ? "text-show-green" : "text-[#ff8a9a]"}`}>{r.player ? <>{guesser(r.player)} +1</> : r.ok ? "+2" : "−1"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ReviewView({ state, send }: RoundProps) {
  const { turn, active, ffa, isHost, guessers } = context(state);
  const sum = points(turn.results);
  const team = TEAMS[turn.team];
  return (
    <div className="flex flex-1 flex-col items-center gap-6">
      <div className="text-center">
        <p className="text-sm font-bold tracking-[0.2em] text-show-gold">ZUG {state.turnNumber} · {active.name.toUpperCase()} · {TASK_LABEL[turn.task ?? "draw"].toUpperCase()}</p>
        <h1 className="mt-2 font-unbounded text-3xl font-extrabold md:text-4xl">{signed(sum)} Punkte für {ffa ? <Name player={active} /> : <span style={{ color: team.color }}>{team.name}</span>}</h1>
      </div>
      <div className="w-full max-w-2xl rounded-3xl border border-white/10 bg-show-panel/90 px-5 py-2 backdrop-blur-sm">
        {turn.results.length === 0 && <p className="py-5 text-center text-show-muted">Keine Begriffe in diesem Zug.</p>}
        {turn.results.map((r, i) => (
          <div key={i} className="fx-enter flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/10 py-3 last:border-b-0" style={{ animationDelay: `${i * 70}ms` }}>
            <span className="flex-1 text-lg font-semibold">{r.word}</span>
            <div className="flex flex-wrap rounded-xl bg-show-bg p-1">
              {ffa ? guessers.map((g) => (
                <Toggle key={g.id} on={r.player === g.id} disabled={!isHost} onClick={() => send({ t: "review", index: i, ok: true, player: g.id })} className="bg-show-green">{g.name} +1</Toggle>
              )) : <Toggle on={r.ok} disabled={!isHost} onClick={() => send({ t: "review", index: i, ok: true })} className="bg-show-green">Richtig +2</Toggle>}
              <Toggle on={!r.ok} disabled={!isHost} onClick={() => send({ t: "review", index: i, ok: false })} className="bg-show-coral">Skip −1</Toggle>
            </div>
          </div>
        ))}
        <p className="py-3 text-sm text-show-muted">{isHost ? ffa ? "Fehler? Wähle, wer es zuerst erraten hat, bevor es weitergeht." : "Fehler? Tausche Richtig und Skip, bevor es weitergeht." : "Der Host kann Fehler noch korrigieren."}</p>
      </div>
      {isHost ? (
        <Button variant="gold" onClick={() => send({ t: "next" })} className="rounded-2xl px-12 py-4 font-unbounded text-lg">
          {state.turnNumber >= state.totalTurns ? "Zum Finale" : "Nächster Zug"}
        </Button>
      ) : <p className="text-show-muted">Warte auf den Host…</p>}
    </div>
  );
}

function Toggle({ on, disabled, onClick, className, children }: { on: boolean; disabled: boolean; onClick: () => void; className: string; children: ReactNode }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`rounded-lg px-3.5 py-2.5 text-sm font-bold transition disabled:cursor-default ${on ? `${className} text-show-bg` : "text-show-muted enabled:hover:text-show-text"}`}>
      {children}
    </button>
  );
}

export function EndView({ state, avatars, send }: RoundProps) {
  const [a, b] = state.scores;
  const winner = a === b ? null : a > b ? 0 : 1;
  const ffa = state.settings.mode === "ffa";
  const ranking = [...state.players].sort((x, y) => y.score - x.score);
  const best = ranking.filter((p) => p.score === ranking[0].score);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 text-center">
      <p className="text-sm font-bold tracking-[0.2em] text-show-gold">FINALE</p>
      <h1 className="fx-pop font-unbounded text-4xl font-extrabold md:text-6xl">
        {ffa ? (best.length > 1 ? "Unentschieden!" : <><Name player={best[0]} /> gewinnt!</>) : winner === null ? "Unentschieden!" : <>Team <span style={{ color: TEAMS[winner].color }}>{TEAMS[winner].name}</span> gewinnt!</>}
      </h1>
      <div className="flex flex-wrap justify-center gap-5">
        {ffa ? ranking.map((p, i) => (
          <div key={p.id} className={`fx-enter flex flex-col items-center gap-4 rounded-3xl border bg-show-panel/90 px-8 py-6 backdrop-blur-sm ${best.includes(p) ? "fx-winner border-show-gold" : "border-white/10"}`} style={{ animationDelay: `${300 + i * 150}ms` }}>
            <span className="font-unbounded text-5xl font-extrabold" style={{ color: p.color }}>{p.score}</span>
            <Plate player={p} drawing={avatars[p.id]} size={13} />
          </div>
        )) : TEAMS.map((t, i) => (
          <div key={t.name} className={`fx-enter flex flex-col items-center gap-4 rounded-3xl border bg-show-panel/90 px-8 py-6 backdrop-blur-sm ${winner === i ? "fx-winner border-show-gold" : "border-white/10"}`} style={{ animationDelay: `${300 + i * 150}ms` }}>
            <span className="font-unbounded text-5xl font-extrabold" style={{ color: t.color }}>{state.scores[i]}</span>
            <span className="font-semibold" style={{ color: t.light }}>Team {t.name}</span>
            <div className="flex max-w-[480px] flex-wrap justify-center gap-x-3 gap-y-4 pb-2">
              {state.players.filter((p) => p.team === i).map((p) => <Plate key={p.id} player={p} drawing={avatars[p.id]} size={10} />)}
            </div>
          </div>
        ))}
      </div>
      {state.you === state.host ? (
        <Button variant="gold" onClick={() => send({ t: "reset" })} className="rounded-2xl px-10 py-4 font-unbounded text-base">Zurück in die Lobby</Button>
      ) : <p className="text-show-muted">Der Host kann eine neue Runde starten.</p>}
    </div>
  );
}
