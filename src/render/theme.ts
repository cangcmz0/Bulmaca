import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';

/** Blender-rendered room backgrounds, one per theme in THEMES order (scripts/blender/rooms.py). */
const ROOMS = import.meta.glob('../assets/rooms/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const roomUrl = (i: number): string => ROOMS[`../assets/rooms/${i}.webp`] ?? '';

export type Motif = 'paws' | 'leaves' | 'stars' | 'fish' | 'hearts' | 'yarn' | 'clouds' | 'dots' | 'bubbles';

export interface Theme {
  bgTop: string;
  bgBottom: string;
  board: string;
  tileA: string;
  tileB: string;
  tileEdge: string;
  ink: string;
  accent: string;
  /** Wallpaper pattern behind everything. */
  motif: Motif;
  /** Dark room: light status-bar icons and a fainter wallpaper. */
  dark?: boolean;
}

/** Rooms the game moves between: a different one every level keeps long sessions feeling fresh. */
export const THEMES: Theme[] = [
  { bgTop: '#ffeedd', bgBottom: '#ffd2b3', board: '#e9b48b', tileA: '#fff6ec', tileB: '#ffe7d2', tileEdge: '#d79a6e', ink: '#5a3d33', accent: '#ff7b54', motif: 'paws' },
  { bgTop: '#e6f7dc', bgBottom: '#bfe5a8', board: '#93c77e', tileA: '#f5fcee', tileB: '#e3f4d4', tileEdge: '#72a95f', ink: '#34502b', accent: '#ff8a3d', motif: 'leaves' },
  { bgTop: '#3a4179', bgBottom: '#1f2450', board: '#555ea3', tileA: '#eeeaff', tileB: '#ddd7fb', tileEdge: '#3f4689', ink: '#fff6e8', accent: '#ffcf4a', motif: 'stars', dark: true },
  { bgTop: '#e2f7f3', bgBottom: '#b8e6de', board: '#7ccbbf', tileA: '#f4fffd', tileB: '#e0f6f2', tileEdge: '#5aaea2', ink: '#24504a', accent: '#ff6f61', motif: 'fish' },
  { bgTop: '#ffe9f2', bgBottom: '#f8c6db', board: '#e79bbb', tileA: '#fff5f9', tileB: '#ffe3ee', tileEdge: '#cd7c9f', ink: '#5b2e43', accent: '#7c5cff', motif: 'hearts' },
  { bgTop: '#f1ebff', bgBottom: '#d8cbff', board: '#b39de6', tileA: '#fbf8ff', tileB: '#ece5ff', tileEdge: '#9580cc', ink: '#3f2f66', accent: '#ff7eb0', motif: 'yarn' },
  { bgTop: '#e5f3ff', bgBottom: '#bcdcff', board: '#8dbbe8', tileA: '#f7fbff', tileB: '#e3f0ff', tileEdge: '#6d9ccc', ink: '#21456b', accent: '#ff9f43', motif: 'clouds' },
  { bgTop: '#fff9dc', bgBottom: '#ffe69a', board: '#e6c463', tileA: '#fffdf2', tileB: '#fff3cc', tileEdge: '#c9a546', ink: '#5c4614', accent: '#ff6b6b', motif: 'dots' },
  { bgTop: '#ffe6dc', bgBottom: '#ffbca5', board: '#ee9479', tileA: '#fff7f3', tileB: '#ffe6dc', tileEdge: '#d27659', ink: '#5e2c1f', accent: '#3fa7a0', motif: 'bubbles' },
];

let current = -1;

/** Screenshots and tests can pin one room (?theme=N). */
let pinned = -1;
export function pinTheme(i: number): void {
  if (i >= 0 && i < THEMES.length) pinned = current = i;
}

/** A different room from the one before, picked at random. */
export function nextTheme(): Theme {
  if (pinned >= 0) return THEMES[pinned];
  let i = Math.floor(Math.random() * THEMES.length);
  if (i === current) i = (i + 1 + Math.floor(Math.random() * (THEMES.length - 1))) % THEMES.length;
  current = i;
  return THEMES[i];
}

/** The room showing now (a random one before the first level). */
export function currentTheme(): Theme {
  return current < 0 ? nextTheme() : THEMES[current];
}

const W = (fill: string) => `fill='${fill}'`;

/** One wallpaper tile (64×64) per motif, two copies offset for a scattered look. */
function tile(m: Motif, c: string): string {
  const f = W(c);
  const shapes: Record<Motif, string> = {
    paws: `<g ${f}><ellipse cx='16' cy='20' rx='6' ry='5'/><circle cx='9.5' cy='13' r='2.6'/><circle cx='14' cy='9.5' r='2.6'/><circle cx='19' cy='9.5' r='2.6'/><circle cx='23' cy='13' r='2.6'/></g>`
      + `<g ${f} transform='rotate(-25 46 46)'><ellipse cx='46' cy='50' rx='6' ry='5'/><circle cx='39.5' cy='43' r='2.6'/><circle cx='44' cy='39.5' r='2.6'/><circle cx='49' cy='39.5' r='2.6'/><circle cx='53' cy='43' r='2.6'/></g>`,
    leaves: `<g ${f}><path d='M10 24 Q12 8 26 8 Q24 22 10 24Z'/><path d='M40 56 Q42 40 56 40 Q54 54 40 56Z'/></g>`,
    stars: `<g ${f}><path d='M16 6 l3 7 7 .6 -5.4 4.6 1.7 7 -6.3 -3.8 -6.3 3.8 1.7 -7 -5.4 -4.6 7 -.6z'/><circle cx='48' cy='44' r='1.8'/><circle cx='38' cy='56' r='1.2'/><circle cx='56' cy='22' r='1.2'/></g>`,
    fish: `<g ${f}><ellipse cx='16' cy='16' rx='8' ry='5'/><path d='M23 16 l7 -5 v10z'/><ellipse cx='46' cy='48' rx='8' ry='5'/><path d='M39 48 l-7 -5 v10z'/></g>`,
    hearts: `<g ${f}><path d='M16 24 C4 16 9 6 16 12 C23 6 28 16 16 24Z'/><path d='M46 56 C36 49 40 41 46 46 C52 41 56 49 46 56Z'/></g>`,
    yarn: `<g ${f}><circle cx='16' cy='16' r='8'/><circle cx='48' cy='48' r='6'/></g><g fill='none' stroke='${c}' stroke-width='1.6'><path d='M24 16 Q34 22 40 44'/></g>`,
    clouds: `<g ${f}><ellipse cx='16' cy='18' rx='11' ry='5'/><circle cx='12' cy='14' r='5'/><circle cx='19' cy='12' r='6'/><ellipse cx='48' cy='50' rx='9' ry='4'/><circle cx='45' cy='47' r='4'/><circle cx='51' cy='45' r='5'/></g>`,
    dots: `<g ${f}><circle cx='16' cy='16' r='4'/><circle cx='48' cy='48' r='4'/></g>`,
    bubbles: `<g fill='none' stroke='${c}' stroke-width='2'><circle cx='16' cy='16' r='7'/><circle cx='46' cy='46' r='4'/><circle cx='54' cy='30' r='2.5'/></g>`,
  };
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'>${shapes[m]}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function applyTheme(theme: Theme): void {
  const r = document.documentElement.style;
  r.setProperty('--bg-top', theme.bgTop);
  r.setProperty('--bg-bottom', theme.bgBottom);
  r.setProperty('--ink', theme.ink);
  r.setProperty('--accent', theme.accent);
  r.setProperty('--board', theme.board);
  r.setProperty('--wallpaper', tile(theme.motif, theme.dark ? 'rgba(255,255,255,0.13)' : 'rgba(255,255,255,0.42)'));
  // the painted room on top; the gradient and pattern show until (or if) the picture loads
  const room = roomUrl(THEMES.indexOf(theme));
  r.setProperty('--room', room ? `url("${room}")` : 'none');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.bgBottom);
  // status-bar icons that stay readable on the room's colours, whatever the phone's dark mode
  if (Capacitor.isNativePlatform()) {
    void SystemBars.setStyle({ style: theme.dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => undefined);
  }
}
