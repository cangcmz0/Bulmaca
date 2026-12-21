import { Rng } from './rng';
import { Cat, Dir, DX, DY, idx } from './types';

/** Builds an occupancy grid: cell index -> cat id, or -1. */
export function occupancy(w: number, h: number, cats: readonly Cat[]): Int32Array {
  const g = new Int32Array(w * h).fill(-1);
  for (const c of cats) g[idx(w, c.x, c.y)] = c.id;
  return g;
}

/** First cat met walking from (x, y) in direction d, or -1 if the way to the edge is clear. */
export function rayBlocker(w: number, h: number, grid: Int32Array, x0: number, y0: number, d: Dir): number {
  let x = x0 + DX[d];
  let y = y0 + DY[d];
  while (x >= 0 && y >= 0 && x < w && y < h) {
    const o = grid[idx(w, x, y)];
    if (o !== -1) return o;
    x += DX[d];
    y += DY[d];
  }
  return -1;
}

/** Ids of the cats right next to (x, y): up, right, down, left. A leaving spinner's whirl turns them. */
export function neighbours(w: number, h: number, grid: Int32Array, x: number, y: number): number[] {
  const out: number[] = [];
  for (let d = 0; d < 4; d++) {
    const nx = x + DX[d], ny = y + DY[d];
    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
    const o = grid[idx(w, nx, ny)];
    if (o !== -1) out.push(o);
  }
  return out;
}

/**
 * Direction a cat runs after `exits` cats have left the board.
 * Spin cats turn a quarter clockwise every time any cat leaves, so for them the order of moves
 * matters: that is what turns "find a free cat" into a real planning puzzle.
 */
export function dirAt(c: Cat, exits: number): Dir {
  if (c.kind === 'scared') return ((c.dir + 2) % 4) as Dir;
  if (c.kind === 'spin') return ((c.dir + exits) % 4) as Dir;
  return c.dir;
}

/** Returns the id of the first cat in this cat's path, or -1 if the way out is clear. */
export function firstBlocker(w: number, h: number, grid: Int32Array, cat: Cat, dir: Dir = dirAt(cat, 0)): number {
  return rayBlocker(w, h, grid, cat.x, cat.y, dir);
}

export function freeCats(w: number, h: number, cats: readonly Cat[], exits = 0): Cat[] {
  const grid = occupancy(w, h, cats);
  return cats.filter((c) => firstBlocker(w, h, grid, c, dirAt(c, exits)) === -1);
}

export interface SolveResult {
  solvable: boolean;
  /** Number of "waves": rounds where every free cat leaves at once. Higher = deeper puzzle. */
  depth: number;
  /** How many cats are blocked at the start. */
  blockedAtStart: number;
}

/**
 * Greedy peeling for boards without spin cats: removing a free cat only ever clears paths, so
 * this is an exact solvability test there. Boards with spin cats need findSolution().
 */
export function solve(w: number, h: number, cats: readonly Cat[]): SolveResult {
  const grid = occupancy(w, h, cats);
  let remaining = cats.slice();
  let depth = 0;
  let blockedAtStart = 0;
  while (remaining.length > 0) {
    const free = remaining.filter((c) => firstBlocker(w, h, grid, c) === -1);
    if (depth === 0) blockedAtStart = remaining.length - free.length;
    if (free.length === 0) return { solvable: false, depth, blockedAtStart };
    for (const c of free) grid[idx(w, c.x, c.y)] = -1;
    const freeIds = new Set(free.map((c) => c.id));
    remaining = remaining.filter((c) => !freeIds.has(c.id));
    depth++;
  }
  return { solvable: true, depth, blockedAtStart };
}

/** Greedy wave order as one flat sequence of cat ids (boards without spin cats). */
export function greedyOrder(w: number, h: number, cats: readonly Cat[]): number[] {
  const grid = occupancy(w, h, cats);
  let remaining = cats.slice();
  const order: number[] = [];
  while (remaining.length > 0) {
    const free = remaining.filter((c) => firstBlocker(w, h, grid, c) === -1);
    if (free.length === 0) break;
    for (const c of free) { grid[idx(w, c.x, c.y)] = -1; order.push(c.id); }
    const ids = new Set(free.map((c) => c.id));
    remaining = remaining.filter((c) => !ids.has(c.id));
  }
  return order;
}

export interface Search {
  /** Cat ids in a winning order, or null. */
  path: number[] | null;
  /** False when the node budget ran out before the search could finish. */
  complete: boolean;
}

