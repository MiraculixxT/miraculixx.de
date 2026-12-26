"use client";

import Link from "next/link";
import { Banner, Panel } from "../ui";
import Boombox from "../activity/Boombox";
import { Cameras } from "../camera/Cameras";
import Lobby from "./Lobby";
import Camp from "./Camp";
import { useWhoami } from "./useWhoami";
import { useWhoamiSounds } from "./useWhoamiSounds";

export default function WhoamiGame({ code }: { code: string }) {
  const { state, connection, notice, send, now, cameras } = useWhoami(code);
  useWhoamiSounds(state, now);

  if (connection.kind === "closed") {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <Panel title={connection.title}>
          <p>{connection.text}</p>
          <Link href="/game/whoami" className="mt-4 inline-block font-semibold text-show-gold hover:text-white">Zur Lobby-Auswahl →</Link>
        </Panel>
      </div>
    );
  }
  if (!state) return <div className="flex flex-1 items-center justify-center text-show-muted">Verbinde mit Lobby {code}…</div>;

  return (
    <Cameras link={cameras} you={state.you} players={state.players}>
      {connection.kind === "reconnecting" && <Banner className="bg-show-coral text-show-bg">Verbindung verloren, verbinde neu…</Banner>}
      {notice && <Banner className="bg-show-gold text-show-bg">{notice}</Banner>}
      <Boombox />
      {state.phase === "lobby" ? <Lobby state={state} send={send} /> : <Camp key={state.round} state={state} send={send} now={now} />}
    </Cameras>
  );
}
