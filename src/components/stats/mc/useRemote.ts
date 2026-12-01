"use client";

import { useEffect, useState } from "react";
import { clientGet, seed } from "./api";

/** Shows the server rendered value instantly, later selections come from the shared client cache, the old value stays visible while loading */
export function useRemote<T>(path: string | null, initialPath: string, initialValue: T | null) {
  seed(initialPath, initialValue);
  const [state, setState] = useState<{ path: string | null; data: T | null; error: boolean }>(() => ({ path: initialValue ? initialPath : null, data: initialValue, error: false }));

  useEffect(() => {
    if (!path || path === state.path) return;
    let alive = true;
    clientGet<T>(path)
      .then((data) => alive && setState({ path, data, error: false }))
      .catch(() => alive && setState((prev) => ({ ...prev, path, error: true })));
    return () => { alive = false; };
  }, [path, state.path]);

  return { data: state.data, loading: path !== null && path !== state.path, error: state.error };
}
