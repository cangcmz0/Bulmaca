import { describe, expect, it } from 'vitest';
import { COATS } from '../render/cat';
import { COLLECTION, SKIN_SHARE, boughtCoats, buyCat, findCat, isOwned, skinFor } from './collection';
import { spendableStars } from './stars';

const fresh = (stars: Record<number, number> = {}) => ({ stars, starsSpent: 0, owned: [] as string[] });

describe('cat collection', () => {
  it('every catalogue cat has a coat, a unique id and a name in both languages', () => {
    const ids = new Set(COLLECTION.map((c) => c.id));
    expect(ids.size).toBe(COLLECTION.length);
    for (const c of COLLECTION) {
      expect(COATS[c.coat]).toBeDefined();
      expect(c.name.tr.length).toBeGreaterThan(0);
      expect(c.name.en.length).toBeGreaterThan(0);
    }
    // each coat is sold once, and the starters are exactly the six base coats
    expect(new Set(COLLECTION.map((c) => c.coat)).size).toBe(COLLECTION.length);
    expect(COLLECTION.filter((c) => c.price === 0).map((c) => c.coat)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('prices only go up through the catalogue', () => {
    const prices = COLLECTION.filter((c) => c.price > 0).map((c) => c.price);
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);
  });

  it('buys a cat with stars and keeps the rest', () => {
    const d = fresh({ 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 3, 8: 3, 9: 3, 10: 3, 11: 3 }); // 33 stars
    expect(buyCat(d, 'tekir')).toBe('ok');
    expect(d.owned).toEqual(['tekir']);
    expect(spendableStars(d)).toBe(3);
    expect(isOwned(d, findCat('tekir')!)).toBe(true);
  });

  it('never charges twice, sells starters, or goes below zero', () => {
    const d = fresh({ 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 3, 8: 3, 9: 3, 10: 3, 11: 3 });
    expect(buyCat(d, 'tekir')).toBe('ok');
    expect(buyCat(d, 'tekir')).toBe('owned');
    expect(buyCat(d, 'tarcin')).toBe('owned');
    expect(buyCat(d, 'smokin')).toBe('poor');
    expect(buyCat(d, 'nope')).toBe('unknown');
    expect(d.starsSpent).toBe(30);
    expect(spendableStars(d)).toBe(3);
  });

  it('bought cats replace some cats in levels, the same way every time', () => {
    expect(skinFor(12, 3, 2, [])).toBe(2);
    const bought = boughtCoats({ owned: ['van', 'tekir'] });
    expect(bought).toEqual([6, 10]);
    let swapped = 0;
    const total = 4000;
    for (let lvl = 1; lvl <= 400; lvl++) {
      for (let id = 0; id < 10; id++) {
        const a = skinFor(lvl, id, id % 6, bought);
        expect(a).toBe(skinFor(lvl, id, id % 6, bought));
        expect(a === id % 6 || bought.includes(a)).toBe(true);
        if (a !== id % 6) swapped++;
      }
    }
    expect(swapped / total).toBeGreaterThan(SKIN_SHARE - 0.05);
    expect(swapped / total).toBeLessThan(SKIN_SHARE + 0.05);
  });
});
