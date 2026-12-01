"use client";

import { useState } from "react";
import { DEFAULT_DAYS, downloadsPath } from "./api";
import type { DownloadsControls } from "./DownloadsChart";
import type { DownloadsResponse, GroupBy, Interval } from "./types";
import { useRemote } from "./useRemote";

export function useDownloads(base: { project?: string; groupBy: GroupBy }, initial: DownloadsResponse | null) {
  const [days, setDays] = useState(DEFAULT_DAYS);
  const [interval, setInterval] = useState<Interval>("day");
  const [gameVersion, setGameVersion] = useState("");
  const remote = useRemote<DownloadsResponse>(
    downloadsPath({ ...base, days, gameVersion: gameVersion || undefined }),
    downloadsPath({ ...base, days: DEFAULT_DAYS }),
    initial,
  );
  const changeDays = (next: number) => {
    setDays(next);
    if (next >= 365 && interval === "day") setInterval("week");
  };
  const controls: DownloadsControls = { days, interval, gameVersion, setDays: changeDays, setInterval, setGameVersion };
  return { ...remote, controls };
}
