"use client";

import { useEffect, useState } from "react";
import { accessProtectedAPI } from "@/components/apiRequests";
import { PROJECTS_PATH, clientGet } from "@/components/stats/mc/api";
import { COMBINED } from "@/components/stats/mc/projects";
import type { MinecraftProjects, PlatformProject, RailConfig } from "@/components/stats/mc/types";
import { Card, ErrorNote, formatNumber } from "@/components/stats/mc/ui";

const PREV = "/stats/mc/admin";

type Result = { loading: boolean; message: string | null; error: string | null };
const IDLE: Result = { loading: false, message: null, error: null };

async function call(path: string, method = "GET", body: unknown = null) {
  // No JSON content type: the API's CORS rejects non-simple ones with 403, it parses the raw body anyway
  const response = await accessProtectedAPI(path, {}, PREV, method, body ? JSON.stringify(body) : null);
  const text = await response.text();
  if (!response.ok) throw new Error(`Request failed (${response.status})${text ? `: ${text}` : ""}`);
  return text;
}

export default function McAdminPage() {
  const [access, setAccess] = useState<"checking" | "granted" | "denied" | "error">("checking");

  useEffect(() => {
    let alive = true;
    accessProtectedAPI("stats/admin", {}, PREV)
      .then((res) => alive && setAccess(res.ok ? "granted" : "denied"))
      .catch(() => alive && setAccess("error"));
    return () => { alive = false; };
  }, []);

  if (access === "checking") return <p className="text-sm text-mr-secondary">Checking permissions…</p>;
  if (access === "error") return <ErrorNote>Could not contact the admin API</ErrorNote>;
  if (access === "denied") {
    return (
      <Card title="Access denied">
        <p className="text-sm text-mr-secondary">Your account does not have admin permissions for the stats API.</p>
      </Card>
    );
  }

  return (
    <>
      <header>
        <h1 className="text-3xl font-bold text-mr-contrast">Admin panel</h1>
        <p className="mt-1 text-mr-secondary">Maintenance of the Minecraft stats backend</p>
      </header>
      <Recalc />
      <RailEditor />
    </>
  );
}

function Recalc() {
  const [state, setState] = useState<Result>(IDLE);
  const run = async () => {
    setState({ loading: true, message: null, error: null });
    try {
      setState({ loading: false, message: await call("stats/mc/recalc", "POST"), error: null });
    } catch (e) {
      setState({ loading: false, message: null, error: (e as Error).message });
    }
  };
  return (
    <Card
      title="Recalculate today"
      subtitle="Writes today's Minecraft version usage snapshot (replacing an earlier one of today) and reloads the Modrinth analytics. Takes up to two minutes."
      actions={<button type="button" disabled={state.loading} onClick={run} className={buttonClass}>{state.loading ? "Running…" : "Recalculate"}</button>}
    >
      <Status state={state} idle="Pages pick up the new data within 10 minutes (ISR)." />
    </Card>
  );
}

function RailEditor() {
  const [projects, setProjects] = useState<RailProject[] | null>(null);
  const [visible, setVisible] = useState<Set<string> | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [state, setState] = useState<Result>(IDLE);

  useEffect(() => {
    clientGet<MinecraftProjects>(PROJECTS_PATH)
      .then((p) => setProjects(combine(p.modrinth?.projects ?? [])))
      .catch(() => setState({ ...IDLE, error: "Could not load the project list" }));
    call("stats/mc/rail")
      .then((text) => {
        const rail = JSON.parse(text) as RailConfig;
        setSaved(rail.visible);
        setVisible(new Set(rail.visible));
      })
      .catch((e) => setState({ ...IDLE, error: (e as Error).message }));
  }, []);

  // Rail order follows this list: saved entries keep their place, everything else by all-time downloads
  const ordered = projects ? [...projects].sort((a, b) => rank(saved, a.slug) - rank(saved, b.slug) || b.downloads - a.downloads) : [];
  const selection = visible ? ordered.filter((p) => visible.has(p.slug)).map((p) => p.slug) : [];
  const dirty = visible !== null && selection.join() !== saved.filter((s) => ordered.some((p) => p.slug === s)).join();

  const toggle = (slug: string) => setVisible((prev) => {
    const next = new Set(prev);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    return next;
  });

  const save = async () => {
    setState({ loading: true, message: null, error: null });
    try {
      const rail = JSON.parse(await call("stats/mc/rail", "PUT", { visible: selection })) as RailConfig;
      setSaved(rail.visible);
      setState({ loading: false, message: `Saved ${rail.visible.length} projects. The rail updates within a minute.`, error: null });
    } catch (e) {
      setState({ loading: false, message: null, error: (e as Error).message });
    }
  };

  return (
    <Card
      title="Project rail"
      subtitle="Projects listed in the left bar. Projects without a dashboard of their own get the generic download page."
      actions={<button type="button" disabled={!dirty || state.loading} onClick={save} className={buttonClass}>{state.loading ? "Saving…" : "Save"}</button>}
      bodyClass="flex flex-col gap-4 p-5"
    >
      <Status state={state} />
      {!projects || !visible ? <p className="text-sm text-mr-secondary">Loading…</p> : (
        <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          {ordered.map((p) => {
            const on = visible.has(p.slug);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  onClick={() => toggle(p.slug)}
                  className={`flex w-full items-center gap-3 rounded-mr-sm border p-3 text-left transition ${on ? "border-mr-brand/50 bg-mr-brand/10" : "border-mr-divider bg-mr-bg/40 hover:border-mr-secondary/40"}`}
                >
                  {p.icon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.icon} alt="" width={36} height={36} className="h-9 w-9 rounded-[10px] bg-mr-button object-cover" loading="lazy" />
                  ) : <span className="h-9 w-9 rounded-[10px] bg-mr-button" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-mr-contrast">{p.name}</span>
                    <span className="block truncate text-xs text-mr-secondary">{formatNumber(p.downloads)} downloads · {p.parts.length ? `with ${p.parts.join(", ")}` : p.slug}</span>
                  </span>
                  <span aria-hidden className={`relative h-5 w-9 shrink-0 rounded-full transition ${on ? "bg-mr-brand" : "bg-mr-button"}`}>
                    <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-mr-contrast transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

type RailProject = PlatformProject & { parts: string[] };

/** Folds combined parts into their main project: summed downloads, part names listed */
function combine(projects: PlatformProject[]): RailProject[] {
  const folded = new Set(Object.entries(COMBINED).flatMap(([main, parts]) => parts.filter((p) => p !== main)));
  return projects.filter((p) => !folded.has(p.slug)).map((p) => {
    const parts = (COMBINED[p.slug] ?? []).filter((s) => s !== p.slug).map((s) => projects.find((o) => o.slug === s)).filter((o) => o !== undefined);
    return { ...p, downloads: p.downloads + parts.reduce((a, o) => a + o.downloads, 0), parts: parts.map((o) => o.name) };
  });
}

const rank = (saved: string[], slug: string) => {
  const index = saved.indexOf(slug);
  return index === -1 ? saved.length : index;
};

const buttonClass = "rounded-full bg-mr-brand px-4 py-2 text-sm font-bold text-mr-bg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50";

function Status({ state, idle }: { state: Result; idle?: string }) {
  if (state.error) return <ErrorNote>{state.error}</ErrorNote>;
  if (state.message) return <p className="rounded-mr-sm border border-mr-brand/40 bg-mr-brand/10 px-4 py-3 text-sm text-mr-brand">{state.message}</p>;
  return idle ? <p className="text-sm text-mr-secondary">{idle}</p> : null;
}
