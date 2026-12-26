import { COATS, CatPose, drawCat, drawSleepy, drawSpinRing } from './cat';

type Kind = 'sleepy' | 'scared' | 'spin';

const CELL = 112;
const W = 400;
const H = 240;

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

function pose(x: number, y: number, dir: number, extra: Partial<CatPose> = {}): CatPose {
  return {
    x, y, s: CELL * 0.92, angle: (dir * Math.PI) / 2, stretch: 1, scale: 1, blink: false,
    dizzy: false, hurt: 0, tail: 0, running: 0, sweat: false, ...extra,
  };
}

function tile(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = 'rgba(214, 170, 120, 0.22)';
  const r = 14, s = CELL - 8, l = x - s / 2, t = y - s / 2;
  ctx.beginPath();
  ctx.moveTo(l + r, t);
  ctx.arcTo(l + s, t, l + s, t + s, r);
  ctx.arcTo(l + s, t + s, l, t + s, r);
  ctx.arcTo(l, t + s, l, t, r);
  ctx.arcTo(l, t, l + s, t, r);
  ctx.fill();
}

/** Dashed path from (x, y) in a direction, with an arrow head: where the cat will run. */
function arrow(ctx: CanvasRenderingContext2D, x: number, y: number, dir: number, len: number, color: string, now: number): void {
  const dx = [0, 1, 0, -1][dir], dy = [-1, 0, 1, 0][dir];
  const x0 = x + dx * CELL * 0.5, y0 = y + dy * CELL * 0.5;
  const x1 = x0 + dx * len, y1 = y0 + dy * len;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.setLineDash([10, 10]);
  ctx.lineDashOffset = -now / 25;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.translate(x1, y1);
  ctx.rotate(Math.atan2(dy, dx));
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-6, -12);
  ctx.lineTo(-6, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A tap on (x, y): a fingertip dot that presses down and sends out a ripple. `press` runs 0..1. */
function finger(ctx: CanvasRenderingContext2D, x: number, y: number, press: number, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  const r = 20 - press * 4;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.strokeStyle = '#4a3530';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x + 14, y + 18, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (press > 0.4) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.globalAlpha = alpha * (1 - (press - 0.4) / 0.6);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x + 14, y + 18, r + 10 + (press - 0.4) * 60, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color = '#4a3530'): void {
  ctx.save();
  ctx.font = '700 30px Fredoka, PatiCyrillic, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function sleepyScene(ctx: CanvasRenderingContext2D, t: number, now: number, accent: string): void {
  // tap the sleeping cat, it wakes and shows where it faces, tap again and it runs
  const cx = W / 2 - 40, cy = 128;
  tile(ctx, cx, cy);
  const coat = COATS[1];
  if (t < 1.5) {
    drawSleepy(ctx, coat, cx, cy, CELL * 0.92, now / 1000, 1);
    label(ctx, '?', cx + 58, cy - 52);
    if (t > 0.5) finger(ctx, cx, cy, clamp01((t - 0.9) / 0.4), clamp01((t - 0.5) / 0.3));
    return;
  }
  const run = clamp01((t - 3.0) / 0.6);
  const x = cx + (run * run) * 300;
  if (t < 3.0) {
    arrow(ctx, cx, cy, 1, 90, accent, now);
    if (t < 2.0) label(ctx, '!', cx + 6, cy - 62, '#e8a21a');
  }
  const wake = t < 1.9 ? Math.sin(((t - 1.5) / 0.4) * Math.PI) * 0.2 : 0;
  drawCat(ctx, coat, pose(x, cy, 1, { scale: 1 + wake, running: run > 0 ? 1 : 0, tail: Math.sin(now / 300) * 0.3, stretch: run > 0 ? 1.12 : 1 }));
  if (t > 2.2 && t < 3.1) finger(ctx, cx, cy, clamp01((t - 2.6) / 0.4));
}

function scaredScene(ctx: CanvasRenderingContext2D, t: number, now: number): void {
  // the scared cat looks up, but runs down: backwards
  const cx = W / 2, cy = 100;
  tile(ctx, cx, cy);
  const coat = COATS[2];
  const run = clamp01((t - 2.2) / 0.6);
  const y = cy + run * run * 260;
  if (t < 2.2) {
    arrow(ctx, cx, cy, 2, 60, '#4a8fe0', now);
    label(ctx, '✕', cx, cy - 66, '#e04a4a');
  }
  ctx.fillStyle = 'rgba(90, 160, 255, 0.28)';
  ctx.beginPath();
  ctx.arc(cx, y, CELL * 0.44, 0, Math.PI * 2);
  ctx.fill();
  const tremble = run > 0 ? 0 : Math.sin(now / 16) * 2;
  drawCat(ctx, coat, pose(cx + tremble, y, 0, { sweat: true, running: run > 0 ? 1 : 0, tail: Math.sin(now / 200) * 0.3 }));
  if (t > 1.2 && t < 2.3) finger(ctx, cx, cy, clamp01((t - 1.7) / 0.4));
}

function spinScene(ctx: CanvasRenderingContext2D, t: number, now: number, accent: string): void {
  // A leaves: the spinner turns. Then the spinner leaves: its whirl turns its neighbour B.
  const y = 128, ax = W / 2 - CELL, sx = W / 2, bx = W / 2 + CELL;
  for (const x of [ax, sx, bx]) tile(ctx, x, y);
  // A faces left and escapes at 0.8 s
  const aRun = clamp01((t - 0.8) / 0.5);
  if (aRun < 1) drawCat(ctx, COATS[0], pose(ax - aRun * aRun * 220, y, 3, { running: aRun > 0 ? 1 : 0 }));
  if (t > 0.2 && t < 0.9) finger(ctx, ax, y, clamp01((t - 0.45) / 0.4));
  // spinner: faces right into B (blocked); when A leaves it turns to face down, and the way is clear
  const sTurn = ease((t - 1.0) / 0.35);
  const sDir = 1 + sTurn;
  const sRun = clamp01((t - 2.4) / 0.5);
  if (t > 1.9 && t < 2.5) finger(ctx, sx, y, clamp01((t - 2.05) / 0.4));
  // B faces up, turned to face right by the whirl
  const bTurn = ease((t - 2.45) / 0.35);
  const wobble = t > 2.45 && t < 2.9 ? Math.sin(now / 25) * 3 : 0;
  drawCat(ctx, COATS[3], pose(bx + wobble, y, bTurn, { tail: Math.sin(now / 400) * 0.3 }));
  if (sRun < 1) {
    if (sRun === 0) drawSpinRing(ctx, sx, y, CELL, now / 1000, accent);
    drawCat(ctx, COATS[4], pose(sx, y + sRun * sRun * 240, sDir, { running: sRun > 0 ? 1 : 0 }));
  }
  if (t > 1.0 && t < 1.9) label(ctx, '↻ 90°', sx, y - 70, accent);
  if (t > 2.45 && t < 3.6) {
    // the gust and its effect on the neighbour
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.8 * (1 - clamp01((t - 2.45) / 0.9));
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    const r = 30 + (t - 2.45) * 60;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(sx, y, r, now / 200 + (i * Math.PI * 2) / 3, now / 200 + (i * Math.PI * 2) / 3 + 1.2);
      ctx.stroke();
    }
    ctx.restore();
    label(ctx, '↻ 90°', bx, y - 70, accent);
  }
  if (t > 2.9 && t < 3.9) arrow(ctx, bx, y, 1, 30, accent, now);
}

const LOOP: Record<Kind, number> = { sleepy: 4.4, scared: 3.6, spin: 4.6 };

/**
 * Plays a short looping demo of a special cat's rule on the intro card. Returns a stop function;
 * it also stops by itself once the canvas leaves the page.
 */
export function playIntroDemo(canvas: HTMLCanvasElement, kind: Kind, accent: string): () => void {
  const ctx = canvas.getContext('2d')!;
  canvas.width = W;
  canvas.height = H;
  const t0 = performance.now();
  let stopped = false;
  const frame = (now: number) => {
    if (stopped || !canvas.isConnected) return;
    const t = ((now - t0) / 1000) % LOOP[kind];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    if (kind === 'sleepy') sleepyScene(ctx, t, now, accent);
    else if (kind === 'scared') scaredScene(ctx, t, now);
    else spinScene(ctx, t, now, accent);
    ctx.restore();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return () => { stopped = true; };
}
