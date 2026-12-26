import { describe, expect, it } from 'vitest';
import { adStarsLeft, freeHintsLeft, grantAdStars, takeFreeHints } from './adStars';
import { AD_OFFERS, LANGS, offerLabel } from '../i18n';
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

describe('remove ads', () => {
  it('gives free hints from the hint button a few times a day', () => {
    const d = { freeHintsDay: null as string | null, freeHintsCount: 0, hints: 0 };
    for (let i = 0; i < MONET.noAdsFreeHintsPerDay; i++) expect(takeFreeHints(d, '2026-12-10')).toBe(MONET.rewardedHints);
    expect(freeHintsLeft(d, '2026-12-10')).toBe(0);
    expect(takeFreeHints(d, '2026-12-10')).toBe(0);
    expect(d.hints).toBe(MONET.rewardedHints * MONET.noAdsFreeHintsPerDay);
    expect(freeHintsLeft(d, '2026-12-11')).toBe(MONET.noAdsFreeHintsPerDay);
  });

  it('turns every "watch an ad" offer into a gift, in every language', () => {
    for (const l of LANGS) {
      for (const k of AD_OFFERS) {
        expect(offerLabel(k, false, l)).toMatch(/^📺 /);
        const free = offerLabel(k, true, l);
        expect(free).toMatch(/^🎁 \S/);
        expect(free).not.toMatch(/📺|reklam|ad\b|anuncio|anúncio|werbung|\bpub\b|реклам|iklan/i);
      }
    }
    expect(offerLabel('watchLife', true, 'tr')).toBe('🎁 +1 can');
    expect(offerLabel('skip', true, 'tr')).toBe('🎁 Seviyeyi geç');
    expect(offerLabel('watchWake', true, 'en')).toBe('🎁 Wake all');
  });

  it('never shows an interstitial', () => {
    for (let level = 1; level < 200; level++) expect(pacing.shouldShowInterstitial(level, 99, true)).toBe(false);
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
