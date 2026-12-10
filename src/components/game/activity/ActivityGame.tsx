"use client";

import Link from "next/link";
import { Panel } from "../ui";
import Lobby from "./Lobby";
import { ChooseView, EndView, GameHeader, ReviewView, TurnView, type RoundProps } from "./Round";
import Boombox from "./Boombox";
import { useActivity } from "./useActivity";
import { useGameSounds } from "./useGameSounds";

export default function ActivityGame({ code }: { code: string }) {
  const { state, avatars, connection, notice, send, feed, now } = useActivity(code);
  useGameSounds(state, now);

  if (connection.kind === "closed") {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <Panel title={connection.title}>
          <p>{connection.text}</p>
          <Link href="/game/activity" className="mt-4 inline-block font-semibold text-show-gold hover:text-white">Zur Lobby-Auswahl →</Link>
        </Panel>
      </div>
    );
  }
  if (!state) return <div className="flex flex-1 items-center justify-center text-show-muted">Verbinde mit Lobby {code}…</div>;

  const props: RoundProps = { state, avatars, send, feed, now };
  return (
    <>
      {connection.kind === "reconnecting" && <Banner className="bg-show-coral text-show-bg">Verbindung verloren, verbinde neu…</Banner>}
      {notice && <Banner className="bg-show-gold text-show-bg">{notice}</Banner>}
      <Boombox />
      {state.phase === "lobby" ? <Lobby state={state} avatars={avatars} send={send} /> : (
        <main className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-6 px-5 py-6 md:px-10">
          <GameHeader state={state} now={now} />
          <div key={`${state.phase}-${state.turnNumber}`} className="fx-enter flex flex-1 flex-col">
            {state.phase === "choose" && <ChooseView {...props} />}
            {state.phase === "turn" && <TurnView {...props} />}
            {state.phase === "review" && <ReviewView {...props} />}
            {state.phase === "end" && <EndView {...props} />}
          </div>
        </main>
      )}
    </>
  );
}

function Banner({ className, children }: { className: string; children: string }) {
  return <div role="status" className={`fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-bold shadow-lg ${className}`}>{children}</div>;
}
