export interface SaveData {
  level: number;
  stars: Record<number, number>;
  hints: number;
  sound: boolean;
  vibration: boolean;
  music: boolean;
  noAds: boolean;
  /** YYYY-MM-DD of the last solved daily puzzle */
  dailyDone: string | null;
  streak: number;
  levelsSinceAd: number;
  /** Special cat kinds whose intro card has been shown. */
  seenKinds: string[];
  /** YYYY-MM-DD the daily gift was last claimed. */
  giftDay: string | null;
  /** Levels won in total, drives the bonus offer cadence. */
  wins: number;
  /** How many times each special-cat reminder tip has been shown. */
  reminders: Record<string, number>;
  /** Non-consumable products already granted (so bonus hints are given once). */
  purchased: string[];
  /** When the starter pack offer was last shown (ms). */
  starterShownAt: number;
  /** Stars already traded for hints or cats (the balance is earned minus spent). */
  starsSpent: number;
  /** Collection cats bought with stars (catalogue ids). */
  owned: string[];
  /** Stars earned outside levels (daily puzzles). */
  bonusStars: number;
  /** The collection cat sitting in front on the home screen. */
  homeCat: string;
  /** Purchase tokens of hint packs already granted (a pack is never granted twice). */
  grantedTokens: string[];
  /** YYYY-MM-DD of the last "watch an ad for stars" in the collection, and how many that day. */
  adStarsDay: string | null;
  adStarsCount: number;
  /** Remove Ads: YYYY-MM-DD of the last free "+2 hints" from the hint button, and how many that day. */
  freeHintsDay: string | null;
  freeHintsCount: number;
  /** How many times Google Play's in-app review sheet has been requested (see platform/social.ts). */
  reviewAsks: number;
}

const KEY = 'kedi-kacisi-save-v1';

const DEFAULTS: SaveData = {
  level: 1,
  stars: {},
  hints: 3,
  sound: true,
  vibration: true,
  music: true,
  noAds: false,
  dailyDone: null,
  streak: 0,
  levelsSinceAd: 0,
  seenKinds: [],
  giftDay: null,
  wins: 0,
  reminders: {},
  purchased: [],
  starterShownAt: 0,
  starsSpent: 0,
  owned: [],
  bonusStars: 0,
  homeCat: 'tarcin',
  grantedTokens: [],
  adStarsDay: null,
  adStarsCount: 0,
  freeHintsDay: null,
  freeHintsCount: 0,
  reviewAsks: 0,
};

/** A fresh copy, so the shared defaults' objects and arrays are never mutated through a save. */
const defaults = (): SaveData => JSON.parse(JSON.stringify(DEFAULTS)) as SaveData;

const numbers = (v: object, max: number): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const [k, n] of Object.entries(v)) if (typeof n === 'number' && Number.isFinite(n)) out[k] = Math.max(0, Math.min(max, n));
  return out;
};

/**
 * Rebuilds a save from whatever was stored, field by field: anything missing or of the wrong type
 * falls back to its default, so a damaged save can't stop the game from starting.
 */
export function sanitize(raw: unknown): SaveData {
  const d = defaults();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return d;
  const r = raw as Record<string, unknown>;
  const out = d as unknown as Record<string, unknown>;
  for (const key of Object.keys(d)) {
    const v = r[key];
    const def = out[key];
    if (v === undefined) continue;
    if (def === null) {
      if (v === null || typeof v === 'string') out[key] = v;
    } else if (Array.isArray(def)) {
      if (Array.isArray(v)) out[key] = v.filter((x) => typeof x === 'string');
    } else if (typeof def === 'object') {
      if (v && typeof v === 'object' && !Array.isArray(v)) out[key] = numbers(v, key === 'stars' ? 3 : 1e9);
    } else if (typeof v === typeof def && (typeof v !== 'number' || Number.isFinite(v))) {
      out[key] = v;
    }
  }
  d.level = Math.max(1, Math.floor(d.level));
  d.hints = Math.max(0, Math.floor(d.hints));
  d.starsSpent = Math.max(0, d.starsSpent);
  d.bonusStars = Math.max(0, d.bonusStars);
  d.adStarsCount = Math.max(0, Math.floor(d.adStarsCount));
  d.freeHintsCount = Math.max(0, Math.floor(d.freeHintsCount));
  d.reviewAsks = Math.max(0, Math.floor(d.reviewAsks));
  return d;
}

export function load(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? sanitize(JSON.parse(raw)) : defaults();
  } catch {
    return defaults();
  }
}

export function save(data: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* private mode or storage blocked: progress stays in memory */
  }
}

/** The player's local calendar day (the gift and daily puzzle reset at local midnight, not UTC). */
export function todayKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function yesterdayKey(d = new Date()): string {
  // step back one calendar day (not 24 h, which can land on the same day across a DST change)
  return todayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12));
}
