import { describe, expect, it } from 'vitest';
import { REVIEW_AT_WINS, STORE_URL, shouldAskReview } from './social';
import { sanitize } from './storage';

describe('in-app review timing', () => {
  it('asks once per milestone, after a good win', () => {
    expect(shouldAskReview(REVIEW_AT_WINS[0] - 1, 0, 3)).toBe(false);
    expect(shouldAskReview(REVIEW_AT_WINS[0], 0, 3)).toBe(true);
    expect(shouldAskReview(REVIEW_AT_WINS[0], 0, 2)).toBe(true);
    // already asked at this milestone
    expect(shouldAskReview(REVIEW_AT_WINS[0] + 5, 1, 3)).toBe(false);
    expect(shouldAskReview(REVIEW_AT_WINS[1], 1, 3)).toBe(true);
    // every milestone used: never again
    expect(shouldAskReview(10_000, REVIEW_AT_WINS.length, 3)).toBe(false);
  });

  it('waits for a 2+ star win instead of asking after a scrape', () => {
    expect(shouldAskReview(REVIEW_AT_WINS[0], 0, 1)).toBe(false);
    expect(shouldAskReview(REVIEW_AT_WINS[0] + 1, 0, 2)).toBe(true);
  });

  it('milestones are increasing', () => {
    for (let i = 1; i < REVIEW_AT_WINS.length; i++) expect(REVIEW_AT_WINS[i]).toBeGreaterThan(REVIEW_AT_WINS[i - 1]);
  });

  it('save keeps the review count sane', () => {
    expect(sanitize({}).reviewAsks).toBe(0);
    expect(sanitize({ reviewAsks: 2 }).reviewAsks).toBe(2);
    expect(sanitize({ reviewAsks: -3 }).reviewAsks).toBe(0);
    expect(sanitize({ reviewAsks: 'x' }).reviewAsks).toBe(0);
  });

  it('links to the Play listing of this app', () => {
    expect(STORE_URL).toBe('https://play.google.com/store/apps/details?id=com.patikac.game');
  });
});
