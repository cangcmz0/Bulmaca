import { describe, expect, it } from 'vitest';
import { COATS } from '../render/cat';
import { COLLECTION, SKIN_SHARE, boughtCoats, buyCat, findCat, isOwned, skinFor } from './collection';
import { spendableStars } from './stars';

const fresh = (stars: Record<number, number> = {}) => ({ stars, starsSpent: 0, owned: [] as string[] });
/** Three stars on each of the first n levels. */
const levels = (n: number): Record<number, number> => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, 3]));
const PRICE = findCat('tekir')!.price;
/** Enough stars for the first cat, with 1-3 left over but not enough for the second. */
const justEnough = () => fresh(levels(Math.ceil((PRICE + 1) / 3)));
const PORTRAITS = import.meta.glob('../assets/cats/*.webp', { eager: true, query: '?url', import: 'default' });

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

  it('every catalogue cat has its portrait', () => {
    const names = new Set(Object.keys(PORTRAITS).map((p) => p.replace(/^.*\//, '').replace(/\.webp$/, '')));
    for (const c of COLLECTION) expect(names.has(c.id), c.id).toBe(true);
  });

  it('prices only go up through the catalogue', () => {
    const prices = COLLECTION.filter((c) => c.price > 0).map((c) => c.price);
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);
  });

  it('buys a cat with stars and keeps the rest', () => {
    const d = justEnough();
    const before = spendableStars(d);
    expect(buyCat(d, 'tekir')).toBe('ok');
    expect(d.owned).toEqual(['tekir']);
    expect(spendableStars(d)).toBe(before - PRICE);
    expect(isOwned(d, findCat('tekir')!)).toBe(true);
  });

  it('never charges twice, sells starters, or goes below zero', () => {
    const d = justEnough();
    const before = spendableStars(d);
    expect(buyCat(d, 'tekir')).toBe('ok');
    expect(buyCat(d, 'tekir')).toBe('owned');
    expect(buyCat(d, 'tarcin')).toBe('owned');
    expect(buyCat(d, 'smokin')).toBe('poor');
    expect(buyCat(d, 'nope')).toBe('unknown');
    expect(d.starsSpent).toBe(PRICE);
    expect(spendableStars(d)).toBe(before - PRICE);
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