/**
 * Depth-first search for a winning order, starting after `exits0` cats have already left.
 * Once no spin cats remain the rest is solved greedily (order no longer matters), so the search
 * only branches while spin cats are on the board. Failed states are memoised.
 */
export function findSolution(w: number, h: number, cats: readonly Cat[], exits0 = 0, limit = 30000): Search {
  // Two move orders, each with half the budget: when one gets lost in a big subtree the other
  // usually walks straight to a win.
  const a = searchOnce(w, h, cats, exits0, Math.ceil(limit / 2), 'spinFirst');
  if (a.path || a.complete) return a;
  return searchOnce(w, h, cats, exits0, Math.ceil(limit / 2), 'plainFirst');
}

function searchOnce(w: number, h: number, cats: readonly Cat[], exits0: number, limit: number, mode: 'spinFirst' | 'plainFirst'): Search {
  const n = cats.length;
  const grid = new Int32Array(w * h).fill(-1);
  cats.forEach((c, i) => (grid[idx(w, c.x, c.y)] = i));
  const alive = new Uint8Array(n).fill(1);
  // Current facing of each cat. Whirls of leaving spinners turn their neighbours, so this changes
  // during the search, but it only ever depends on which cats have left: memoising on the set of
  // cats still on the board stays exact.
  const dir = Int8Array.from(cats, (c) => c.dir);
  const nb = cats.map((c) => neighbours(w, h, grid, c.x, c.y));
  /** Cats next to a spinner that is still on the board: their facing can still change. */
  const spinNext = new Int32Array(n);
  cats.forEach((c, i) => { if (c.kind === 'spin') for (const j of nb[i]) spinNext[j]++; });
  const runAt = (i: number, exits: number): Dir => dirAt({ ...cats[i], dir: dir[i] as Dir }, exits);
  let spinsLeft = cats.filter((c) => c.kind === 'spin').length;
  const failed = new Set<string>();
  const order: number[] = [];
  let nodes = 0;
  let outOfBudget = false;

  const freeAt = (i: number, exits: number) =>
    rayBlocker(w, h, grid, cats[i].x, cats[i].y, runAt(i, exits)) === -1;

  /**
   * Quick proof of a dead end. Relax the rules: a spinner may leave along any of its four rays, a
   * cat next to a spinner along any facing the whirls can still give it. Under these rules taking a
   * cat out only ever frees others, so peeling every free cat decides them exactly. Every real move
   * is also allowed here, so if even this board can't be cleared, the real one can't either.
   */
  const relaxedClear = (exits: number): boolean => {
    const g = grid.slice();
    const rest: number[] = [];
    for (let i = 0; i < n; i++) if (alive[i]) rest.push(i);
    const free = (i: number): boolean => {
      const c = cats[i];
      if (c.kind === 'spin') {
        for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) if (rayBlocker(w, h, g, c.x, c.y, d) === -1) return true;
        return false;
      }
      const d0 = runAt(i, exits);
      for (let k = 0; k <= Math.min(3, spinNext[i]); k++) if (rayBlocker(w, h, g, c.x, c.y, ((d0 + k) % 4) as Dir) === -1) return true;
      return false;
    };
    let left = rest;
    while (left.length > 0) {
      const next: number[] = [];
      for (const i of left) {
        if (free(i)) g[idx(w, cats[i].x, cats[i].y)] = -1;
        else next.push(i);
      }
      if (next.length === left.length) return false;
      left = next;
    }
    return true;
  };

  const rec = (left: number, exits: number): boolean => {
    if (left === 0) return true;
    if (spinsLeft === 0) {
      const rest: number[] = [];
      for (let i = 0; i < n; i++) if (alive[i]) rest.push(i);
      const sub = greedyOrder(w, h, rest.map((i) => ({ ...cats[i], dir: dir[i] as Dir, id: i })));
      if (sub.length !== rest.length) return false;
      order.push(...sub);
      return true;
    }
    if (++nodes > limit) { outOfBudget = true; return false; }
    const key = String.fromCharCode(...alive);
    if (failed.has(key)) return false;
    if (!relaxedClear(exits)) { failed.add(key); return false; }
    // Cats lying anywhere on another cat's path (for spin cats, and cats a spinner's whirl can still
    // turn: on any of their four rays).
    const onPath = new Map<number, number>();
    const walk = (x0: number, y0: number, d: Dir) => {
      let x = x0 + DX[d], y = y0 + DY[d];
      while (x >= 0 && y >= 0 && x < w && y < h) {
        const o = grid[idx(w, x, y)];
        if (o !== -1) onPath.set(o, (onPath.get(o) ?? 0) + 1);
        x += DX[d]; y += DY[d];
      }
    };
    for (let j = 0; j < n; j++) {
      if (!alive[j]) continue;
      const c = cats[j];
      if (c.kind === 'spin') for (let d = 0 as Dir; d < 4; d = (d + 1) as Dir) walk(c.x, c.y, d);
      else {
        // a plain cat can still be blown once by each spinner next to it: only those facings count
        const d0 = runAt(j, 0);
        for (let k = 0; k <= Math.min(3, spinNext[j]); k++) walk(c.x, c.y, ((d0 + k) % 4) as Dir);
      }
    }
    // Spin cats in their window first, then plain cats. A free plain cat that lies on nobody's
    // path, and that no whirl can turn, stays free and can never block anyone, so all such cats are
    // interchangeable "wait" moves whose only effect is turning the spinners. Trying one of them is
    // enough: the pruning is exact and keeps the search small.
    const cand: number[] = [];
    for (let i = 0; i < n; i++) if (alive[i] && cats[i].kind === 'spin' && freeAt(i, exits)) cand.push(i);
    let token = -1;
    const plain: number[] = [];
    for (let i = 0; i < n; i++) {
      if (!alive[i] || cats[i].kind === 'spin' || !freeAt(i, exits)) continue;
      if (onPath.has(i) || spinNext[i] > 0) plain.push(i);
      else if (token === -1) token = i;
    }
    // Clear the cats in the most paths first: that opens the board fastest.
    plain.sort((a, b) => (onPath.get(b) ?? 0) - (onPath.get(a) ?? 0));
    if (token !== -1) plain.push(token);
    if (mode === 'spinFirst') cand.push(...plain);
    else cand.unshift(...plain);
    for (const i of cand) {
      const cell = idx(w, cats[i].x, cats[i].y);
      const spin = cats[i].kind === 'spin';
      alive[i] = 0; grid[cell] = -1; order.push(i);
      if (spin) {
        spinsLeft--;
        for (const j of nb[i]) { spinNext[j]--; if (alive[j]) dir[j] = (dir[j] + 1) % 4; }
      }
      if (rec(left - 1, exits + 1)) return true;
      if (spin) {
        spinsLeft++;
        for (const j of nb[i]) { spinNext[j]++; if (alive[j]) dir[j] = (dir[j] + 3) % 4; }
      }
      alive[i] = 1; grid[cell] = i; order.pop();
      if (outOfBudget) return false;
    }
    failed.add(key);
    return false;
  };

  const ok = rec(n, exits0);
  return { path: ok ? order.map((i) => cats[i].id) : null, complete: ok || !outOfBudget };
}

