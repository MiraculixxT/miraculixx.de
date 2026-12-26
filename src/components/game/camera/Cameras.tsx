"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Banner } from "../ui";
import type { CameraLink } from "../useGameSocket";
import { CameraMesh } from "./mesh";

type CameraState = { you: string; streams: Record<string, MediaStream>; on: boolean; starting: boolean; start: () => Promise<boolean> };
const Context = createContext<CameraState>({ you: "", streams: {}, on: false, starting: false, start: async () => false });
export const useCameras = () => useContext(Context);

const PROBLEMS: Record<string, string> = {
  NotAllowedError: "Kein Kamerazugriff, erlaube ihn im Browser und im System",
  NotFoundError: "Keine Kamera gefunden",
  NotReadableError: "Die Kamera wird schon von einem anderen Programm benutzt",
};

/** Shares the player cameras of a lobby with every <Cam> inside and shows the on/off button */
export function Cameras({ link, you, players, children }: { link: CameraLink; you: string; players: { id: string; online: boolean }[]; children: ReactNode }) {
  const { joins, signal, listen } = link;
  const [streams, setStreams] = useState<Record<string, MediaStream>>({});
  const [starting, setStarting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [mesh] = useState(() => new CameraMesh(signal, (id, stream) => setStreams((prev) => {
    if (prev[id] === (stream ?? undefined)) return prev;
    const next = { ...prev };
    if (stream) next[id] = stream;
    else delete next[id];
    return next;
  }), you));
  const on = !!streams[you];

  useEffect(() => mesh.setPlayers(players.filter((p) => p.online && p.id !== you).map((p) => p.id)), [mesh, players, you]);
  useEffect(() => listen((from, data) => mesh.receive(from, data)), [mesh, listen]);
  useEffect(() => { mesh.join(); }, [mesh, joins]);
  useEffect(() => () => mesh.close(), [mesh]);

  useEffect(() => {
    if (!problem) return;
    const id = setTimeout(() => setProblem(null), 5000);
    return () => clearTimeout(id);
  }, [problem]);

  /** False when the camera is missing or blocked, the player is told why */
  const start = async () => {
    setStarting(true);
    try {
      await mesh.start();
      return true;
    } catch (e) {
      setProblem(PROBLEMS[(e as Error).name] ?? "Die Kamera lässt sich nicht starten");
      return false;
    } finally {
      setStarting(false);
    }
  };

  return (
    <Context.Provider value={{ you, streams, on, starting, start }}>
      {children}
      {problem && <Banner className="bg-show-coral text-show-bg">{problem}</Banner>}
      <button
        type="button"
        onClick={() => (on ? mesh.stop() : start())}
        disabled={starting}
        aria-pressed={on}
        aria-label="Kamera"
        title={on ? "Kamera ausschalten" : "Kamera einschalten"}
        className={`fixed bottom-[88px] left-4 z-30 grid h-11 w-[84px] place-items-center rounded-xl border-2 transition enabled:hover:-translate-y-0.5 disabled:opacity-50 ${on ? "border-show-green bg-show-green text-show-bg" : "border-[#33377a] bg-[#24275c] text-show-text opacity-70 hover:opacity-100"}`}
      >
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="2" y="6" width="13" height="12" rx="2.5" /><path d="M15 11l7-4v10l-7-4" />{!on && <path d="M3 3l18 18" />}
        </svg>
      </button>
    </Context.Provider>
  );
}

/** Fills the box with the player's camera, without one it shows the children (avatar). [contain] never crops the picture */
export function Cam({ id, contain, children }: { id: string; contain?: boolean; children: ReactNode }) {
  const { you, streams } = useContext(Context);
  const stream = streams[id];
  if (!stream) return children;
  return (
    <video
      ref={(el) => { if (el && el.srcObject !== stream) el.srcObject = stream; }}
      autoPlay
      muted
      playsInline
      className={`absolute inset-0 h-full w-full ${contain ? "object-contain" : "object-cover"} ${id === you ? "-scale-x-100" : ""}`}
    />
  );
}
