"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

// Evens out the source files (measured mean loudness), HTMLAudio cannot amplify beyond 1
const SFX_GAIN = {
  "activity/click": 1, "activity/clock": 1, "activity/correct": 1, "activity/correct2": 0.45, "activity/finish": 1, "activity/plop": 1,
  "activity/select": 1, "activity/start_round": 1, "activity/wrong": 0.6,
  "whoami/clock": 1, "whoami/correct": 0.55, "whoami/eaten": 1, "whoami/fire_ignite": 1, "whoami/fire_out": 1, "whoami/grab": 0.7, "whoami/join": 1,
  "whoami/label_slap": 1, "whoami/last_one": 0.7, "whoami/marshmallow": 0.8, "whoami/turn_next": 1, "whoami/write_done": 0.7, "whoami/your_turn": 0.6,
  "poker/allin": 0.7, "poker/answer_reveal": 1, "poker/blinds_up": 0.6, "poker/bust": 0.6, "poker/call": 1, "poker/check": 1, "poker/clock": 1, "poker/fold": 1,
  "poker/game_win": 0.5, "poker/hint_reveal": 1, "poker/locked_in": 1, "poker/pot_win": 0.5, "poker/question": 1, "poker/raise": 1, "poker/your_turn": 1,
};
type SfxPath = keyof typeof SFX_GAIN;
type Unprefixed<P> = P extends `activity/${infer N}` ? N : P;
/** Path below /sounds, names without a folder are in activity/ */
export type Sfx = Unprefixed<SfxPath>;
const pathOf = (name: Sfx) => (name.includes("/") ? name : `activity/${name}`) as SfxPath;

export const TRACKS = [
  { id: "deep-urban", name: "Deep Urban", gain: 0.5 },
  { id: "gimme-that-groove", name: "Gimme That Groove", gain: 0.8 },
  { id: "serene-view", name: "Serene View", gain: 1 },
  { id: "whoami_campfire", name: "Lagerfeuer-Gitarre", gain: 1 },
  { id: "poker_lounge", name: "Poker Lounge", gain: 1 },
];

/** track -1 = music off */
export type SoundSettings = { sfx: number; music: number; track: number };

const KEY = "gameSound";
const DEFAULTS: SoundSettings = { sfx: 0.7, music: 0.3, track: -1 };
let settings: SoundSettings | null = null;
const listeners = new Set<() => void>();

function current(): SoundSettings {
  if (!settings) {
    try {
      settings = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
    } catch {
      settings = DEFAULTS;
    }
  }
  return settings!;
}

