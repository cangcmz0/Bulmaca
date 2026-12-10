import { describe, expect, it } from 'vitest';
import { adStarsLeft, grantAdStars } from './adStars';
import { MONET, pacing } from './monetization';

describe('ad stars', () => {
  it('pays a few times a day, then stops until tomorrow', () => {
    const d = { adStarsDay: null as string | null, adStarsCount: 0, bonusStars: 0 };
    expect(adStarsLeft(d, '2026-12-10')).toBe(MONET.adStarsPerDay);
    for (let i = 0; i < MONET.adStarsPerDay; i++) expect(grantAdStars(d, '2026-12-10')).toBe(MONET.adStars);
    expect(adStarsLeft(d, '2026-12-10')).toBe(0);
    expect(grantAdStars(d, '2026-12-10')).toBe(0);
    expect(d.bonusStars).toBe(MONET.adStars * MONET.adStarsPerDay);
    expect(adStarsLeft(d, '2026-12-11')).toBe(MONET.adStarsPerDay);
    expect(grantAdStars(d, '2026-12-11')).toBe(MONET.adStars);
    expect(d.adStarsCount).toBe(1);
  });
});

describe('interstitial pacing', () => {
  it('waits for the first levels, then every few wins', () => {
    expect(pacing.shouldShowInterstitial(MONET.interstitialFromLevel - 1, 99, false)).toBe(false);
    expect(pacing.shouldShowInterstitial(MONET.interstitialFromLevel, MONET.interstitialEvery(10) - 1, false)).toBe(false);
    expect(pacing.shouldShowInterstitial(MONET.interstitialFromLevel, MONET.interstitialEvery(10), true)).toBe(false);
    expect(pacing.shouldShowInterstitial(MONET.interstitialFromLevel, MONET.interstitialEvery(10), false)).toBe(true);
    pacing.interstitialShown();
    expect(pacing.shouldShowInterstitial(40, 10, false)).toBe(false);
  });
});
