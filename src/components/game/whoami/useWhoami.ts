"use client";

import { useState } from "react";
import { useGameSocket } from "../useGameSocket";
import type { ClientMessage, LobbyView, ServerMessage } from "./types";

export function useWhoami(code: string) {
  const [state, setState] = useState<LobbyView | null>(null);
  const socket = useGameSocket<ServerMessage, ClientMessage>("whoami", code, (msg) => {
    if (msg.t === "state") setState(msg.state);
  });
  return { state, ...socket };
}