export function updateSound(patch: Partial<SoundSettings>) {
  settings = { ...current(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(settings));
  listeners.forEach((fn) => fn());
  applyLoops();
}

export const useSoundSettings = () => useSyncExternalStore(
  (fn) => { listeners.add(fn); return () => { listeners.delete(fn); }; },
  current,
  () => DEFAULTS,
);

const cache = new Map<SfxPath, HTMLAudioElement>();
const sfxAudio = (name: SfxPath) => {
  let audio = cache.get(name);
  if (!audio) {
    audio = new Audio(`/sounds/${name}.mp3`);
    audio.preload = "auto";
    cache.set(name, audio);
  }
  return audio;
};

export function preloadSfx(folder: "activity" | "whoami" | "poker" = "activity") {
  (Object.keys(SFX_GAIN) as SfxPath[]).filter((name) => name.startsWith(folder)).forEach(sfxAudio);
}

/** Returns a function that stops the sound early */
export function playSfx(name: Sfx): () => void {
  const path = pathOf(name);
  const volume = current().sfx * SFX_GAIN[path];
  if (volume <= 0) return () => {};
  // Clones so the same sound can overlap itself
  const source = sfxAudio(path);
  const audio = source.cloneNode(true) as HTMLAudioElement;
  audio.volume = Math.min(1, volume);
  audio.play().catch(() => {});
  if (source.duration > 1 && source.duration < 5) duckMusic(source.duration);
  return () => audio.pause();
}

export function playSfxLater(name: Sfx, ms: number) {
  setTimeout(() => playSfx(name), ms);
}

/** Ticks through the last 10 seconds until endsAt, not when joining later than that. Stops as soon as endsAt is gone */
export function useClockSfx(name: Sfx, endsAt: number | undefined, now: () => number) {
  const playedFor = useRef<number | null>(null);
  useEffect(() => {
    if (!endsAt) return;
    let stop: (() => void) | undefined;
    const id = setInterval(() => {
      const left = endsAt - now();
      if (left > 10_000 || playedFor.current === endsAt) return;
      playedFor.current = endsAt;
      if (left > 8500) stop = playSfx(name);
    }, 200);
    return () => {
      clearInterval(id);
      stop?.();
    };
  }, [name, endsAt, now]);
}

// Music and ambience run through Web Audio, <audio loop> leaves a gap at the seam of MP3s
type Loop = { gain: GainNode; volume: number; stop: () => void };
let context: AudioContext | null = null;
const loops = new Map<string, Loop>();
const ambience = new Set<string>();
let musicActive = false;

function startLoop(path: string): Loop {
  const ctx = (context ??= new AudioContext());
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(ctx.destination);
  let node: AudioBufferSourceNode | undefined;
  let stopped = false;
  fetch(`/sounds/${path}.mp3`)
    .then((res) => res.arrayBuffer())
    .then((data) => ctx.decodeAudioData(data))
    .then((buffer) => {
      if (stopped) return;
      node = ctx.createBufferSource();
      node.buffer = buffer;
      node.loop = true;
      node.connect(gain);
      node.start();
    })
    .catch(() => {});
  return {
    gain,
    volume: 0,
    stop: () => {
      stopped = true;
      fade(gain, 0);
      node?.stop(ctx.currentTime + 2);
    },
  };
}

function fade({ gain }: GainNode, volume: number, at = context!.currentTime) {
  if (at <= context!.currentTime) {
    // Continue from the current value, canceling alone may jump
    const { value } = gain;
    gain.cancelScheduledValues(0);
    gain.setValueAtTime(value, at);
  }
  gain.setTargetAtTime(volume, at, 0.3);
}

/** Starts, stops and adjusts the running loops to match the settings and the game */
function applyLoops() {
  const { track, music } = current();
  // Ambience is recorded quieter than the songs
  const wanted = new Map([...ambience].map((path) => [path, Math.min(1, music * 2)]));
  if (musicActive && TRACKS[track]) wanted.set(`music/${TRACKS[track].id}`, music * TRACKS[track].gain);
  loops.forEach((loop, path) => {
    if (wanted.has(path)) return;
    loop.stop();
    loops.delete(path);
  });
  wanted.forEach((volume, path) => {
    const loop = loops.get(path) ?? startLoop(path);
    loops.set(path, loop);
    if (loop.volume !== volume) fade(loop.gain, volume);
    loop.volume = volume;
  });
  context?.resume().catch(() => {});
}

function duckMusic(seconds: number) {
  loops.forEach(({ gain, volume }, path) => {
    if (!path.startsWith("music/")) return;
    fade(gain, volume * 0.4);
    fade(gain, volume, context!.currentTime + seconds);
  });
}

/** Loops a background sound until the returned function is called */
export function startAmbience(path: "whoami/fire_loop" | "whoami/night_loop") {
  ambience.add(path);
  applyLoops();
  return () => {
    ambience.delete(path);
    applyLoops();
  };
}

/** Browsers block autoplay until the first interaction, so the loops retry on the first click */
export function startMusic() {
  musicActive = true;
  applyLoops();
  window.addEventListener("pointerdown", applyLoops, { once: true });
  return () => {
    window.removeEventListener("pointerdown", applyLoops);
    musicActive = false;
    applyLoops();
  };
}
