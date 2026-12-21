/**
 * Every ad and reward knob in one place, so they can later come from Remote Config and be A/B
 * tested without touching game code.
 */
export const MONET = {
  /**
   * Forced ads are kept rare: they only follow a win (never a loss, never mid-level), start once
   * players are hooked, and back off for anyone who chose to watch a rewarded ad. Most revenue is
   * meant to come from opt-in rewarded ads, which players don't resent.
   */
  interstitialFromLevel: 6,  // 19 Ara (Gojira): ilk 5 bölümde reklam yok
  /** Won levels between interstitials. */
  interstitialEvery: (_level: number): number => 1,  // 19 Ara (Gojira): her kazanılan ve kaybedilen bölümden sonra
  /** Never two interstitials closer than this (quick levels stretch it to about one in 2-3 levels). */
  interstitialMinGapMs: 60_000,
  /** Someone who just watched a rewarded ad gets a break from interstitials. */
  quietAfterRewardedMs: 90_000,

  rewardedLives: 1,
  rewardedSeconds: 30,
  rewardedHints: 2,

  /** Free hints and stars for beating a boss (both waves); a rewarded ad multiplies them. */
  bossHintReward: 2,
  bossStarReward: 15,
  bossRewardMultiplier: 3,

  /** Offer "skip level for an ad" on hard/boss levels after this many failed attempts. */
  skipAfterFails: 2,

  /** Daily gift on the home screen: free hints once a day, a rewarded ad multiplies it. */
  dailyGiftHints: 1,
  dailyGiftMultiplier: 3,

  /** Every Nth won level the win card offers an optional ad: a hint and stars by turns. */
  bonusOfferEvery: 2,
  bonusStars: 5,

  /** "Watch an ad for stars" in the collection: a few a day, so it never turns into a grind. */
  adStars: 5,
  adStarsPerDay: 3,

  /**
   * Remove Ads takes every ad away, rewarded ones too. Offers that needed an ad give their reward
   * straight away instead, within limits so free rewards don't empty the game of challenge:
   */
  /** Free "+2 hints" from the hint button, times a day. */
  noAdsFreeHintsPerDay: 3,
  /** Free rescues (+1 life, +30 s, undo, wake all) per level attempt. */
  noAdsRescuesPerLevel: 3,
};

class AdPacing {
  private lastInterstitial = 0;
  private lastRewarded = 0;

  rewardedWatched(): void {
    this.lastRewarded = Date.now();
  }

  interstitialShown(): void {
    this.lastInterstitial = Date.now();
  }

  shouldShowInterstitial(level: number, levelsSinceAd: number, noAds: boolean): boolean {
    if (noAds || level < MONET.interstitialFromLevel) return false;
    if (levelsSinceAd < MONET.interstitialEvery(level)) return false;
    const now = Date.now();
    if (now - this.lastInterstitial < MONET.interstitialMinGapMs) return false;
    if (now - this.lastRewarded < MONET.quietAfterRewardedMs) return false;
    return true;
  }
}

export const pacing = new AdPacing();
