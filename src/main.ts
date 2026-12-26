import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-ext-500.css';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/fredoka/latin-ext-600.css';
import nunitoCyrillic from '@fontsource/nunito/files/nunito-cyrillic-700-normal.woff2';
import './style.css';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { GameState } from './core/game';
import { BOSS_EVERY, INTRO, TOTAL_LEVELS, dailyLevel, generateLevel, kindFor } from './core/generator';
import type { Cat, CatKind } from './core/types';
import { AD_OFFERS, countWord, fmtNum, Key, LANG, localName, offerLabel, t } from './i18n';
import { ads } from './platform/ads';
import { haptics, sfx, vibrate } from './platform/audio';
import { CATALOG, CatalogItem, HINT_COST, ProductId, item } from './platform/catalog';
import { COLLECTION, CollectionCat, boughtCoats, buyCat, findCat, isOwned, skinFor } from './platform/collection';
import { RANKS, rankOf } from './platform/rank';
import { adStarsLeft, freeHintsLeft, grantAdStars, takeFreeHints } from './platform/adStars';
import { DAILY_STARS, STARS_PER_HINT, affordableHints, earnedStars, spendableStars, tradeStars } from './platform/stars';
import { MONET, pacing } from './platform/monetization';
import { store } from './platform/store';
import { askReview, rateApp, shareApp, shouldAskReview } from './platform/social';
import { load, save, todayKey, yesterdayKey } from './platform/storage';
import { voiceOf } from './render/cat';
import { HomeScene } from './render/home';
import { playIntroDemo } from './render/introDemo';
import { BoardRenderer } from './render/renderer';
import { applyTheme, currentTheme, nextTheme, pinTheme } from './render/theme';
import { icons } from './ui/icons';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const data = load();
sfx.enabled = data.sound;
sfx.musicEnabled = data.music;
// decode the cat voices now, so the very first tap already meows
sfx.preload();
haptics.enabled = data.vibration;

/**
 * The privacy policy and terms ship inside the app (public/legal, copies of docs/*.html), so they
 * open offline and never depend on a website staying up. Play Console needs the same policy at a
 * public URL as well (see docs/PLAY-STORE.md).
 */
