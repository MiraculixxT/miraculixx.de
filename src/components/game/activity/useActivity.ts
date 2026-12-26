"use client";

import { useRef, useState } from "react";
import { useGameSocket } from "../useGameSocket";
import type { ClientMessage, DrawOp, LobbyView, ServerMessage } from "./types";

/** null = redraw everything from [DrawFeed.ops] */
type Listener = (op: DrawOp | null) => void;

export type DrawFeed = {
  ops: { current: DrawOp[] };
  subscribe: (fn: Listener) => () => void;
  /** Draws an op of our own right away and sends it */
  local: (op: DrawOp) => void;
};

export function useActivity(code: string) {
  const [state, setState] = useState<LobbyView | null>(null);
  const [avatars, setAvatars] = useState<Record<string, string>>({});
  const ops = useRef<DrawOp[]>([]);
  const listeners = useRef(new Set<Listener>());
  const lastTurn = useRef<number | null>(null);

  const emit = (op: DrawOp | null) => listeners.current.forEach((fn) => fn(op));
  const push = (op: DrawOp) => {
    if (op.k === "c") ops.current = [op];
    else ops.current.push(op);
    emit(op);
  };

  const { connection, notice, send, now, cameras } = useGameSocket<ServerMessage, ClientMessage>("activity", code, (msg) => {
    switch (msg.t) {
      case "state":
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
    }
  });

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

  return { state, avatars, connection, notice, send, feed, now, cameras };
}
