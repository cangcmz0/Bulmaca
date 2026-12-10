import { MONET } from './monetization';
import type { SaveData } from './storage';

type AdStarsSave = Pick<SaveData, 'adStarsDay' | 'adStarsCount' | 'bonusStars'>;

/** How many "watch an ad for stars" rewards are left today (the count resets each local day). */
export function adStarsLeft(d: AdStarsSave, today: string): number {
  const used = d.adStarsDay === today ? d.adStarsCount : 0;
  return Math.max(0, MONET.adStarsPerDay - used);
}

/** Pays one ad's stars if today's allowance isn't used up; returns the stars added (0 if none). */
export function grantAdStars(d: AdStarsSave, today: string): number {
  if (adStarsLeft(d, today) <= 0) return 0;
  d.adStarsCount = d.adStarsDay === today ? d.adStarsCount + 1 : 1;
  d.adStarsDay = today;
  d.bonusStars += MONET.adStars;
  return MONET.adStars;
}