function openLegal(page: 'privacy-policy' | 'terms'): void {
  closeModal();
  $<HTMLIFrameElement>('legal-frame').src = `legal/${page}.html${LANG === 'tr' ? '' : '#english'}`;
  $('legal').classList.remove('hidden');
}
function closeLegal(): void {
  $('legal').classList.add('hidden');
  $<HTMLIFrameElement>('legal-frame').src = 'about:blank';
}
document.documentElement.lang = LANG;
document.title = t('title');
// Fredoka has no Cyrillic letters: they come from the rounded Nunito instead. One bold file serves
// every weight so Russian text looks as chunky as Fredoka, and the browser only downloads it when
// Cyrillic text is on screen (unicode-range).
try {
  document.fonts.add(new FontFace('PatiCyrillic', `url(${nunitoCyrillic})`, { weight: '100 900', unicodeRange: 'U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116' }));
} catch {
  /* old WebView without the FontFace API: system font */
}
document.querySelectorAll<HTMLElement>('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t as Key)));
document.querySelectorAll<HTMLElement>('[data-t-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.tAria as Key)));
$('back-btn').innerHTML = icons.back;
$('col-back').innerHTML = icons.back;
$('ranks-back').innerHTML = icons.back;
document.querySelector('.hint-icon')!.innerHTML = icons.bulb;

const renderer = new BoardRenderer($<HTMLCanvasElement>('board'));
renderer.onCatLeave = (coat) => sfx.leave(voiceOf(coat));
const scene = new HomeScene($<HTMLCanvasElement>('home-scene'), (kind, coat) => {
  sfx.unlock();
  if (kind === 'meow') sfx.mew(voiceOf(coat));
  else sfx.wake();
  vibrate(10);
});

/** Blender-rendered collection portraits (scripts/blender/cats.py). */
const PORTRAITS = import.meta.glob('./assets/cats/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const portrait = (id: string): string => PORTRAITS[`./assets/cats/${id}.webp`] ?? '';
const catName = (c: CollectionCat): string => localName('cats', c.id, c.name);
const rankName = (i: number): string => localName('ranks', i, RANKS[i].name);
const RANK_ICONS = ['🐾', '🐱', '🧭', '✨', '🏅', '🦸', '🥇', '👑'];
let state: GameState | null = null;
let isDaily = false;
let dailyDate = new Date();
let winPending = false;
/** The level clock waits for the intro banner to finish. */
let clockStartsAt = 0;
/** Failed attempts per level this session, used to offer "skip level". */
const fails = new Map<number, number>();
/** Remove Ads: free rescues used in this level attempt (see MONET.noAdsRescuesPerLevel). */
let rescuesUsed = 0;
let combo = 0;
let lastExitAt = 0;
let levelStartedAt = 0;

// ---------------------------------------------------------------- screens

/** 100000 → "100.000" in Turkish, "100,000" in English. */
const fmt = (n: number): string => fmtNum(n);

/** Levels past the official count are "Master Mode" so the advertised count stays honest. */
function levelName(n: number): string {
  return n > TOTAL_LEVELS ? `${t('master')} ${fmt(n - TOTAL_LEVELS)}` : `${t('level')} ${fmt(n)}`;
}

function showScreen(id: 'home' | 'game' | 'collection' | 'ranks'): void {
  $('home').classList.toggle('hidden', id !== 'home');
  $('game').classList.toggle('hidden', id !== 'game');
  $('collection').classList.toggle('hidden', id !== 'collection');
  $('ranks').classList.toggle('hidden', id !== 'ranks');
  if (id === 'game') requestAnimationFrame(() => renderer.resize());
  if (id === 'home') scene.start();
  else scene.stop();
}

function refreshHome(): void {
  applyTheme(currentTheme());
  const n = data.level;
  const k = kindFor(n);
  const tag = k === 'hard' || k === 'boss' ? ` · ${t(k)}` : '';
  $('play-level').textContent = `${levelName(n)}${tag}`;
  $('stars-chip').textContent = `⭐ ${fmt(spendableStars(data))}`;
  $('stars-chip').setAttribute('aria-label', `${t('collection')}: ${spendableStars(data)} ${t('starsWord')}`);
  scene.setCoats(homeCoats());
  // the collection and the rank ladder each get a button of their own, with a nudge when a cat is affordable
  const ownedCount = COLLECTION.filter((c) => isOwned(data, c)).length;
  const canAdopt = COLLECTION.some((c) => !isOwned(data, c) && c.price <= spendableStars(data));
  $('cats-sub').textContent = canAdopt ? t('catsNew') : `${ownedCount}/${COLLECTION.length}`;
  $('cats-dot').classList.toggle('hidden', !canAdopt);
  const r = rankOf(data);
  $('ranks-sub').textContent = `${RANK_ICONS[r.index] ?? '🎖'} ${rankName(r.index)}`;
  // Progress card: the bar fills towards the next boss, a goal that is always close.
  $('pc-level').textContent = n <= TOTAL_LEVELS ? `${levelName(n)} / ${fmt(TOTAL_LEVELS)}` : levelName(n);
  const toBoss = Math.ceil(n / BOSS_EVERY) * BOSS_EVERY - n;
  $('pc-next').textContent = toBoss === 0 ? t('bossNext') : (toBoss === 1 ? t('bossIn1') : t('bossIn').replace('{n}', String(toBoss)));
  $('pc-fill').style.width = `${(((n - 1) % BOSS_EVERY) / (BOSS_EVERY - 1)) * 100}%`;
  const doneToday = data.dailyDone === todayKey();
  $('daily-label').textContent = doneToday ? t('dailyDone') : t('daily');
  const streakAlive = data.dailyDone === todayKey() || data.dailyDone === yesterdayKey();
  $('streak-label').textContent = streakAlive && data.streak > 0 ? `🔥 ${data.streak} ${countWord(data.streak, 'day')}` : '';
  const giftReady = data.giftDay !== todayKey();
  $('gift-label').textContent = `🎁 ${t('gift')}`;
  $('gift-sub').textContent = giftReady ? t('giftReady') : t('giftTomorrow');
  $('gift-btn').classList.toggle('ready', giftReady);
  $('settings-btn').innerHTML = icons.gear;
}

// ---------------------------------------------------------------- game flow

function startLevel(n: number): void {
  isDaily = n < 1;
  // the daily puzzle belongs to the day it was opened, even if it is solved after midnight
  dailyDate = new Date();
  // A boss comes in two waves; a player who already beat wave 1 of this boss retries from wave 2.
  const boss = !isDaily && kindFor(n) === 'boss';
  if (bossCheckpoint !== n) bossCheckpoint = null;
  const level = isDaily ? dailyLevel(dailyDate) : boss ? generateLevel(n, 0, bossCheckpoint === n ? 2 : 1) : generateLevel(n);
  state = new GameState(level);
  winPending = false;
  rescuesUsed = 0;
  sfx.newLevel(level.number);
  // a different room every time a level starts
  const theme = nextTheme();
  applyTheme(theme);
  showScreen('game');
  // cats bought in the collection turn up in levels, the same ones each time a level is played
  const bought = boughtCoats(data);
  const key = isDaily ? Number(todayKey(dailyDate).replace(/-/g, '')) : level.number;
  renderer.skin = (id, coat) => skinFor(key, id, coat, bought);
  renderer.setState(state, theme);
  $('level-label').textContent = isDaily ? t('daily') : levelName(n);
  setTip(n === 1 ? 'tutorial1' : reminderFor(level), true);
  renderHearts();
  renderProgress();
  renderHints();
  renderKind();
  renderTimer();
  renderWake();
  combo = 0;
  levelStartedAt = performance.now();
  if (!isDaily) maybeIntro(n);
  else {
    // the daily is a late-game board: explain any special cat the player hasn't met yet, one card each
    const present = new Set(level.cats.map((c) => c.kind));
    showIntros((Object.keys(INTRO_TEXT) as (keyof typeof INTRO_TEXT)[]).filter((k) => present.has(k) && !data.seenKinds.includes(k)));
  }
}

const INTRO_TEXT: Record<Exclude<CatKind, 'normal'>, [Key, Key]> = {
  sleepy: ['newSleepyTitle', 'newSleepyText'],
  scared: ['newScaredTitle', 'newScaredText'],
  spin: ['newSpinTitle', 'newSpinText'],
};

/** First time a special cat shows up, explain it on a card (the clock waits while it is open). */
function maybeIntro(n: number): void {
  const kind = (Object.keys(INTRO) as (keyof typeof INTRO)[]).find((k) => INTRO[k] === n);
  if (!kind || data.seenKinds.includes(kind)) return;
  showIntros([kind]);
}

/**
 * Intro cards for the given kinds, one after another. Each card plays a short looping demo of the
 * rule, and its button only wakes up after a moment so a quick tap can't skip it unread. Once it
 * closes, the cats of that kind on the board are spotlighted.
 */
function showIntros(kinds: (keyof typeof INTRO_TEXT)[]): void {
  const [kind, ...rest] = kinds;
  if (!kind) return;
  if (!data.seenKinds.includes(kind)) data.seenKinds.push(kind);
  save(data);
  const [title, text] = INTRO_TEXT[kind];
  const forState = state;
  openModal('<canvas class="intro-demo" id="intro-art" width="400" height="240"></canvas>', t(title), t(text), [
    {
      label: t('gotIt'), primary: true,
      run: () => {
        closeModal();
        if (state && state === forState) {
          renderer.spotlight([...state.cats.values()].filter((c) => c.kind === kind).map((c) => c.id), 3200);
        }
        showIntros(rest);
      },
    },
  ]);
  playIntroDemo($<HTMLCanvasElement>('intro-art'), kind, renderer.accent);
  const btn = $('modal-actions').querySelector('button');
  if (btn) {
    btn.disabled = true;
    btn.classList.add('wait');
    window.setTimeout(() => { btn.disabled = false; btn.classList.remove('wait'); }, 1400);
  }
}

function renderWake(): void {
  $('wake-btn').classList.toggle('hidden', !state || state.asleep.size === 0);
}

function comboText(n: number): string | null {
  if (n >= 10) return `${t('combo10')} x${n}!`;
  if (n >= 6) return `${t('combo6')} x${n}!`;
  if (n >= 3) return `${t('combo3')} x${n}!`;
  return null;
}

function renderKind(): void {
  if (!state) return;
  const { kind, timeLimit } = state.level;
  const badge = $('kind-badge');
  const shown = kind === 'easy' || kind === 'hard' || kind === 'boss';
  badge.className = `badge ${kind}${shown ? '' : ' hidden'}`;
  const wave = state.level.wave;
  if (shown) badge.textContent = wave ? `${t(kind)} ${wave}/2` : t(kind);
  const banner = $('banner');
  clockStartsAt = performance.now();
  if (kind === 'hard' || kind === 'boss') {
    $('banner-title').textContent = t(wave === 2 ? 'wave2Banner' : kind === 'boss' ? 'bossBanner' : 'hardBanner');
    $('banner-sub').textContent = wave === 2 ? t('wave2Sub') : kind === 'boss' ? t('bossSub') : timeLimit ? t('timedSub') : '';
    banner.className = `banner ${kind}`;
    // restart the CSS animation
    void banner.offsetWidth;
    clockStartsAt += 1600;
    const forState = state;
    // only hide this level's banner (a quick restart shows a fresh one)
    window.setTimeout(() => { if (state === forState) banner.classList.add('hidden'); }, 1600);
  } else {
    banner.className = 'banner hidden';
  }
}

let lastTimerText = '';
function renderTimer(): void {
  const el = $('timer');
  if (!state || state.timeLeft === null) {
    el.classList.add('hidden');
    lastTimerText = '';
    return;
  }
  const s = Math.ceil(state.timeLeft);
  const text = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  if (text === lastTimerText) return;
  if (s <= 5 && s > 0 && lastTimerText) sfx.click();
  lastTimerText = text;
  el.textContent = text;
  el.classList.remove('hidden');
  el.classList.toggle('low', s <= 10);
}

/** True while an ad or the Play payment sheet covers the game: the clock and spinners hold. */
let adShowing = false;

function clockRunning(now: number): boolean {
  return !!state && !winPending && !adShowing && now >= clockStartsAt &&
    $('modal').classList.contains('hidden') && $('ad').classList.contains('hidden') &&
    !$('game').classList.contains('hidden');
}

/** An ad offer's label: "📺 Watch ad, …", or a "🎁 …" gift for Remove Ads owners. */
const adOffer = (key: (typeof AD_OFFERS)[number]): string => offerLabel(key, data.noAds);

/**
 * In-level rescue (+1 life, +30 s, undo, wake all) behind a rewarded ad, or free with Remove Ads
 * up to MONET.noAdsRescuesPerLevel times per attempt. `fallback` runs when no reward came.
 */
function rescueAction(key: (typeof AD_OFFERS)[number], apply: () => void, fallback: () => void): Action[] {
  if (data.noAds && rescuesUsed >= MONET.noAdsRescuesPerLevel) return [];
  return [{
    label: adOffer(key), primary: true,
    run: async () => {
      closeModal();
      if (state && (await watchRewarded(true))) {
        if (data.noAds) rescuesUsed++;
        apply();
      } else fallback();
    },
  }];
}

/**
 * Plays a rewarded ad. `failOpen`: give the reward anyway when no ad can be shown (offline, no fill),
 * used for one-off rescues inside a level; rewards that can be saved up (hints, gift, skips) need a
 * real ad, otherwise they would be free without limit offline.
 */
async function watchRewarded(failOpen: boolean): Promise<boolean> {
  // Remove Ads takes every ad away: the reward simply comes (callers keep their own limits)
  if (data.noAds) return true;
  // Always tell the player an ad is coming, never spring it on them. The cover blocks the board and
  // buttons until the ad is over, so nothing can change underneath it.
  const cover = $('ad-wait');
  cover.classList.remove('hidden');
  adShowing = true;
  const before = state;
  let result: Awaited<ReturnType<typeof ads.showRewarded>> = 'unavailable';
  try {
    await new Promise((r) => window.setTimeout(r, 1100));
    result = await ads.showRewarded();
  } finally {
    adShowing = false;
    cover.classList.add('hidden');
  }
  if (state !== before) return false;
  if (result === 'earned') pacing.rewardedWatched();
  if (result === 'unavailable') {
    if (failOpen) return true;
    showNotice(t('noAdNow'), 2200);
    return false;
  }
  return result === 'earned';
}

/**
 * For the first levels after a special cat is introduced, a one-line reminder of its rule. Rules
 * that look like bugs when forgotten (scared cats run backwards) come first.
 */
function reminderFor(level: { cats: Cat[]; number: number }): Key | null {
  if (isDaily) return null;
  const has = (k: CatKind) => level.cats.some((c) => c.kind === k);
  const order: [CatKind, Key][] = [['scared', 'remindScared'], ['spin', 'remindSpin'], ['sleepy', 'remindSleepy']];
  // on the level that introduces a cat, its own rule comes first
  order.sort(([a], [b]) => Number(INTRO[b as keyof typeof INTRO] === level.number) - Number(INTRO[a as keyof typeof INTRO] === level.number));
  for (const [kind, key] of order) {
    if (!has(kind) || (data.reminders[kind] ?? 0) >= 10) continue;
    data.reminders[kind] = (data.reminders[kind] ?? 0) + 1;
    save(data);
    return key;
  }
  return null;
}

let tipKey: Key | null = null;
/**
 * The tip sits above the board, so it keeps its place for the rest of the level once shown: a tip
 * changing or going away mid-level must not move the board under the player's finger.
 */
function setTip(key: Key | null, levelStart = false): void {
  tipKey = key;
  const tip = $('tip');
  if (levelStart) tip.classList.toggle('hidden', !key);
  else if (key) tip.classList.remove('hidden');
  tip.classList.toggle('tip-gone', !key);
  if (key) tip.textContent = t(key);
}

function renderHearts(popIndex = -1): void {
  if (!state) return;
  const max = Math.max(3, state.lives);
  let html = '';
  for (let i = 0; i < max; i++) {
    const lost = i >= state.lives;
    html += `<span class="${lost ? 'lost' : ''} ${i === popIndex ? 'pop' : ''}">${icons.heart}</span>`;
  }
  $('hearts').innerHTML = html;
}

function renderProgress(): void {
  if (!state) return;
  const done = state.total - state.cats.size;
  $('progress-fill').style.width = `${(done / state.total) * 100}%`;
  $('progress-label').textContent = `${state.cats.size} ${countWord(state.cats.size, 'cat')}`;
}

function renderHints(): void {
  $('hint-count').textContent = data.hints > 0 ? String(data.hints) : '+';
}

$('board').addEventListener('pointerdown', (e) => {
  sfx.unlock();
  // no moves while the hard/boss banner holds the clock: they would be free time
  if (!state || winPending || performance.now() < clockStartsAt) return;
  const cell = renderer.cellAt(e.clientX, e.clientY);
  if (!cell) return;
  const cat = state.catAt(cell.x, cell.y);
  if (!cat || renderer.isMoving(cat.id)) return;
  const res = state.tap(cell.x, cell.y);
  if (res.kind === 'wake') {
    renderer.wake(res.cat);
    sfx.wake();
    vibrate(10);
    renderWake();
  } else if (res.kind === 'exit') {
    renderer.exit(res.cat, res.dir);
    if (res.cat.kind === 'spin') renderer.whirl(res.cat, res.turned);
    sfx.escape();
    vibrate(8);
    renderProgress();
    const now = performance.now();
    combo = now - lastExitAt < 1600 ? combo + 1 : 1;
    lastExitAt = now;
    const label = comboText(combo);
    if (label) {
      const { px, py } = renderer.cellCenter(res.cat.x, res.cat.y);
      renderer.floatText(px, py - 20, label, combo >= 10 ? '#ff6fa8' : combo >= 6 ? '#ffcf4a' : '#ffffff');
    }
    if (tipKey === 'wrongMove') setTip(null);
    if (state.won) winPending = true;
    else scheduleTrapCheck();
  } else if (res.kind === 'bump') {
    combo = 0;
    renderer.bump(res.cat, res.dir, res.steps);
    const delay = Math.max(60, (res.steps / 16) * 1000);
    const bumpedIn = state;
    window.setTimeout(() => {
      if (state !== bumpedIn) return; // left the level mid-bump
      sfx.bump(res.cat.coat);
      vibrate(60);
      renderHearts(bumpedIn.lives);
    }, delay);
    if (state.level.number === 1) setTip('tutorial2');
    if (state.lost) window.setTimeout(() => showLose(), 900);
  }
});

/** The boss level whose first wave the player has beaten, so a retry starts at wave 2. */
let bossCheckpoint: number | null = null;

/** Wave 1 of a boss is cleared: the second, bigger board drops in, keeping lives and mistakes. */
function startBossWave2(): void {
  if (!state) return;
  const prev = state;
  const n = prev.level.number;
  bossCheckpoint = n;
  state = new GameState(generateLevel(n, 0, 2));
  state.lives = prev.lives;
  state.mistakes = prev.mistakes;
  winPending = false;
  renderer.setState(state, currentTheme());
  renderer.celebrate(false);
  sfx.newLevel(n);
  renderHearts();
  renderProgress();
  renderKind();
  renderTimer();
  renderWake();
  combo = 0;
}

function finishWin(): void {
  if (!state) return;
  if (state.level.kind === 'boss' && state.level.wave === 1) {
    startBossWave2();
    return;
  }
  winPending = false;
  if (state.level.kind === 'boss') bossCheckpoint = null;
  const stars = state.stars();
  const n = state.level.number;
  const boss = state.level.kind === 'boss';
  const perfect = state.mistakes === 0;
  const secs = Math.round((performance.now() - levelStartedAt) / 1000);
  const statsLine = `⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} · ${state.mistakes} ${countWord(state.mistakes, 'mistake')}`;
  renderer.celebrate(boss || perfect);
  sfx.win(perfect);
  const rankBefore = rankOf(data).index;
  let dailyBonus = 0;
  if (isDaily) {
    const today = todayKey(dailyDate);
    if (data.dailyDone !== today) {
      data.streak = data.dailyDone === yesterdayKey(dailyDate) ? data.streak + 1 : 1;
      data.dailyDone = today;
      dailyBonus = DAILY_STARS;
      data.bonusStars += DAILY_STARS;
    }
  } else {
    data.stars[n] = Math.max(data.stars[n] ?? 0, stars);
    data.level = Math.max(data.level, n + 1);
    data.levelsSinceAd++;
    data.wins++;
    if (boss) {
      data.hints += MONET.bossHintReward;
      data.bonusStars += MONET.bossStarReward;
    }
  }
  fails.delete(n);
  save(data);
  renderHints();
  const rankNow = rankOf(data);
  const rankUp = rankNow.index > rankBefore ? t('newRank').replace('{name}', rankName(rankNow.index)) : '';
  const withRank = (text: string) => [rankUp, text].filter(Boolean).join('\n');
  const wonState = state;
  window.setTimeout(() => {
    // The player may have left (back button, home) before the card appeared: don't show it then.
    if (state !== wonState || $('game').classList.contains('hidden')) return;
    const art = [1, 2, 3].map((i) => `<span class="star ${i > stars ? 'off' : ''}">${icons.star}</span>`).join('');
    if (n === TOTAL_LEVELS) {
      openModal(art, t('finalTitle'), withRank(t('finalText')), [
        { label: t('toMaster'), primary: true, run: () => void nextLevel(n + 1) },
        { label: t('home'), run: goHome },
      ], statsLine);
    } else if (isDaily) {
      const daily = [data.streak > 0 ? `🔥 ${data.streak} ${countWord(data.streak, 'day')}` : '', dailyBonus ? t('dailyStars').replace('{n}', String(dailyBonus)) : '']
        .filter(Boolean).join(' · ');
      openModal(art, t('winDaily'), withRank(daily), [
        { label: t('home'), primary: true, run: goHome },
      ], statsLine);
    } else if (boss) {
      // Rewarded "multiply your prize" right after a win is the best-performing ad slot in puzzles.
      openModal(art, t('bossWin'), withRank(t('bossReward')), [
        {
          label: adOffer('tripleReward'), primary: true,
          run: async () => {
            closeModal();
            if (await watchRewarded(false)) {
              data.hints += MONET.bossHintReward * (MONET.bossRewardMultiplier - 1);
              data.bonusStars += MONET.bossStarReward * (MONET.bossRewardMultiplier - 1);
              save(data);
              renderHints();
              sfx.hint();
            }
            startLevel(n + 1);
          },
        },
        { label: t('next'), run: () => void nextLevel(n + 1) },
        { label: t('home'), run: goHome },
      ], statsLine);
    } else {
      const actions: Action[] = [{ label: t('next'), primary: true, run: () => void nextLevel(n + 1) }];
      // An optional bonus every few wins: revenue the player chooses, never forced.
      if (data.wins % MONET.bonusOfferEvery === 0) {
        // by turns: a hint, then stars for the collection
        const forStars = (data.wins / MONET.bonusOfferEvery) % 2 === 0;
        actions.push({
          label: forStars ? adOffer('bonusStars').replace('{n}', String(MONET.bonusStars)) : adOffer('bonusHint'),
          run: async () => {
            closeModal();
            if (await watchRewarded(false)) {
              if (forStars) {
                data.bonusStars += MONET.bonusStars;
                showNotice(t('starsAdded').replace('{n}', String(MONET.bonusStars)), 1600, true);
              } else {
                data.hints += 1;
              }
              save(data);
              renderHints();
              sfx.hint();
            }
            startLevel(n + 1);
          },
        });
      }
      actions.push({ label: t('home'), run: goHome });
      openModal(art, perfect ? t('perfect') : t('winTitle'), withRank(''), actions, statsLine);
    }
    // A natural moment for Google Play's review sheet: a good win, the card already up, no ad next.
    if (!isDaily && shouldAskReview(data.wins, data.reviewAsks, stars)) {
      window.setTimeout(() => {
        if (state !== wonState || $('game').classList.contains('hidden')) return; // moved on: try after a later win
        data.reviewAsks++;
        save(data);
        void askReview();
      }, 900);
    }
  }, 650);
}

async function nextLevel(n: number): Promise<void> {
  closeModal();
  if (shouldOfferStarter(n)) {
    // The one well-timed offer: engaged players, at most every 3 days, never mid-level.
    data.starterShownAt = Date.now();
    save(data);
    openModal('<span class="big-emoji">🎁</span>', t('starterTitle'), t('starterText'), [
      { label: `${t('prodStarter')} · ${store.price('starter_pack')}`, primary: true, run: async () => { await buy('starter_pack'); startLevel(n); } },
      { label: t('noThanks'), run: () => { closeModal(); startLevel(n); } },
    ], t('shopNote'));
    return;
  }
  await maybeInterstitial(n);
  startLevel(n);
}

/** Between levels only (after a win, or on "retry" after a loss), never mid-level; pacing decides. */
async function maybeInterstitial(n: number): Promise<void> {
  if (!pacing.shouldShowInterstitial(n, data.levelsSinceAd, data.noAds)) return;
  adShowing = true;
  let shown = false;
  try { shown = await ads.showInterstitial(); } catch { /* never strand the player on a failed ad */ } finally { adShowing = false; }
  // the count only resets when an ad really played (none loaded = try again after the next level)
  if (shown) {
    data.levelsSinceAd = 0;
    save(data);
    pacing.interstitialShown();
  }
}

/** "Retry" after a loss: the lost attempt counts like a finished level, then the ad may show. */
async function retryAfterLoss(n: number): Promise<void> {
  closeModal();
  data.levelsSinceAd++;
  save(data);
  await maybeInterstitial(n);
  startLevel(n);
}

function showLose(firstTime = true): void {
  if (!state || !state.lost) return;
  const n = state.level.number;
  const reason = state.loseReason;
  if (reason === 'stuck') { showTrapped(firstTime); return; }
  if (firstTime) {
    sfx.lose();
    fails.set(n, (fails.get(n) ?? 0) + 1);
  }
  const actions: Action[] = [];
  if (reason === 'time') {
    actions.push(...rescueAction('watchTime', () => state!.addTime(MONET.rewardedSeconds), () => showLose(false)));
    actions.push(...hintAction(HINT_COST.time, 'whatTime', () => state!.addTime(MONET.rewardedSeconds)));
  } else {
    actions.push(...rescueAction('watchLife', () => { state!.addLife(MONET.rewardedLives); renderHearts(0); }, () => showLose(false)));
    actions.push(...hintAction(HINT_COST.life, 'whatLife', () => { state!.addLife(MONET.rewardedLives); renderHearts(0); }));
  }
  const tough = state.level.kind === 'hard' || state.level.kind === 'boss';
  if (!isDaily && tough && (fails.get(n) ?? 0) >= MONET.skipAfterFails) {
    actions.push({
      label: adOffer('skip'),
      run: async () => { closeModal(); if (await watchRewarded(false)) skipLevel(n); else showLose(false); },
    });
    actions.push(...hintAction(HINT_COST.skip, 'whatSkip', () => skipLevel(n)));
  }
  actions.push({
    label: t('retry'),
    run: () => { void retryAfterLoss(n); },
  });
  const copy: Record<string, [string, Key, Key]> = {
    time: ['<span class="big-emoji">⏰</span>', 'timeUpTitle', 'timeUpText'],
    lives: [icons.brokenHeart, 'loseTitle', 'loseText'],
  };
  const [art, title, text] = copy[reason ?? 'lives'];
  // free rescues used up (Remove Ads): "retry" becomes the main button
  if (!actions.some((a) => a.primary)) actions[actions.length - 1].primary = true;
  openModal(art, t(title), t(text), actions);
}

/**
 * Takes moves back until the position can be won again (usually one or two). One rewarded ad
 * buys the whole rewind, so getting stuck stays a lesson rather than a wall.
 */
function undoToWinnable(): void {
  if (!state) return;
  let guard = state.history.length;
  let culprit: Cat | undefined;
  do {
    const c = state.undo();
    if (!c) break;
    renderer.restore(c);
    culprit = c;
  } while (guard-- > 0 && state.hint().kind === 'doomed');
  // The last cat put back is the move that sealed the trap: mark it so the player tries elsewhere.
  if (culprit) {
    renderer.markWrong(culprit);
    setTip('wrongMove');
  }
  renderProgress();
  sfx.hint();
}

let trapCheck = 0;
/**
 * Right after a move, check whether it left the level unwinnable (spin cats locked so no order
 * can finish). If so, say it straight away instead of letting the player play on for nothing.
 */
function scheduleTrapCheck(): void {
  if (!state) return;
  const token = ++trapCheck;
  const exits = state.exits;
  const spinsLeft = [...state.cats.values()].some((c) => c.kind === 'spin');
  if (!spinsLeft && !state.stuck) return; // without spin cats the order can't trap you
  window.setTimeout(() => {
    if (!state || token !== trapCheck || state.exits !== exits || state.won || winPending) return;
    if (!$('modal').classList.contains('hidden') || !$('ad').classList.contains('hidden')) return;
    if (state.stuck || state.hint().kind === 'doomed') showTrapped(true);
  }, 650);
}

function showTrapped(firstTime: boolean): void {
  if (!state) return;
  const n = state.level.number;
  if (firstTime) {
    sfx.lose();
    vibrate(80);
    fails.set(n, (fails.get(n) ?? 0) + 1);
  }
  const actions: Action[] = [
    ...rescueAction('watchUndo', () => undoToWinnable(), () => showTrapped(false)),
    ...hintAction(HINT_COST.undo, 'whatUndo', () => undoToWinnable()),
  ];
  const tough = state.level.kind === 'hard' || state.level.kind === 'boss';
  if (!isDaily && tough && (fails.get(n) ?? 0) >= MONET.skipAfterFails) {
    actions.push({
      label: adOffer('skip'),
      run: async () => { closeModal(); if (await watchRewarded(false)) skipLevel(n); else showTrapped(false); },
    });
    actions.push(...hintAction(HINT_COST.skip, 'whatSkip', () => skipLevel(n)));
  }
  actions.push({ label: t('retry'), primary: !actions.some((a) => a.primary), run: () => { void retryAfterLoss(n); } });
  openModal('<span class="big-emoji">🪤</span>', t('trappedTitle'), t('trappedText'), actions, t(data.noAds ? 'trappedNoteFree' : 'trappedAdNote'));
}

$('hint-btn').addEventListener('click', () => {
  sfx.unlock();
  // no hints on a finished board (won, or the lose card is about to show)
  if (!state || state.won || state.lost) return;
  const h = state.hint();
  if (h.kind === 'doomed') {
    // Spin cats are turned so that no order can win from here: say so instead of burning a hint.
    showTrapped(false);
    return;
  }
  // a second tap while the same cat is still highlighted doesn't spend another hint
  if (renderer.isHinting(h.cat.id)) return;
  if (data.hints > 0) {
    data.hints--;
    save(data);
    renderHints();
    renderer.hint(h.cat);
    sfx.hint();
    return;
  }
  // Remove Ads: a few free "+2 hints" a day instead of the ad
  const freeLeft = data.noAds ? freeHintsLeft(data, todayKey()) : 0;
  const hintText = !data.noAds ? t('hintText')
    : freeLeft > 0 ? t('hintTextFree').replace('{n}', String(freeLeft)) : t('hintTextFreeDone');
  openModal(icons.bulb, t('hintTitle'), hintText, [
    ...(!data.noAds || freeLeft > 0 ? [{
      label: adOffer('watchHint'), primary: true,
      run: async () => {
        closeModal();
        if (data.noAds) {
          if (!takeFreeHints(data, todayKey())) return;
        } else if (await watchRewarded(false)) {
          data.hints += MONET.rewardedHints;
        } else return;
        save(data);
        renderHints();
        // they got hints for a hint: show it right away instead of making them tap again
        if (state && !state.won) $('hint-btn').click();
      },
    }] : []),
    ...(affordableHints(data) >= 1 ? [{
      label: t('starHint').replace('{n}', String(STARS_PER_HINT)),
      run: () => {
        closeModal();
        if (!tradeStars(data, 1)) return;
        save(data);
        renderHints();
        if (state && !state.won) $('hint-btn').click();
      },
    }] : []),
    { label: t('getHints'), run: openShop },
    { label: t('cancel'), run: closeModal },
  ]);
});

$('wake-btn').addEventListener('click', () => {
  sfx.unlock();
  if (!state || state.asleep.size === 0) return;
  openModal('<span class="big-emoji">😴</span>', t('wakeAllTitle'), t(data.noAds ? 'wakeAllTextFree' : 'wakeAllText'), [
    ...rescueAction('watchWake', () => {
      state!.wakeAll().forEach((c: Cat) => renderer.wake(c));
      renderWake();
      sfx.wake();
    }, () => {}),
    ...hintAction(HINT_COST.wake, 'whatWake', () => {
      state?.wakeAll().forEach((c: Cat) => renderer.wake(c));
      renderWake();
      sfx.wake();
    }),
    { label: t('cancel'), run: closeModal },
  ]);
});

$('gift-btn').addEventListener('click', () => {
  sfx.unlock();
  sfx.click();
  if (data.giftDay === todayKey()) return;
  const claim = (hints: number) => {
    data.hints += hints;
    save(data);
    renderHints();
    sfx.win();
    refreshHome();
  };
  // the gift is marked as taken before any ad plays, so it can't be claimed twice meanwhile
  const take = () => {
    if (data.giftDay === todayKey()) return false;
    data.giftDay = todayKey();
    save(data);
    return true;
  };
  openModal('<span class="big-emoji">🎁</span>', t('giftTitle'), t('giftText'), [
    {
      label: adOffer('giftTriple'), primary: true,
      run: async () => {
        closeModal();
        if (!take()) return;
        claim(MONET.dailyGiftHints * ((await watchRewarded(false)) ? MONET.dailyGiftMultiplier : 1));
      },
    },
    // with Remove Ads the triple gift is free, so a smaller choice would only be a trap
    ...(data.noAds ? [] : [{ label: t('giftTake'), run: () => { closeModal(); if (take()) claim(MONET.dailyGiftHints); } }]),
  ]);
});

// ---------------------------------------------------------------- shop & hint spending

/** "Spend N hints" option for a rescue card, offered only when the player has enough. */
function hintAction(cost: number, what: Key, apply: () => void): Action[] {
  if (data.hints < cost) return [];
  return [{
    label: (cost === 1 ? t('spendHint1') : t('spendHint').replace('{n}', String(cost))).replace('{what}', t(what)),
    run: () => {
      closeModal();
      data.hints -= cost;
      save(data);
      renderHints();
      apply();
    },
  }];
}

function skipLevel(n: number): void {
  data.stars[n] = Math.max(data.stars[n] ?? 0, 1);
  data.level = Math.max(data.level, n + 1);
  fails.delete(n);
  save(data);
  if (n === TOTAL_LEVELS) {
    // the last official level still ends with its own card, skipped or not
    openModal('<span class="big-emoji">🏆</span>', t('finalTitle'), t('finalText'), [
      { label: t('toMaster'), primary: true, run: () => void nextLevel(n + 1) },
      { label: t('home'), run: goHome },
    ]);
    return;
  }
  startLevel(n + 1);
}

function shouldOfferStarter(n: number): boolean {
  return !isDaily && n >= 15 && data.wins >= 12 && !data.noAds && store.available() && !!store.price('starter_pack') &&
    !data.purchased.includes('starter_pack') && Date.now() - data.starterShownAt > 3 * 86400000;
}

function productName(it: CatalogItem): string {
  if (it.id === 'starter_pack') return t('prodStarter');
  if (it.id === 'remove_ads') return t('prodNoAds');
  return t('prodHints').replace('{n}', String(it.hints));
}

function showNotice(text: string, ms = 1800, ok = false): void {
  const notice = $('ad-notice');
  notice.textContent = text;
  notice.classList.toggle('toast-ok', ok);
  notice.classList.remove('hidden');
  window.setTimeout(() => notice.classList.add('hidden'), ms);
}

async function openShop(): Promise<void> {
  sfx.click();
  // the game may have started offline: try Google Play again before giving up
  if (!store.available()) await store.init();
  if (!store.available()) {
    openModal('<span class="big-emoji">🛒</span>', t('shop'), t('shopUnavailable'), [{ label: t('close'), primary: true, run: closeModal }]);
    return;
  }
  const badgeText = { popular: t('badgePopular'), bestValue: t('badgeBest'), deal: t('badgeDeal') };
  const actions: Action[] = [];
  for (const it of CATALOG) {
    // Remove Ads and the starter pack disappear once ads are gone.
    if (!it.consumable && (data.noAds || data.purchased.includes(it.id))) continue;
    // a product Play didn't return (not set up yet, or not sold in this country) can't be bought
    if (!store.price(it.id)) continue;
    const name = productName(it);
    const badge = it.badge ? `<span class="badge-tag">${badgeText[it.badge]}</span>` : '';
    actions.push({
      label: `${name} ${store.price(it.id)}`,
      html: `<span>${name}${badge}</span><span class="price">${store.price(it.id)}</span>`,
      className: `btn btn-shop${it.badge === 'deal' ? ' featured' : ''}`,
      run: () => void buy(it.id),
    });
  }
  actions.push({ label: t('restore'), run: () => void restorePurchases(true) });
  actions.push({ label: t('close'), primary: true, run: closeModal });
  openModal('<span class="big-emoji">🛒</span>', t('shop'), '', actions, t('shopNote'));
}

async function buy(id: ProductId): Promise<void> {
  closeModal();
  // Google Play's payment sheet covers the game: hold the clock like during an ad.
  adShowing = true;
  let res: Awaited<ReturnType<typeof store.buy>>;
  try { res = await store.buy(id); } finally { adShowing = false; }
  if (res.status === 'ok') {
    grantPurchase(id, res.token, true);
    await store.finish(id, res.token);
  } else if (res.status === 'pending') showNotice(t('buyPending'), 3600);
  else if (res.status === 'owned') void restorePurchases(true);
  else if (res.status === 'error') showNotice(t('buyFailed'), 2600);
}

/**
 * Grants a paid purchase exactly once: hint packs once per purchase token (they can be bought again),
 * one-time products once ever. The save happens before the purchase is finished with Google Play.
 */
function grantPurchase(id: ProductId, token: string, announce: boolean): boolean {
  const it = item(id);
  if (it.consumable) {
    if (data.grantedTokens.includes(token)) return false;
    data.grantedTokens = [...data.grantedTokens, token].slice(-50);
  } else if (data.purchased.includes(it.id)) return false;
  grant(it, announce);
  return true;
}

/** Gives what a product contains. Owned products are granted once, even if restored again. */
function grant(it: CatalogItem, announce: boolean): void {
  if (!it.consumable && data.purchased.includes(it.id)) return;
  data.hints += it.hints;
  if (it.removesAds) data.noAds = true;
  if (!it.consumable) data.purchased.push(it.id);
  save(data);
  renderHints();
  // only repaint the home screen if it is the one showing (its theme would replace the level's)
  if (!$('home').classList.contains('hidden')) refreshHome();
  if (!announce) return;
  sfx.win();
  const text = it.removesAds ? t('noAdsDone') : t('hintsAdded').replace('{n}', String(it.hints));
  openModal('<span class="big-emoji">💛</span>', t('thanks'), text, [{ label: t('close'), primary: true, run: closeModal }],
    it.removesAds ? t('hintsAdded').replace('{n}', String(it.hints)) : '');
}

/**
 * Hands out anything Google Play holds that the game hasn't finished: Remove Ads after a reinstall,
 * a pending payment that went through later, or a purchase interrupted by the app closing. Runs at
 * launch, when the game comes back to the front, and from the shop's Restore button.
 */
let reconciling: Promise<void> | null = null;
function restorePurchases(manual: boolean): Promise<void> {
  if (manual) closeModal();
  reconciling ??= (async () => {
    for (const p of await store.purchases()) {
      const fresh = grantPurchase(p.id, p.token, false);
      if (fresh && item(p.id).consumable) showNotice(t('hintsAdded').replace('{n}', String(item(p.id).hints)), 2600, true);
      await store.finish(p.id, p.token, p.acknowledged);
    }
  })().finally(() => { reconciling = null; });
  return reconciling.then(() => { if (manual) showNotice(t('restored'), 1800, true); });
}

$('shop-btn').addEventListener('click', () => { sfx.unlock(); void openShop(); });

// ---------------------------------------------------------------- collection, ranks & star trades

/** Front cat = the chosen home cat; the two beside it are other cats the player owns. */
function homeCoats(): [number, number, number] {
  const owned = COLLECTION.filter((c) => isOwned(data, c));
  const front = owned.find((c) => c.id === data.homeCat) ?? owned[0];
  const rest = owned.filter((c) => c !== front).map((c) => c.coat);
  const pick = () => rest.splice(Math.floor(Math.random() * rest.length), 1)[0];
  return [front.coat, pick() ?? 1, pick() ?? 5];
}

function openCollection(): void {
  renderCollection();
  showScreen('collection');
  $('collection').querySelector('.col-scroll')!.scrollTop = 0;
}

function renderCollection(): void {
  const balance = spendableStars(data);
  $('col-stars').textContent = `⭐ ${fmt(balance)}`;
  const r = rankOf(data);
  $('rank-medal').textContent = RANK_ICONS[r.index] ?? '🎖';
  $('rank-name').textContent = rankName(r.index);
  $('rank-fill').style.width = `${Math.round(r.progress * 100)}%`;
  $('rank-next').textContent = r.next ? t('rankNext').replace('{name}', rankName(r.index + 1)).replace('{n}', fmt(r.next.stars)) : t('rankMax');
  const ownedCount = COLLECTION.filter((c) => isOwned(data, c)).length;
  const stat = (v: string, k: Key) => `<div><b>${v}</b><span>${t(k)}</span></div>`;
  $('col-stats').innerHTML = stat(fmt(data.level - 1), 'statLevels') + stat(fmt(earnedStars(data)), 'statStars') +
    stat(`${ownedCount}/${COLLECTION.length}`, 'statCats') + stat(`🔥 ${data.streak}`, 'statStreak');
  const trade = (id: string, n: number, key: Key) => {
    const b = $<HTMLButtonElement>(id);
    b.textContent = t(key).replace('{n}', String(n * STARS_PER_HINT));
    b.disabled = affordableHints(data) < n;
    b.onclick = () => {
      sfx.click();
      if (!tradeStars(data, n)) return;
      save(data);
      renderHints();
      sfx.hint();
      vibrate(15);
      showNotice(t('hintsAdded').replace('{n}', String(n)), 1400, true);
      renderCollection();
    };
  };
  trade('trade-1', 1, 'tradeOne');
  trade('trade-5', 5, 'tradeFive');
  // a few opt-in ads a day for stars: a steady way towards the next cat, never a grind
  const left = adStarsLeft(data, todayKey());
  const adBtn = $<HTMLButtonElement>('ad-stars');
  $('ad-stars-label').textContent = adOffer('adStars').replace('{n}', String(MONET.adStars));
  $('ad-stars-sub').textContent = left > 0 ? t('adStarsLeft').replace('{n}', String(left)) : t('adStarsDone');
  adBtn.disabled = left <= 0;
  adBtn.onclick = async () => {
    sfx.unlock();
    sfx.click();
    if (adStarsLeft(data, todayKey()) <= 0) return;
    if (!(await watchRewarded(false))) return;
    const got = grantAdStars(data, todayKey());
    if (!got) return;
    save(data);
    sfx.hint();
    vibrate(15);
    showNotice(t('starsAdded').replace('{n}', String(got)), 1600, true);
    if (!$('collection').classList.contains('hidden')) renderCollection();
  };
  $('col-count').textContent = `${ownedCount}/${COLLECTION.length}`;
  const grid = $('cat-grid');
  grid.innerHTML = '';
  for (const c of COLLECTION) {
    const owned = isOwned(data, c);
    const home = owned && c.id === (findCat(data.homeCat) ? data.homeCat : 'tarcin');
    const b = document.createElement('button');
    b.className = `cat-card${owned ? '' : balance >= c.price ? ' locked afford' : ' locked'}${home ? ' home' : ''}`;
    const tag = home ? '🏠' : owned ? `✓ ${t('yours')}` : `⭐ ${fmt(c.price)}`;
    b.innerHTML = `<img src="${portrait(c.id)}" alt="" loading="lazy"><span class="cat-name">${owned ? catName(c) : '???'}</span><span class="cat-tag">${tag}</span>`;
    b.setAttribute('aria-label', owned ? catName(c) : `${t('adopt').replace('{n}', String(c.price))}`);
    b.onclick = () => tapCollectionCat(c);
    grid.appendChild(b);
  }
}

function tapCollectionCat(c: CollectionCat): void {
  sfx.unlock();
  if (isOwned(data, c)) {
    data.homeCat = c.id;
    save(data);
    sfx.mew(voiceOf(c.coat));
    vibrate(10);
    showNotice(`${catName(c)} · ${t('onHome')}`, 1400, true);
    renderCollection();
    return;
  }
  const balance = spendableStars(data);
  const art = `<img class="adopt-art locked" src="${portrait(c.id)}" alt="">`;
  if (balance < c.price) {
    sfx.click();
    showNotice(t('needStars').replace('{n}', fmt(c.price - balance)), 1800);
    return;
  }
  sfx.click();
  openModal(art, t('adoptTitle'), t('adoptText'), [
    {
      label: t('adopt').replace('{n}', fmt(c.price)), primary: true,
      run: () => {
        if (buyCat(data, c.id) !== 'ok') { closeModal(); renderCollection(); return; }
        data.homeCat = c.id;
        save(data);
        sfx.mew(voiceOf(c.coat));
        vibrate(40);
        openModal(`<img class="adopt-art" src="${portrait(c.id)}" alt="">`, t('adopted').replace('{name}', catName(c)), t('adoptText'),
          [{ label: t('close'), primary: true, run: () => { closeModal(); renderCollection(); } }]);
        renderCollection();
      },
    },
    { label: t('cancel'), run: closeModal },
  ]);
}

function openRanks(): void {
  renderRanks();
  showScreen('ranks');
  const scroller = $('ranks').querySelector('.col-scroll')!;
  scroller.scrollTop = 0;
  // bring the player's own rung into view on short screens
  requestAnimationFrame(() => $('rank-ladder').querySelector('.current')?.scrollIntoView({ block: 'nearest' }));
}

function renderRanks(): void {
  $('ranks-stars').textContent = `⭐ ${fmt(spendableStars(data))}`;
  const r = rankOf(data);
  $('rk-medal').textContent = RANK_ICONS[r.index] ?? '🎖';
  $('rk-name').textContent = rankName(r.index);
  $('rk-fill').style.width = `${Math.round(r.progress * 100)}%`;
  $('rk-next').textContent = r.next ? t('rankNext').replace('{name}', rankName(r.index + 1)).replace('{n}', fmt(r.next.stars)) : t('rankMax');
  const earned = earnedStars(data);
  // highest rung on top, like a real ladder
  $('rank-ladder').innerHTML = RANKS.map((rk, i) => {
    const cls = i === r.index ? 'current' : i < r.index ? 'done' : 'locked';
    const sub = i === r.index ? `<small>${t('youAreHere')} · ⭐ ${fmt(earned)}</small>` : '';
    const right = i < r.index ? '✓' : i === r.index ? '' : `⭐ ${fmt(rk.stars)}`;
    return `<li class="rung ${cls}"><span class="rung-icon">${RANK_ICONS[i] ?? '🎖'}</span><span class="rung-name">${rankName(i)}${sub}</span><span class="rung-stars">${right}</span></li>`;
  }).reverse().join('');
}

$('stars-chip').addEventListener('click', () => { sfx.unlock(); sfx.click(); openCollection(); });
$('cats-btn').addEventListener('click', () => { sfx.unlock(); sfx.click(); openCollection(); });
$('ranks-btn').addEventListener('click', () => { sfx.unlock(); sfx.click(); openRanks(); });
$('col-back').addEventListener('click', () => { sfx.click(); goHome(); });
$('ranks-back').addEventListener('click', () => { sfx.click(); goHome(); });

function goHome(): void {
  // a win made just before leaving (cats still running off) still counts
  if (winPending && state?.won) finishWin();
  closeModal();
  state = null;
  refreshHome();
  showScreen('home');
}

$('back-btn').addEventListener('click', () => { sfx.click(); goHome(); });
$('play-btn').addEventListener('click', () => { sfx.unlock(); sfx.click(); startLevel(data.level); });
$('daily-btn').addEventListener('click', () => { sfx.unlock(); sfx.click(); startLevel(-1); });
function openSettings(): void {
  const onOff = (v: boolean) => (v ? t('on') : t('off'));
  const actions: Action[] = [
    {
      label: `${data.sound ? '🔊' : '🔈'} ${t('sound')}: ${onOff(data.sound)}`,
      run: () => { data.sound = !data.sound; sfx.enabled = data.sound; save(data); sfx.unlock(); sfx.click(); openSettings(); },
    },
    {
      label: `🎵 ${t('music')}: ${onOff(data.music)}`,
      run: () => { data.music = !data.music; save(data); sfx.unlock(); sfx.setMusic(data.music); openSettings(); },
    },
    {
      label: `📳 ${t('vibration')}: ${onOff(data.vibration)}`,
      run: () => { data.vibration = !data.vibration; haptics.enabled = data.vibration; save(data); vibrate(30); openSettings(); },
    },
    { label: t('rateApp'), run: () => { closeModal(); void rateApp(); } },
    { label: t('shareApp'), run: shareGame },
  ];
  // Required by Google's consent rules for players in the EU/UK.
  if (!data.noAds && ads.privacyOptionsRequired()) {
    actions.push({ label: t('privacyOptions'), run: async () => { closeModal(); await ads.showPrivacyOptions(); } });
  }
  if (!data.noAds) actions.push({ label: t('removeAdsSetting'), run: openShop });
  actions.push({ label: t('privacyPolicy'), run: () => openLegal('privacy-policy') });
  actions.push({ label: t('termsOfUse'), run: () => openLegal('terms') });
  actions.push({ label: t('close'), primary: true, run: closeModal });
  openModal(icons.gear.replace('<svg', '<svg class="settings-art"'), t('settings'), '', actions, `${t('title')} · ${t('version')} ${__APP_VERSION__}`);
}

/** Share sheet with a ready-made invite (the player can edit it in the app they pick). */
async function shareGame(): Promise<void> {
  closeModal();
  const text = t('shareText').replace('{n}', String(data.level));
  const result = await shareApp(t('title'), text, t('shareDialog'));
  if (result === 'copied') showNotice(t('shareCopied'), 2200);
}

/** The exit question on the home screen (Android back), so a stray tap never closes the game. */
function confirmExit(): void {
  openModal('<span class="big-emoji">🐾</span>', t('exitTitle'), t('exitText'), [
    { label: t('exitStay'), primary: true, run: closeModal },
    { label: t('exitLeave'), run: () => { closeModal(); void App.exitApp(); } },
  ]);
}

$('settings-btn').addEventListener('click', () => { sfx.unlock(); sfx.click(); openSettings(); });
$('legal-close').addEventListener('click', () => { sfx.click(); closeLegal(); openSettings(); });

// ---------------------------------------------------------------- Android integration

/** Android back: closes the top layer, leaves a level for home, and asks before leaving the game. */
function handleBack(): void {
  if (adShowing || !$('ad').classList.contains('hidden')) return; // never skip an ad (or a payment) with back
  if (!$('legal').classList.contains('hidden')) { closeLegal(); openSettings(); return; }
  if (!$('modal').classList.contains('hidden')) {
    // Back closes a card only when it has a harmless way out (settings, offers, intros).
    const title = $('modal-title').textContent ?? '';
    const blocking = [t('trappedTitle'), t('loseTitle'), t('timeUpTitle')].includes(title);
    // On a win card, back means "I'm done": go home rather than strand them on an empty board.
    if (state?.won) { goHome(); return; }
    if (!blocking) { closeModal(); return; }
    if (state) { closeModal(); startLevel(state.level.number); }
    return;
  }
  if (['game', 'collection', 'ranks'].some((id) => !$(id).classList.contains('hidden'))) { goHome(); return; }
  // home screen: ask first (back again, or "Keep playing", closes the question)
  confirmExit();
}

if (Capacitor.isNativePlatform()) {
  void App.addListener('backButton', handleBack);
  void App.addListener('pause', () => sfx.suspend());
  void App.addListener('resume', () => {
    sfx.resume();
    if (store.available()) void restorePurchases(false);
  });
}

// ---------------------------------------------------------------- modal

interface Action { label: string; primary?: boolean; run: () => void | Promise<void>; html?: string; className?: string }

function openModal(artHtml: string, title: string, text: string, actions: Action[], note = ''): void {
  $('modal-art').innerHTML = artHtml;
  $('modal-title').textContent = title;
  const p = $('modal-text');
  p.textContent = text;
  p.hidden = !text;
  const nt = $('modal-note');
  nt.textContent = note;
  nt.hidden = !note;
  const box = $('modal-actions');
  box.innerHTML = '';
  for (const a of actions) {
    const b = document.createElement('button');
    b.className = a.className ?? `btn ${a.primary ? 'btn-primary' : 'btn-ghost'}`;
    if (a.html) b.innerHTML = a.html;
    else b.textContent = a.label;
    b.setAttribute('aria-label', a.label);
    b.onclick = () => { sfx.click(); void a.run(); };
    box.appendChild(b);
  }
  $('modal').classList.remove('hidden');
}

function closeModal(): void {
  $('modal').classList.add('hidden');
}

// ---------------------------------------------------------------- loop

let lastFrame = performance.now();
function loop(now: number): void {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  // the board is only drawn while the game screen is showing (saves battery on the home screen)
  if (!$('game').classList.contains('hidden')) renderer.frame(now);
  if (winPending && renderer.catsVisible === 0) finishWin();
  if (state && clockRunning(now)) {
    if (state.tick(dt)) showLose();
    renderTimer();
  }
  requestAnimationFrame(loop);
}

refreshHome();
showScreen('home');
// Consent form (where required) and ad SDK start, after the first frame so launch stays quick.
requestAnimationFrame(() => {
  // Remove Ads owners never see an ad, so the ad SDK (and its consent form) never starts
  if (!data.noAds) void ads.init();
  // Prices from Google Play, then quietly restore Remove Ads on a new phone or after reinstall.
  void store.init().then(() => restorePurchases(false));
});
requestAnimationFrame(loop);

// Dev helpers: ?level=N jumps straight into a level, &time=S shortens its clock for testing,
// ?theme=N pins one room (store screenshots).
const params = new URLSearchParams(location.search);
if (params.has('theme')) { pinTheme(Number(params.get('theme'))); refreshHome(); }
const jump = Number(params.get('level'));
if (jump > 0) {
  startLevel(jump);
  const s = Number(params.get('time'));
  const st = state as GameState | null; // assigned inside startLevel, TS can't see it
  if (s > 0 && st && st.timeLeft !== null) st.timeLeft = s;
}
// Video capture (?zoom=3): render a 360x640 layout at 1080x1920 for promo recordings.
const zoom = Number(params.get('zoom'));
if (zoom > 1) {
  document.documentElement.style.zoom = String(zoom);
  document.documentElement.classList.add('narrow');
}
// Test hook for automated QA (?debug=1): exposes the live game to the test runner.
if (params.get('debug') === '1') {
  (window as unknown as Record<string, unknown>).__kk = {
    get state() { return state; },
    renderer,
    sfx,
    start: (n: number) => startLevel(n),
    back: handleBack,
  };
}
