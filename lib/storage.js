import { ALBUMS } from "./albums";

export const STORAGE_USER = "scratchcrate_user";
export const STORAGE_STATE = "scratchcrate_state";
export const DAY_MS = 24 * 60 * 60 * 1000;

export const defaultState = () => ({
  streak: 0,
  longestStreak: 0,
  history: [],
  currentAlbum: null,
  revealedAt: null,
  locked: false,
  listeningStarted: false,
  lastCompletedAt: null,
});

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_STATE);
    return raw ? { ...defaultState(), ...JSON.parse(raw) } : defaultState();
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_STATE, JSON.stringify(state));
}

export function pickAlbum(history) {
  const doneIds = new Set(history.map((h) => h.album.id));
  const pool = ALBUMS.filter((a) => !doneIds.has(a.id));
  const source = pool.length ? pool : ALBUMS;
  return source[Math.floor(Math.random() * source.length)];
}
