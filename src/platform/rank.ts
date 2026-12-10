import type { SaveData } from './storage';
import { earnedStars } from './stars';

export interface Rank { stars: number; name: { tr: string; en: string } }

/** Titles earned with stars won (spending stars never lowers a rank). */
export const RANKS: Rank[] = [
  { stars: 0, name: { tr: 'Yavru Pati', en: 'Kitten Paw' } },
  { stars: 50, name: { tr: 'Meraklı Bıyık', en: 'Curious Whiskers' } },
  { stars: 150, name: { tr: 'Patika Bulucu', en: 'Path Finder' } },
  { stars: 300, name: { tr: 'Kedi Fısıldayan', en: 'Cat Whisperer' } },
  { stars: 600, name: { tr: 'Patika Ustası', en: 'Trail Master' } },
  { stars: 1000, name: { tr: 'Bıyık Kahramanı', en: 'Whisker Hero' } },
  { stars: 1800, name: { tr: 'Altın Pati', en: 'Golden Paw' } },
  { stars: 3000, name: { tr: 'Efsane Kedi Kral', en: 'Legendary Cat King' } },
];

export function rankIndex(stars: number): number {
  let i = 0;
  while (i + 1 < RANKS.length && stars >= RANKS[i + 1].stars) i++;
  return i;
}

export interface RankInfo { index: number; rank: Rank; next: Rank | null; progress: number }

export function rankOf(data: Pick<SaveData, 'stars'> & { bonusStars?: number }): RankInfo {
  const stars = earnedStars(data);
  const index = rankIndex(stars);
  const rank = RANKS[index];
  const next = RANKS[index + 1] ?? null;
  const progress = next ? (stars - rank.stars) / (next.stars - rank.stars) : 1;
  return { index, rank, next, progress };
}
