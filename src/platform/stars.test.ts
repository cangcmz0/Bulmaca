import { describe, expect, it } from 'vitest';
import { STARS_PER_HINT, affordableHints, earnedStars, spendableStars, tradeStars } from './stars';

const player = (stars: Record<number, number>, starsSpent = 0, hints = 0) => ({ stars, starsSpent, hints });

describe('star trading', () => {
  it('counts the best stars of every level', () => {
    expect(earnedStars(player({ 1: 3, 2: 2, 3: 1 }))).toBe(6);
    expect(earnedStars(player({}))).toBe(0);
  });

  it('trades stars for hints and remembers what was spent', () => {
    const levels: Record<number, number> = {};
    for (let n = 1; n <= 20; n++) levels[n] = 3; // 60 stars
    const p = player(levels, 0, 1);
    expect(affordableHints(p)).toBe(Math.floor(60 / STARS_PER_HINT));
    expect(tradeStars(p, 1)).toBe(true);
    expect(p.hints).toBe(2);
    expect(p.starsSpent).toBe(STARS_PER_HINT);
    expect(spendableStars(p)).toBe(60 - STARS_PER_HINT);
  });

  it('refuses a trade it cannot afford, or a nonsense amount', () => {
    const p = player({ 1: 3, 2: 3 }, 0, 5);
    expect(tradeStars(p, 1)).toBe(STARS_PER_HINT <= 6);
    const q = player({ 1: 3 }, 0, 5);
    expect(tradeStars(q, 5)).toBe(false);
    expect(tradeStars(q, 0)).toBe(false);
    expect(tradeStars(q, -1)).toBe(false);
    expect(tradeStars(q, 1.5)).toBe(false);
    expect(q).toEqual(player({ 1: 3 }, 0, 5));
  });

  it('never shows a negative balance, even with odd save data', () => {
    expect(spendableStars(player({ 1: 3 }, 50))).toBe(0);
    expect(affordableHints(player({ 1: 3 }, 50))).toBe(0);
  });
});
