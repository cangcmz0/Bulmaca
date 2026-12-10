import type { SaveData } from './storage';
import { spendableStars } from './stars';

export interface CollectionCat {
  id: string;
  /** Index into COATS (render/cat.ts). */
  coat: number;
  /** Price in stars; 0 = a starter cat everyone has. */
  price: number;
  name: { tr: string; en: string };
}

/** Starter cats first (the six coats every level uses), then the cats bought with stars, cheapest first. */
export const COLLECTION: CollectionCat[] = [
  { id: 'tarcin', coat: 0, price: 0, name: { tr: 'Tarçın', en: 'Cinnamon' } },
  { id: 'duman', coat: 1, price: 0, name: { tr: 'Duman', en: 'Smokey' } },
  { id: 'sutlac', coat: 2, price: 0, name: { tr: 'Sütlaç', en: 'Pudding' } },
  { id: 'gece', coat: 3, price: 0, name: { tr: 'Gece', en: 'Midnight' } },
  { id: 'pamuk', coat: 4, price: 0, name: { tr: 'Pamuk', en: 'Cotton' } },
  { id: 'benek', coat: 5, price: 0, name: { tr: 'Benek', en: 'Patches' } },
  { id: 'tekir', coat: 6, price: 30, name: { tr: 'Tekir', en: 'Tiger' } },
  { id: 'smokin', coat: 7, price: 60, name: { tr: 'Smokin', en: 'Tux' } },
  { id: 'bal', coat: 8, price: 90, name: { tr: 'Bal', en: 'Honey' } },
  { id: 'mavis', coat: 9, price: 120, name: { tr: 'Maviş', en: 'Bluebell' } },
  { id: 'van', coat: 10, price: 180, name: { tr: 'Van', en: 'Van' } },
  { id: 'kakao', coat: 11, price: 240, name: { tr: 'Kakao', en: 'Cocoa' } },
  { id: 'fiyonk', coat: 12, price: 300, name: { tr: 'Fiyonk', en: 'Bowie' } },
  { id: 'profesor', coat: 13, price: 380, name: { tr: 'Profesör', en: 'Professor' } },
  { id: 'atkili', coat: 14, price: 460, name: { tr: 'Atkılı', en: 'Snug' } },
  { id: 'korsan', coat: 15, price: 560, name: { tr: 'Korsan', en: 'Pirate' } },
  { id: 'buyucu', coat: 16, price: 700, name: { tr: 'Büyücü', en: 'Wizard' } },
  { id: 'sef', coat: 17, price: 850, name: { tr: 'Şef', en: 'Chef' } },
  { id: 'kral', coat: 18, price: 1000, name: { tr: 'Kral', en: 'King' } },
  { id: 'altin', coat: 19, price: 1500, name: { tr: 'Altın', en: 'Goldie' } },
];

export const findCat = (id: string): CollectionCat | undefined => COLLECTION.find((c) => c.id === id);

export function isOwned(data: Pick<SaveData, 'owned'>, c: CollectionCat): boolean {
  return c.price === 0 || data.owned.includes(c.id);
}

export type BuyResult = 'ok' | 'owned' | 'poor' | 'unknown';

/** Buys a collection cat with stars. Never lets the balance go negative or charges twice. */
export function buyCat(data: Pick<SaveData, 'stars' | 'starsSpent' | 'owned'> & { bonusStars?: number }, id: string): BuyResult {
  const c = findCat(id);
  if (!c) return 'unknown';
  if (isOwned(data, c)) return 'owned';
  if (spendableStars(data) < c.price) return 'poor';
  data.starsSpent += c.price;
  data.owned.push(c.id);
  return 'ok';
}

/** Bought cats (not the starters), in catalogue order. */
export function boughtCoats(data: Pick<SaveData, 'owned'>): number[] {
  return COLLECTION.filter((c) => c.price > 0 && data.owned.includes(c.id)).map((c) => c.coat);
}

/** Small integer hash so the same level always dresses the same cats. */
function mix(a: number, b: number): number {
  let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca77)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
}

/** Share of a level's cats that turn into the player's bought cats (once they have some). */
export const SKIN_SHARE = 0.4;

/**
 * The coat a cat is drawn with. Levels are generated with the six base coats; bought collection cats
 * then replace some of them, the same ones every time the level is played.
 */
export function skinFor(level: number, catId: number, base: number, bought: readonly number[]): number {
  if (bought.length === 0) return base;
  const h = mix(level * 7919 + 13, catId + 1);
  if ((h % 1000) / 1000 >= SKIN_SHARE) return base;
  return bought[(h >>> 10) % bought.length];
}
