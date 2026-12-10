"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { gameFetch, type GameAccess } from "./api";
import { Panel } from "./ui";

const AccessContext = createContext<GameAccess | null>(null);

export const useGameAccess = () => useContext(AccessContext)!;

/** Every /game page needs a Discord login on the whitelist, 401 redirects to the login */
export default function GameGate({ children }: { children: ReactNode }) {
  const [access, setAccess] = useState<GameAccess | "checking" | "denied" | "error">("checking");

  useEffect(() => {
    let alive = true;
    gameFetch("game/access")
      .then(async (res) => {
        if (!alive) return;
        if (res.status === 403) return setAccess("denied");
        if (!res.ok) return setAccess("error");
        setAccess(await res.json());
      })
      .catch(() => alive && setAccess("error"));
    return () => { alive = false; };
  }, []);

  if (access === "checking") return <Centered><p className="text-show-muted">Zugang wird geprüft…</p></Centered>;
  if (access === "error") return <Centered><Panel title="Keine Verbindung">Die Game-API ist gerade nicht erreichbar. Versuch es gleich nochmal.</Panel></Centered>;
  if (access === "denied") {
    return (
      <Centered>
        <Panel title="Kein Zugang">Dein Discord-Account steht (noch) nicht auf der Gästeliste. Frag Miraculixx, ob er dich freischaltet.</Panel>
      </Centered>
    );
  }
  return <AccessContext.Provider value={access}>{children}</AccessContext.Provider>;
}

function Centered({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 items-center justify-center p-6">{children}</div>;
}
