"use client";

import Link from "next/link";
import Boombox from "../activity/Boombox";
import { Banner, Panel } from "../ui";
import EndView from "./End";
import Lobby from "./Lobby";
import Moral from "./Moral";
import Slider from "./Slider";
import { useThisOrThat } from "./useThisOrThat";
import { useThisOrThatSounds } from "./useThisOrThatSounds";
import "./thisorthat.css";

export default function ThisOrThatGame({ code }: { code: string }) {
  const { state, connection, notice, send, now } = useThisOrThat(code);
  useThisOrThatSounds(state, now);

  if (connection.kind === "closed") {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <Panel title={connection.title}>
          <p>{connection.text}</p>
          <Link href="/game/thisorthat" className="mt-4 inline-block font-semibold text-show-gold hover:text-white">Zur Lobby-Auswahl →</Link>
        </Panel>
      </div>
    );
  }
  if (!state) return <div className="flex flex-1 items-center justify-center text-show-muted">Verbinde mit Lobby {code}…</div>;

  const Round = state.category === "slider" ? Slider : Moral;
  return (
    <div className="tt-root flex flex-1 flex-col">
      {connection.kind === "reconnecting" && <Banner className="bg-show-coral text-show-bg">Verbindung verloren, verbinde neu…</Banner>}
      {notice && <Banner className="bg-show-gold text-show-bg">{notice}</Banner>}
      <Boombox />
      {state.phase === "lobby" && <Lobby state={state} send={send} />}
      {state.phase === "end" && <EndView state={state} send={send} />}
      {state.question && <Round key={state.question.id} state={state} send={send} now={now} />}
    </div>
  );
}
