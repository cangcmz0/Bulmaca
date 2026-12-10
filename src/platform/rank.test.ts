import { describe, expect, it } from 'vitest';
import { RANKS, rankIndex, rankOf } from './rank';
import { spendableStars } from './stars';

describe('ranks', () => {
  it('thresholds start at zero and only go up', () => {
    expect(RANKS[0].stars).toBe(0);
    for (let i = 1; i < RANKS.length; i++) expect(RANKS[i].stars).toBeGreaterThan(RANKS[i - 1].stars);
  });

  it('picks the highest rank reached', () => {
    expect(rankIndex(0)).toBe(0);
    expect(rankIndex(49)).toBe(0);
    expect(rankIndex(50)).toBe(1);
    expect(rankIndex(1e9)).toBe(RANKS.length - 1);
  });

  it('counts daily bonus stars, and spending never lowers the rank', () => {
    const d = { stars: { 1: 3, 2: 3 }, bonusStars: 44, starsSpent: 40, owned: [] as string[] };
    const r = rankOf(d);
    expect(r.index).toBe(1); // 6 + 44 = 50
    expect(r.next?.stars).toBe(150);
    expect(r.progress).toBe(0);
    expect(spendableStars(d)).toBe(10);
    expect(rankOf({ stars: {}, bonusStars: 1e6 }).progress).toBe(1);
  });
});
