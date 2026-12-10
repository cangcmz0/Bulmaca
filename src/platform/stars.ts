import type { SaveData } from './storage';

/**
 * Stars as a soft currency: every star earned on a level (best result per level, so replays can't
 * farm them) can be traded for hints. A level gives ~2.5 stars on average, so one hint costs
 * about eight levels of play: a steady reward for playing well that doesn't replace ads or packs.
 */
export const STARS_PER_HINT = 20;

/** Stars a solved daily puzzle adds (once per day). */
export const DAILY_STARS = 10;

type Earned = Pick<SaveData, 'stars'> & { bonusStars?: number };

/** All stars ever earned: the best result per level plus bonus stars (daily puzzles). */
export function earnedStars(data: Earned): number {
  return Object.values(data.stars).reduce((a, b) => a + b, 0) + (data.bonusStars ?? 0);
}

/** Stars still available to trade. */
export function spendableStars(data: Earned & Pick<SaveData, 'starsSpent'>): number {
  return Math.max(0, earnedStars(data) - data.starsSpent);
}

/** How many hints the player's stars can buy right now. */
export function affordableHints(data: Earned & Pick<SaveData, 'starsSpent'>): number {
  return Math.floor(spendableStars(data) / STARS_PER_HINT);
}

/** Trades stars for `hints` hints. Returns false (and changes nothing) if there aren't enough. */
export function tradeStars(data: Earned & Pick<SaveData, 'starsSpent' | 'hints'>, hints: number): boolean {
  if (!Number.isInteger(hints) || hints < 1 || affordableHints(data) < hints) return false;
  data.starsSpent += hints * STARS_PER_HINT;
  data.hints += hints;
  return true;
}