/**
 * Plays the board like a player who taps random free cats. Returns true if it got every cat
 * out, false if it got stuck. Run many times, the stuck rate measures how much thinking a
 * board demands.
 */
export function randomPlayout(w: number, h: number, cats: readonly Cat[], rng: Rng): boolean {
  const grid = occupancy(w, h, cats);
  const alive = cats.map((c) => ({ ...c }));
  const byId = new Map(alive.map((c) => [c.id, c]));
  let exits = 0;
  while (alive.length > 0) {
    const free: number[] = [];
    for (let i = 0; i < alive.length; i++) {
      const c = alive[i];
      if (firstBlocker(w, h, grid, c, dirAt(c, exits)) === -1) free.push(i);
    }
    if (free.length === 0) return false;
    const k = free[rng.int(free.length)];
    const gone = alive[k];
    grid[idx(w, gone.x, gone.y)] = -1;
    alive.splice(k, 1);
    if (gone.kind === 'spin') {
      for (const id of neighbours(w, h, grid, gone.x, gone.y)) {
        const o = byId.get(id)!;
        o.dir = ((o.dir + 1) % 4) as Dir;
      }
    }
    exits++;
  }
  return true;
}

export function stuckRate(w: number, h: number, cats: readonly Cat[], rng: Rng, runs = 24): number {
  let stuck = 0;
  for (let i = 0; i < runs; i++) if (!randomPlayout(w, h, cats, rng)) stuck++;
  return stuck / runs;
}
