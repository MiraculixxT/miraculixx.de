"use client";

import { useSyncExternalStore } from "react";

export type Sfx = "click" | "clock" | "correct" | "correct2" | "finish" | "plop" | "select" | "start_round" | "wrong";

// Evens out the source files (measured mean loudness), HTMLAudio cannot amplify beyond 1
const SFX_GAIN: Record<Sfx, number> = { click: 1, clock: 1, correct: 1, correct2: 0.45, finish: 1, plop: 1, select: 1, start_round: 1, wrong: 0.6 };

export const TRACKS = [
  { id: "deep-urban", name: "Deep Urban", gain: 0.5 },
  { id: "gimme-that-groove", name: "Gimme That Groove", gain: 0.8 },
  { id: "serene-view", name: "Serene View", gain: 1 },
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
  applyMusic();
}

export const useSoundSettings = () => useSyncExternalStore(
  (fn) => { listeners.add(fn); return () => { listeners.delete(fn); }; },
  current,
  () => DEFAULTS,
);

const cache = new Map<Sfx, HTMLAudioElement>();
const sfxAudio = (name: Sfx) => {
  let audio = cache.get(name);
  if (!audio) {
    audio = new Audio(`/sounds/activity/${name}.mp3`);
    audio.preload = "auto";
    cache.set(name, audio);
  }
  return audio;
};

export function preloadSfx() {
  (Object.keys(SFX_GAIN) as Sfx[]).forEach(sfxAudio);
}

export function playSfx(name: Sfx) {
  const volume = current().sfx * SFX_GAIN[name];
  if (volume <= 0) return;
  // Clones so the same sound can overlap itself
  const audio = sfxAudio(name).cloneNode(true) as HTMLAudioElement;
  audio.volume = Math.min(1, volume);
  audio.play().catch(() => {});
}

let music: HTMLAudioElement | null = null;
let musicActive = false;

function applyMusic() {
  const { track, music: volume } = current();
  const t = TRACKS[track];
  if (!musicActive || !t) return music?.pause();
  if (!music) {
    music = new Audio();
    music.loop = true;
  }
  const src = `/sounds/music/${t.id}.mp3`;
  if (!music.src.endsWith(src)) music.src = src;
  music.volume = Math.min(1, volume * t.gain);
  if (music.paused) music.play().catch(() => {});
}

/** Browsers block autoplay until the first interaction, so the saved track retries on the first click */
export function startMusic() {
  musicActive = true;
  applyMusic();
  const retry = () => applyMusic();
  window.addEventListener("pointerdown", retry, { once: true });
  return () => {
    window.removeEventListener("pointerdown", retry);
    musicActive = false;
    music?.pause();
  };
}
