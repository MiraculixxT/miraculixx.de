"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { API_URL } from "@/app/config";
import { gameToken } from "./api";
import type { SendSignal } from "./camera/mesh";

export type Connection =
  | { kind: "connecting" }
  | { kind: "open" }
  | { kind: "reconnecting" }
  | { kind: "closed"; title: string; text: string };

type OnSignal = (from: string, data: Parameters<SendSignal>[1]) => void;
/** joins counts every (re)connect to the lobby */
export type CameraLink = { joins: number; signal: SendSignal; listen: (fn: OnSignal) => () => void };

const CLOSED: Record<number, { title: string; text: string }> = {
  4003: { title: "Kein Zugang", text: "Dein Account steht nicht auf der Gästeliste." },
  4004: { title: "Lobby nicht gefunden", text: "Der Code ist falsch oder die Lobby wurde geschlossen." },
};

const login = () => { window.location.href = `/auth/login?state=${encodeURIComponent(window.location.pathname)}`; };

/**
 * Lobby WebSocket of /game/<game>: sends the login token as first frame, reconnects, turns error frames into a short
 * notice and tracks the server clock from state frames
 */
export function useGameSocket<In extends { t: string }, Out>(game: string, code: string, onMessage: (msg: In) => void) {
  const [connection, setConnection] = useState<Connection>({ kind: "connecting" });
  const [notice, setNotice] = useState<string | null>(null);
  const socket = useRef<WebSocket | null>(null);
  const offset = useRef(0);
  const [joins, setJoins] = useState(0);
  const onSignal = useRef<OnSignal | null>(null);
  const handler = useRef(onMessage);
  useLayoutEffect(() => { handler.current = onMessage; });

  const send = useCallback((msg: Out) => {
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify(msg));
  }, []);

  useEffect(() => {
    let alive = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let joined = false;

    const receive = (msg: In & { message?: string; state?: { now: number }; from?: string; data?: Parameters<SendSignal>[1] }) => {
      if (msg.t === "rtc") return onSignal.current?.(msg.from!, msg.data!);
      if (msg.t === "error") {
        setNotice(msg.message ?? null);
        setTimeout(() => alive && setNotice(null), 4000);
        return;
      }
      if (msg.t === "state" && msg.state) offset.current = msg.state.now - Date.now();
      handler.current(msg);
      if (msg.t === "state" && !joined) {
        joined = true;
        setJoins((n) => n + 1);
      }
    };

    const connect = async () => {
      const token = await gameToken();
      if (!alive) return;
      if (!token) return login();
      const ws = new WebSocket(`${API_URL.replace(/^http/, "ws")}/game/${game}/ws/${code}`);
      socket.current = ws;
      ws.onopen = () => {
        joined = false;
        ws.send(JSON.stringify({ t: "auth", token }));
        setConnection({ kind: "open" });
      };
      ws.onmessage = (e) => receive(JSON.parse(e.data));
      ws.onclose = (e) => {
        if (!alive || socket.current !== ws) return;
        socket.current = null;
        if (e.code === 4001) login();
        else if (CLOSED[e.code]) setConnection({ kind: "closed", ...CLOSED[e.code] });
        else if (e.code === 4009) setConnection({ kind: "closed", title: "Beitritt nicht möglich", text: e.reason });
        else {
          setConnection({ kind: "reconnecting" });
          retry = setTimeout(connect, 2000);
        }
      };
    };

    connect();
    return () => {
      alive = false;
      clearTimeout(retry);
      socket.current?.close();
      socket.current = null;
    };
  }, [game, code]);

  /** Server time, for turn timers */
  const now = useCallback(() => Date.now() + offset.current, []);

  const signal = useCallback<SendSignal>((to, data) => send({ t: "rtc", to, data } as Out), [send]);
  const listen = useCallback((fn: OnSignal) => {
    onSignal.current = fn;
    return () => { onSignal.current = null; };
  }, []);
  const cameras = useMemo<CameraLink>(() => ({ joins, signal, listen }), [joins, signal, listen]);

  return { connection, notice, send, now, cameras };
}
