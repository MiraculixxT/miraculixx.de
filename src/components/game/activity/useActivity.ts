"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { API_URL } from "@/app/config";
import { gameToken } from "../api";
import type { ClientMessage, DrawOp, LobbyView, ServerMessage } from "./types";

export type Connection =
  | { kind: "connecting" }
  | { kind: "open" }
  | { kind: "reconnecting" }
  | { kind: "closed"; title: string; text: string };

/** null = redraw everything from [DrawFeed.ops] */
type Listener = (op: DrawOp | null) => void;

export type DrawFeed = {
  ops: { current: DrawOp[] };
  subscribe: (fn: Listener) => () => void;
  /** Draws an op of our own right away and sends it */
  local: (op: DrawOp) => void;
};

const CLOSED: Record<number, { title: string; text: string }> = {
  4003: { title: "Kein Zugang", text: "Dein Account steht nicht auf der Gästeliste." },
  4004: { title: "Lobby nicht gefunden", text: "Der Code ist falsch oder die Lobby wurde geschlossen." },
};

export function useActivity(code: string) {
  const [state, setState] = useState<LobbyView | null>(null);
  const [avatars, setAvatars] = useState<Record<string, string>>({});
  const [connection, setConnection] = useState<Connection>({ kind: "connecting" });
  const [notice, setNotice] = useState<string | null>(null);
  const socket = useRef<WebSocket | null>(null);
  const offset = useRef(0);
  const ops = useRef<DrawOp[]>([]);
  const listeners = useRef(new Set<Listener>());
  const lastTurn = useRef<number | null>(null);

  const emit = (op: DrawOp | null) => listeners.current.forEach((fn) => fn(op));
  const push = (op: DrawOp) => {
    if (op.k === "c") ops.current = [op];
    else ops.current.push(op);
    emit(op);
  };

  const send = useCallback((msg: ClientMessage) => {
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(JSON.stringify(msg));
  }, []);

  const [feed] = useState<DrawFeed>(() => ({
    ops,
    subscribe: (fn) => {
      listeners.current.add(fn);
      return () => { listeners.current.delete(fn); };
    },
    local: (op) => {
      push(op);
      send({ t: "draw", op });
    },
  }));

  useEffect(() => {
    let alive = true;
    let retry: ReturnType<typeof setTimeout> | undefined;

    const handle = (msg: ServerMessage) => {
      switch (msg.t) {
        case "state":
          offset.current = msg.state.now - Date.now();
          if (lastTurn.current !== null && lastTurn.current !== msg.state.turnNumber) {
            ops.current = [];
            emit(null);
          }
          lastTurn.current = msg.state.turnNumber;
          setState(msg.state);
          break;
        case "avatar":
          setAvatars((prev) => ({ ...prev, [msg.id]: msg.data }));
          break;
        case "draw":
          push(msg.op);
          break;
        case "ops":
          ops.current = msg.ops;
          emit(null);
          break;
        case "error":
          setNotice(msg.message);
          setTimeout(() => alive && setNotice(null), 4000);
          break;
      }
    };

    const connect = async () => {
      const token = await gameToken();
      if (!alive) return;
      if (!token) {
        window.location.href = `/auth/login?state=${encodeURIComponent(window.location.pathname)}`;
        return;
      }
      const ws = new WebSocket(`${API_URL.replace(/^http/, "ws")}/game/activity/ws/${code}`);
      socket.current = ws;
      ws.onopen = () => {
        ws.send(JSON.stringify({ t: "auth", token }));
        setConnection({ kind: "open" });
      };
      ws.onmessage = (e) => handle(JSON.parse(e.data) as ServerMessage);
      ws.onclose = (e) => {
        if (!alive || socket.current !== ws) return;
        socket.current = null;
        if (e.code === 4001) {
          window.location.href = `/auth/login?state=${encodeURIComponent(window.location.pathname)}`;
        } else if (CLOSED[e.code]) {
          setConnection({ kind: "closed", ...CLOSED[e.code] });
        } else if (e.code === 4009) {
          setConnection({ kind: "closed", title: "Beitritt nicht möglich", text: e.reason });
        } else {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  /** Server time, for turn timers */
  const now = useCallback(() => Date.now() + offset.current, []);

  return { state, avatars, connection, notice, send, feed, now };
}
