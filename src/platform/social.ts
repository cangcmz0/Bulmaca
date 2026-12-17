import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { AppReview } from '@capawesome/capacitor-app-review';

export const APP_ID = 'com.patikac.game';
export const STORE_URL = `https://play.google.com/store/apps/details?id=${APP_ID}`;

/**
 * Google Play's in-app review sheet is asked for after these many level wins, once each.
 * Google rations the sheet itself (it may not appear at all), so this only picks good moments:
 * a fresh win, never mid-level, never from a button.
 */
export const REVIEW_AT_WINS = [12, 40, 100] as const;

/** Ask after a win of 2+ stars once the next milestone is reached (a 1-star scrape waits for a better win). */
export function shouldAskReview(wins: number, asked: number, stars: number): boolean {
  const at = REVIEW_AT_WINS[asked];
  return at !== undefined && wins >= at && stars >= 2;
}

/** Opens the game's Play Store page (the Settings "Rate" button). */
export async function rateApp(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await AppReview.openAppStore({ androidStorePackageName: 'com.android.vending' });
      return;
    } catch { /* fall through to the web page */ }
  }
  window.open(STORE_URL, '_blank', 'noopener');
}

/** Google Play's own review sheet, shown over the game. Silently does nothing where unavailable. */
export async function askReview(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try { await AppReview.requestReview(); } catch { /* no Play Store, quota used up: nothing to do */ }
}

/**
 * The system share sheet with a ready-made message and the store link; the player can edit the
 * message in the app they pick. Without a share sheet (desktop browsers) the message is copied.
 */
export async function shareApp(title: string, text: string, dialogTitle: string): Promise<'shared' | 'copied' | 'failed'> {
  if (Capacitor.isNativePlatform()) {
    try {
      await Share.share({ title, text, url: STORE_URL, dialogTitle });
      return 'shared';
    } catch {
      return 'failed'; // includes the player closing the sheet
    }
  }
  const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
  if (nav.share) {
    try {
      await nav.share({ title, text, url: STORE_URL });
      return 'shared';
    } catch { /* closed, or not allowed here: copy instead */ }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${STORE_URL}`);
    return 'copied';
  } catch {
    return 'failed';
  }
}
