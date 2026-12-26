export type Accessory = 'crown' | 'bow' | 'glasses' | 'scarf' | 'pirate' | 'wizard' | 'chef' | 'flower' | 'beret' | 'headphones' | 'santa';

export interface Coat {
  body: string;
  shade: string;
  eye: string;
  pattern: 'none' | 'stripes' | 'patches' | 'mask' | 'tuxedo' | 'van';
  patternColor: string;
  /** Odd-eyed cats: the right eye's colour. */
  eye2?: string;
  /** Tail colour when it differs from the body (Van cats, colour points). */
  tail?: string;
  /** Paw colour while running when it differs from the shade (white socks). */
  paws?: string;
  acc?: Accessory;
  /** Accessory colour when it differs from the accessory's own (a blue scarf, a silver crown). */
  accColor?: string;
  /** Golden coat: sparkles around the cat. */
  shine?: boolean;
  /** Which base coat this collection cat is drawn from (its look on the board). */
  voice?: number;
}

export const OUTLINE = '#4a3530';

/**
 * The first six are the base coats every level picks from (generator.ts, COAT_COUNT); the rest are
 * collection cats bought with stars, which then also turn up in levels (see platform/collection.ts).
 */
export const COATS: Coat[] = [
  { body: '#f6a85b', shade: '#e08a3c', eye: '#2e2420', pattern: 'stripes', patternColor: '#e07f2e' }, // 0 ginger
  { body: '#a9b4c2', shade: '#8995a5', eye: '#2e2420', pattern: 'stripes', patternColor: '#7f8b9b' }, // 1 grey tabby
  { body: '#f7ead2', shade: '#e6d3b1', eye: '#2e2420', pattern: 'mask', patternColor: '#9c7a62' }, // 2 siamese
  { body: '#45404a', shade: '#332f37', eye: '#f2d14b', pattern: 'none', patternColor: '#45404a' }, // 3 black
  { body: '#fdfbf7', shade: '#e9e4dc', eye: '#3a7bd5', pattern: 'none', patternColor: '#fdfbf7' }, // 4 white
  { body: '#fdfbf7', shade: '#e9e4dc', eye: '#2e2420', pattern: 'patches', patternColor: '#f29b4b' }, // 5 calico
  // ---- collection
  { body: '#b08a66', shade: '#94704f', eye: '#7cbf5a', pattern: 'stripes', patternColor: '#5e4634', voice: 1 }, // 6 tekir
  { body: '#3d3940', shade: '#2c2930', eye: '#c9d94a', pattern: 'tuxedo', patternColor: '#fdfbf7', paws: '#fdfbf7', voice: 3 }, // 7 tuxedo
  { body: '#f6d7a0', shade: '#e8bf7e', eye: '#d98f2b', pattern: 'stripes', patternColor: '#e3ae63', voice: 0 }, // 8 honey
  { body: '#8a98ab', shade: '#738196', eye: '#5fc27a', pattern: 'none', patternColor: '#8a98ab', voice: 1 }, // 9 russian blue
  { body: '#fdfbf7', shade: '#ebe5dc', eye: '#3a8fe0', eye2: '#e3a52b', pattern: 'van', patternColor: '#d9813f', tail: '#d9813f', voice: 4 }, // 10 van
  { body: '#7a5240', shade: '#62402f', eye: '#e3a52b', pattern: 'none', patternColor: '#7a5240', voice: 3 }, // 11 cocoa
  { body: '#fdf3ec', shade: '#f0dccf', eye: '#3a7bd5', pattern: 'patches', patternColor: '#f3b6a0', acc: 'bow', voice: 4 }, // 12 bow
  { body: '#a9b4c2', shade: '#8995a5', eye: '#d98f2b', pattern: 'stripes', patternColor: '#7f8b9b', acc: 'glasses', voice: 1 }, // 13 professor
  { body: '#f6a85b', shade: '#e08a3c', eye: '#5fc27a', pattern: 'stripes', patternColor: '#e07f2e', acc: 'scarf', voice: 0 }, // 14 scarf
  { body: '#45404a', shade: '#332f37', eye: '#f2d14b', pattern: 'none', patternColor: '#45404a', acc: 'pirate', voice: 3 }, // 15 pirate
  { body: '#f2ece4', shade: '#ddd2c4', eye: '#3a8fe0', pattern: 'mask', patternColor: '#6c6f86', tail: '#6c6f86', acc: 'wizard', voice: 2 }, // 16 wizard
  { body: '#fdfbf7', shade: '#e9e4dc', eye: '#7cbf5a', pattern: 'patches', patternColor: '#e8a05a', acc: 'chef', voice: 5 }, // 17 chef
  { body: '#fdfbf7', shade: '#ebe5dc', eye: '#3a8fe0', eye2: '#e3a52b', pattern: 'none', patternColor: '#fdfbf7', acc: 'crown', voice: 4 }, // 18 king
  { body: '#f4c24f', shade: '#dba134', eye: '#5fc27a', pattern: 'stripes', patternColor: '#e6ad3a', shine: true, voice: 0 }, // 19 golden
  { body: '#d9a066', shade: '#c0874d', eye: '#5fc27a', pattern: 'stripes', patternColor: '#b4733a', voice: 0 }, // 20 caramel
  { body: '#f39a4a', shade: '#d97f31', eye: '#5fc27a', pattern: 'tuxedo', patternColor: '#fdfbf7', paws: '#fdfbf7', voice: 0 }, // 21 tangerine tux
  { body: '#b9c1cc', shade: '#9aa4b2', eye: '#e3a52b', pattern: 'stripes', patternColor: '#8a95a6', acc: 'flower', accColor: '#ff8fb8', voice: 1 }, // 22 blossom
  { body: '#c9a27a', shade: '#ae8762', eye: '#3a8fe0', eye2: '#5fc27a', pattern: 'none', patternColor: '#c9a27a', voice: 2 }, // 23 peanut
  { body: '#eef1f5', shade: '#d7dde6', eye: '#3a8fe0', pattern: 'mask', patternColor: '#7d8aa3', tail: '#7d8aa3', voice: 2 }, // 24 blue point
  { body: '#fdfbf7', shade: '#e9e4dc', eye: '#5fc27a', pattern: 'none', patternColor: '#fdfbf7', acc: 'scarf', accColor: '#4a8fe0', voice: 4 }, // 25 snowball
  { body: '#fdfbf7', shade: '#e9e4dc', eye: '#5fc27a', pattern: 'patches', patternColor: '#3d3940', acc: 'beret', accColor: '#d93a5a', voice: 5 }, // 26 artist
  { body: '#7d8794', shade: '#66707c', eye: '#f2d14b', pattern: 'tuxedo', patternColor: '#fdfbf7', paws: '#fdfbf7', acc: 'headphones', accColor: '#2fb4a8', voice: 1 }, // 27 dj
  { body: '#fdfbf7', shade: '#ebe5dc', eye: '#3a8fe0', eye2: '#5fc27a', pattern: 'none', patternColor: '#fdfbf7', acc: 'bow', accColor: '#7cc4ff', voice: 4 }, // 28 angora
  { body: '#fbe9ef', shade: '#f0d3dd', eye: '#5fc27a', pattern: 'stripes', patternColor: '#f2b6c6', voice: 5 }, // 29 lokum
  { body: '#f6a85b', shade: '#e08a3c', eye: '#5fc27a', pattern: 'stripes', patternColor: '#e07f2e', acc: 'santa', voice: 0 }, // 30 jolly
  { body: '#5a5560', shade: '#45414b', eye: '#7cbf5a', pattern: 'stripes', patternColor: '#3f3b45', voice: 3 }, // 31 shadow
  { body: '#c9ced6', shade: '#aab1bc', eye: '#3a8fe0', pattern: 'stripes', patternColor: '#8e97a5', shine: true, voice: 1 }, // 32 silver
  { body: '#fdf3ec', shade: '#efdccd', eye: '#3a8fe0', pattern: 'mask', patternColor: '#c9a083', tail: '#c9a083', acc: 'crown', accColor: '#dfe6f0', voice: 2 }, // 33 princess
  { body: '#d9cdf2', shade: '#c2b2e8', eye: '#f2d14b', pattern: 'stripes', patternColor: '#a993de', acc: 'flower', accColor: '#fff3a8', voice: 4 }, // 34 lavender
  { body: '#f4f8ff', shade: '#dfe7f5', eye: '#3a8fe0', eye2: '#c77dff', pattern: 'none', patternColor: '#f4f8ff', shine: true, acc: 'crown', accColor: '#bfe6ff', voice: 4 }, // 35 diamond
];

/** The base coat whose voice a cat uses. */
export const voiceOf = (coat: number): number => COATS[coat]?.voice ?? coat;

export interface CatPose {
  /** centre in px */
  x: number;
  y: number;
  /** cell size in px */
  s: number;
  /** radians; 0 = facing up */
  angle: number;
  /** squash/stretch along facing axis */
  stretch: number;
  scale: number;
  blink: boolean;
  dizzy: boolean;
  /** 0..1 red tint after a bump */
  hurt: number;
  /** tail sway radians */
  tail: number;
  /** legs out while running */
  running: number;
  /** scared cat: sweat drop and worried brows */
  sweat?: boolean;
}

/** Draws a top-down cat facing "up" in local space, then rotated by pose.angle. */
export function drawCat(ctx: CanvasRenderingContext2D, coat: Coat, p: CatPose): void {
  const s = p.s * p.scale;
  const lw = Math.max(1.5, s * 0.045);
  ctx.save();
  ctx.translate(p.x, p.y);

  // ground shadow (not rotated so light stays consistent)
  ctx.fillStyle = 'rgba(80, 40, 20, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.3, s * 0.3, s * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(p.angle);
  ctx.scale(1 / Math.sqrt(p.stretch), p.stretch);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;

  // legs (only visible while running)
  if (p.running > 0) {
    ctx.fillStyle = coat.paws ?? coat.shade;
    const k = p.running;
    for (const [lx, ly, ph] of [[-0.2, -0.02, 0], [0.2, -0.02, Math.PI], [-0.18, 0.3, Math.PI], [0.18, 0.3, 0]] as const) {
      const off = Math.sin(performance.now() / 45 + ph) * 0.08 * k;
      ctx.beginPath();
      ctx.ellipse((lx + Math.sign(lx) * 0.05 * k) * s, (ly + off) * s, s * 0.07, s * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // tail
  ctx.save();
  ctx.translate(0, s * 0.36);
  ctx.rotate(p.tail);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(s * 0.02, s * 0.14, s * 0.22, s * 0.14, s * 0.2, s * 0.02);
  ctx.lineWidth = s * 0.12 + lw * 2;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.lineWidth = s * 0.12;
  ctx.strokeStyle = coat.tail ?? coat.body;
  ctx.stroke();
  ctx.restore();
  ctx.lineWidth = lw;
  ctx.strokeStyle = OUTLINE;

  // body
  ctx.fillStyle = coat.body;
  ctx.beginPath();
  ctx.ellipse(0, s * 0.14, s * 0.25, s * 0.27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = coat.shade;
  ctx.beginPath();
  ctx.ellipse(s * 0.1, s * 0.24, s * 0.22, s * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  if (coat.pattern === 'stripes') {
    ctx.strokeStyle = coat.patternColor;
    ctx.lineWidth = s * 0.05;
    for (const yy of [0.06, 0.17, 0.28]) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.3, s * yy);
      ctx.quadraticCurveTo(0, s * (yy - 0.05), s * 0.3, s * yy);
      ctx.stroke();
    }
  } else if (coat.pattern === 'patches') {
    ctx.fillStyle = coat.patternColor;
    ctx.beginPath();
    ctx.ellipse(-s * 0.12, s * 0.2, s * 0.12, s * 0.1, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4b3f45';
    ctx.beginPath();
    ctx.ellipse(s * 0.13, s * 0.05, s * 0.08, s * 0.07, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (coat.pattern === 'tuxedo') {
    // white shirt front just below the chin
    ctx.fillStyle = coat.patternColor;
    ctx.beginPath();
    ctx.ellipse(0, s * 0.07, s * 0.12, s * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.ellipse(0, s * 0.14, s * 0.25, s * 0.27, 0, 0, Math.PI * 2);
  ctx.stroke();

  // ears
  const hy = -s * 0.16;
  for (const side of [-1, 1]) {
    ctx.fillStyle = coat.pattern === 'mask' ? coat.patternColor : coat.body;
    ctx.beginPath();
    ctx.moveTo(side * s * 0.07, hy - s * 0.17);
    ctx.lineTo(side * s * 0.25, hy - s * 0.28);
    ctx.lineTo(side * s * 0.23, hy - s * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f4a6a6';
    ctx.beginPath();
    ctx.moveTo(side * s * 0.11, hy - s * 0.16);
    ctx.lineTo(side * s * 0.22, hy - s * 0.23);
    ctx.lineTo(side * s * 0.21, hy - s * 0.09);
    ctx.closePath();
    ctx.fill();
  }

  // head
  ctx.fillStyle = coat.body;
  ctx.beginPath();
  ctx.ellipse(0, hy, s * 0.24, s * 0.21, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.clip();
  if (coat.pattern === 'mask') {
    ctx.fillStyle = coat.patternColor;
    ctx.beginPath();
    ctx.ellipse(0, hy + s * 0.05, s * 0.13, s * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (coat.pattern === 'stripes') {
    ctx.strokeStyle = coat.patternColor;
    ctx.lineWidth = s * 0.04;
    for (const xx of [-0.06, 0, 0.06]) {
      ctx.beginPath();
      ctx.moveTo(s * xx, hy - s * 0.22);
      ctx.lineTo(s * xx * 0.7, hy - s * 0.12);
      ctx.stroke();
    }
  } else if (coat.pattern === 'patches') {
    ctx.fillStyle = coat.patternColor;
    ctx.beginPath();
    ctx.ellipse(-s * 0.14, hy - s * 0.1, s * 0.12, s * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (coat.pattern === 'tuxedo') {
    // white muzzle and a thin blaze up the forehead
    ctx.fillStyle = coat.patternColor;
    ctx.beginPath();
    ctx.ellipse(0, hy + s * 0.09, s * 0.12, s * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.025, hy + s * 0.02);
    ctx.lineTo(0, hy - s * 0.14);
    ctx.lineTo(s * 0.025, hy + s * 0.02);
    ctx.closePath();
    ctx.fill();
  } else if (coat.pattern === 'van') {
    // Van cats: colour only on the crown of the head (and the tail)
    ctx.fillStyle = coat.patternColor;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * s * 0.11, hy - s * 0.15, s * 0.1, s * 0.08, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.ellipse(0, hy, s * 0.24, s * 0.21, 0, 0, Math.PI * 2);
  ctx.stroke();

  // eyes
  const ey = hy - s * 0.03;
  for (const side of [-1, 1]) {
    const ex = side * s * 0.095;
    if (p.dizzy) {
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = lw * 1.1;
      const r = s * 0.035;
      ctx.beginPath();
      ctx.moveTo(ex - r, ey - r); ctx.lineTo(ex + r, ey + r);
      ctx.moveTo(ex + r, ey - r); ctx.lineTo(ex - r, ey + r);
      ctx.stroke();
    } else if (p.sweat) {
      // shocked: big white eyes with tiny pupils, unmistakable even on a small board
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = lw * 0.8;
      ctx.beginPath();
      ctx.arc(ex, ey, s * 0.062, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1d1715';
      ctx.beginPath();
      ctx.arc(ex, ey, s * 0.02, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.blink) {
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(ex, ey - s * 0.01, s * 0.035, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      const eye = side > 0 && coat.eye2 ? coat.eye2 : coat.eye;
      ctx.fillStyle = eye;
      ctx.beginPath();
      ctx.ellipse(ex, ey, s * 0.045, s * 0.055, 0, 0, Math.PI * 2);
      ctx.fill();
      if (eye !== '#2e2420') {
        ctx.fillStyle = '#1d1715';
        ctx.beginPath();
        ctx.ellipse(ex, ey, s * 0.017, s * 0.045, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ex + s * 0.015, ey - s * 0.02, s * 0.016, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // nose + mouth
  ctx.fillStyle = '#f08a8a';
  ctx.beginPath();
  ctx.moveTo(-s * 0.025, hy + s * 0.045);
  ctx.lineTo(s * 0.025, hy + s * 0.045);
  ctx.lineTo(0, hy + s * 0.075);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw * 0.7;
  ctx.beginPath();
  ctx.moveTo(0, hy + s * 0.075);
  ctx.quadraticCurveTo(-s * 0.03, hy + s * 0.11, -s * 0.055, hy + s * 0.085);
  ctx.moveTo(0, hy + s * 0.075);
  ctx.quadraticCurveTo(s * 0.03, hy + s * 0.11, s * 0.055, hy + s * 0.085);
  ctx.stroke();

  // cheeks
  ctx.fillStyle = 'rgba(244, 140, 140, 0.35)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * s * 0.15, hy + s * 0.06, s * 0.035, s * 0.022, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (coat.acc) drawAccessory(ctx, coat.acc, s, hy, ey, lw, p.dizzy || p.blink, coat.accColor);
  if (coat.shine) drawSparkles(ctx, s, hy);

  if (p.sweat) {
    // worried brows
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw * 0.9;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * s * 0.05, ey - s * 0.08);
      ctx.lineTo(side * s * 0.14, ey - s * 0.11);
      ctx.stroke();
    }
    // blue shock lines across the forehead
    ctx.strokeStyle = '#4a7dff';
    ctx.lineWidth = Math.max(1.5, s * 0.022);
    for (const xx of [-0.09, -0.03, 0.03, 0.09]) {
      ctx.beginPath();
      ctx.moveTo(s * xx, hy - s * 0.19);
      ctx.lineTo(s * xx, hy - s * 0.12);
      ctx.stroke();
    }
    ctx.strokeStyle = OUTLINE;
    // sweat drop
    const dx = s * 0.27, dy = hy - s * 0.12;
    ctx.fillStyle = '#5bb8ff';
    ctx.beginPath();
    ctx.moveTo(dx, dy - s * 0.14);
    ctx.quadraticCurveTo(dx + s * 0.1, dy, dx, dy + s * 0.06);
    ctx.quadraticCurveTo(dx - s * 0.1, dy, dx, dy - s * 0.14);
    ctx.fill();
    ctx.lineWidth = lw * 0.7;
    ctx.stroke();
  }

  if (p.hurt > 0) {
    ctx.fillStyle = `rgba(255, 70, 70, ${0.4 * p.hurt})`;
    ctx.beginPath();
    ctx.ellipse(0, s * 0.14, s * 0.25, s * 0.27, 0, 0, Math.PI * 2);
    ctx.ellipse(0, hy, s * 0.24, s * 0.21, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** A sleepy cat curled into a ball: no head direction visible, a "z" floats up. */
export function drawSleepy(ctx: CanvasRenderingContext2D, coat: Coat, x: number, y: number, size: number, t: number, scale: number): void {
  // A cat curled up asleep, seen from the side: head resting on its front paws at the left, round
  // back, tail wrapped round the front, ears up, eyes shut.
  const s = size * scale;
  const lw = Math.max(1.5, s * 0.04);
  const breathe = 1 + Math.sin(t * 2.2) * 0.035;
  const mark = coat.pattern === 'none' || coat.pattern === 'van' ? coat.shade : coat.patternColor;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // shadow
  ctx.fillStyle = 'rgba(80, 40, 20, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.25, s * 0.4, s * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  // body: a round loaf, the back rising and falling as it breathes
  ctx.fillStyle = coat.body;
  ctx.beginPath();
  ctx.ellipse(s * 0.07, s * 0.07 - (breathe - 1) * s * 0.5, s * 0.3, s * 0.18 * breathe, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (coat.pattern === 'stripes' || coat.pattern === 'tuxedo' || coat.pattern === 'patches') {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(s * 0.07, s * 0.07, s * 0.29, s * 0.17 * breathe, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = mark;
    ctx.fillStyle = mark;
    if (coat.pattern === 'stripes') {
      ctx.lineWidth = s * 0.035;
      for (const sx of [0.02, 0.12, 0.22]) {
        ctx.beginPath();
        ctx.moveTo(s * sx, -s * 0.14);
        ctx.quadraticCurveTo(s * (sx + 0.03), -s * 0.04, s * (sx - 0.01), s * 0.02);
        ctx.stroke();
      }
    } else if (coat.pattern === 'patches') {
      ctx.beginPath();
      ctx.ellipse(s * 0.16, -s * 0.04, s * 0.1, s * 0.07, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // tuxedo: white belly along the bottom
      ctx.fillStyle = coat.patternColor;
      ctx.beginPath();
      ctx.ellipse(s * 0.02, s * 0.2, s * 0.24, s * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
  }
  // tail: from the hip round the front, its tip by the nose
  const tail = coat.tail ?? (coat.pattern === 'mask' ? coat.patternColor : coat.shade);
  const tailPath = () => {
    ctx.beginPath();
    ctx.moveTo(s * 0.34, s * 0.1);
    ctx.quadraticCurveTo(s * 0.36, s * 0.26, s * 0.1, s * 0.25);
    ctx.quadraticCurveTo(-s * 0.08, s * 0.24, -s * 0.16, s * 0.2);
  };
  tailPath();
  ctx.lineWidth = s * 0.085 + lw * 2;
  ctx.stroke();
  tailPath();
  ctx.strokeStyle = tail;
  ctx.lineWidth = s * 0.085;
  ctx.stroke();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw;
  // front paws, the head rests on them
  ctx.fillStyle = coat.paws ?? coat.body;
  for (const px of [-0.3, -0.17]) {
    ctx.beginPath();
    ctx.ellipse(s * px, s * 0.17, s * 0.06, s * 0.04, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // head
  const hx = -s * 0.22, hy = -s * 0.01;
  const hr = s * 0.16;
  ctx.fillStyle = coat.body;
  // ears first, so the head outline sits over their base
  for (const side of [-1, 1]) {
    const bx = hx + side * hr * 0.55;
    ctx.fillStyle = coat.pattern === 'mask' ? coat.patternColor : coat.body;
    ctx.beginPath();
    ctx.moveTo(bx - hr * 0.42, hy - hr * 0.55);
    ctx.lineTo(bx + side * hr * 0.12, hy - hr * 1.38);
    ctx.lineTo(bx + hr * 0.42, hy - hr * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f4a7a3';
    ctx.beginPath();
    ctx.moveTo(bx - hr * 0.2, hy - hr * 0.7);
    ctx.lineTo(bx + side * hr * 0.1, hy - hr * 1.15);
    ctx.lineTo(bx + hr * 0.2, hy - hr * 0.74);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = coat.body;
  ctx.beginPath();
  ctx.ellipse(hx, hy, hr * 1.08, hr, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (coat.pattern === 'mask') {
    ctx.fillStyle = coat.patternColor;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.ellipse(hx, hy + hr * 0.3, hr * 0.5, hr * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (coat.pattern === 'stripes') {
    ctx.strokeStyle = mark;
    ctx.lineWidth = s * 0.025;
    for (const k of [-0.25, 0, 0.25]) {
      ctx.beginPath();
      ctx.moveTo(hx + hr * k, hy - hr * 0.95);
      ctx.lineTo(hx + hr * k * 0.8, hy - hr * 0.62);
      ctx.stroke();
    }
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = lw;
  }
  // closed eyes: two little upside-down arcs, like a contented smile (light lines on dark fur)
  const dark = parseInt(coat.body.slice(1, 3), 16) + parseInt(coat.body.slice(3, 5), 16) + parseInt(coat.body.slice(5, 7), 16) < 330;
  ctx.strokeStyle = dark ? '#d9cbb8' : OUTLINE;
  ctx.lineWidth = Math.max(1.5, s * 0.03);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(hx + side * hr * 0.42, hy - hr * 0.02, hr * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }
  // nose and mouth
  ctx.fillStyle = '#f08a8a';
  ctx.beginPath();
  ctx.moveTo(hx - hr * 0.12, hy + hr * 0.3);
  ctx.lineTo(hx + hr * 0.12, hy + hr * 0.3);
  ctx.lineTo(hx, hy + hr * 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = Math.max(1, s * 0.018);
  ctx.strokeStyle = dark ? '#d9cbb8' : OUTLINE;
  ctx.beginPath();
  ctx.moveTo(hx, hy + hr * 0.44);
  ctx.lineTo(hx, hy + hr * 0.56);
  ctx.stroke();
  // whiskers
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = dark ? '#d9cbb8' : OUTLINE;
  for (const side of [-1, 1]) {
    for (const dy of [0.38, 0.55]) {
      ctx.beginPath();
      ctx.moveTo(hx + side * hr * 0.55, hy + hr * dy);
      ctx.lineTo(hx + side * hr * 1.35, hy + hr * (dy + (dy - 0.46) * 0.8));
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // floating z's above the head
  for (let i = 0; i < 2; i++) {
    const zp = (t * 0.5 + i * 0.5) % 1;
    ctx.globalAlpha = Math.sin(zp * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = OUTLINE;
    ctx.font = `700 ${Math.max(10, s * (0.13 + zp * 0.1))}px Fredoka, PatiCyrillic, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = Math.max(2, s * 0.03);
    const zx = s * (-0.02 + zp * 0.16), zy = -s * (0.2 + zp * 0.22);
    ctx.strokeText('z', zx, zy);
    ctx.fillText('z', zx, zy);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

/** Two curved arrows circling a spin cat so players know it turns. */
export function drawSpinRing(ctx: CanvasRenderingContext2D, x: number, y: number, cs: number, t: number, color: string): void {
  const r = cs * 0.44;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 1.6);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = Math.max(2, cs * 0.05);
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const a0 = i * Math.PI + 0.25, a1 = a0 + Math.PI * 0.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, a0, a1);
    ctx.stroke();
    const hx = Math.cos(a1) * r, hy = Math.sin(a1) * r;
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(a1 + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(cs * 0.08, 0);
    ctx.lineTo(-cs * 0.04, -cs * 0.06);
    ctx.lineTo(-cs * 0.04, cs * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** Hats, bows and the rest for collection cats, in the cat's local space (facing up). */
function drawAccessory(ctx: CanvasRenderingContext2D, acc: Accessory, s: number, hy: number, ey: number, lw: number, eyesShut: boolean, tint?: string): void {
  ctx.save();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = lw * 0.8;
  ctx.lineJoin = 'round';
  const path = (pts: number[][], fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * s, hy + y * s) : ctx.moveTo(x * s, hy + y * s)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  const dot = (x: number, y: number, r: number, fill: string, stroke = true) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x * s, hy + y * s, r * s, 0, Math.PI * 2);
    ctx.fill();
    if (stroke) ctx.stroke();
  };
  switch (acc) {
    case 'crown':
      path([[-0.13, -0.13], [-0.15, -0.3], [-0.075, -0.2], [0, -0.33], [0.075, -0.2], [0.15, -0.3], [0.13, -0.13]], tint ?? '#ffd34d');
      dot(0, -0.17, 0.025, '#ff5d73');
      dot(-0.08, -0.155, 0.017, '#4fb3ff', false);
      dot(0.08, -0.155, 0.017, '#4fb3ff', false);
      break;
    case 'bow':
      path([[0.16, -0.2], [0.05, -0.28], [0.06, -0.12]], tint ?? '#ff7eb0');
      path([[0.16, -0.2], [0.27, -0.28], [0.26, -0.12]], tint ?? '#ff7eb0');
      dot(0.16, -0.2, 0.035, tint ? darken(tint, 0.18) : '#ff4f93');
      break;
    case 'glasses': {
      if (eyesShut) break;
      const y = ey - hy;
      ctx.fillStyle = 'rgba(200, 230, 255, 0.35)';
      ctx.lineWidth = lw * 0.9;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * 0.095 * s, hy + y * s, 0.068 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-0.027 * s, hy + (y - 0.01) * s);
      ctx.quadraticCurveTo(0, hy + (y - 0.035) * s, 0.027 * s, hy + (y - 0.01) * s);
      ctx.stroke();
      break;
    }
    case 'scarf':
      // band around the neck and one end hanging over the back
      ctx.fillStyle = tint ?? '#e8424f';
      pill(ctx, -0.2 * s, hy + 0.15 * s, 0.4 * s, 0.08 * s, 0.04 * s);
      ctx.fill();
      ctx.stroke();
      path([[0.06, 0.2], [0.17, 0.2], [0.2, 0.42], [0.09, 0.42]], tint ?? '#e8424f');
      ctx.strokeStyle = '#fff3e0';
      ctx.lineWidth = lw * 0.7;
      for (const x of [-0.1, 0, 0.1]) {
        ctx.beginPath();
        ctx.moveTo(x * s, hy + 0.16 * s);
        ctx.lineTo(x * s, hy + 0.22 * s);
        ctx.stroke();
      }
      break;
    case 'pirate': {
      // red bandana on the crown, a patch over the left eye
      path([[-0.2, -0.1], [-0.16, -0.2], [0, -0.24], [0.16, -0.2], [0.2, -0.1], [0, -0.13]], '#d93a3a');
      dot(-0.07, -0.18, 0.012, '#fff', false);
      dot(0.06, -0.19, 0.012, '#fff', false);
      dot(0.12, -0.15, 0.012, '#fff', false);
      ctx.strokeStyle = '#1d1715';
      ctx.lineWidth = lw * 0.7;
      ctx.beginPath();
      ctx.moveTo(-0.22 * s, hy - 0.11 * s);
      ctx.lineTo(0.2 * s, hy + 0.04 * s);
      ctx.stroke();
      ctx.fillStyle = '#1d1715';
      ctx.beginPath();
      ctx.ellipse(-0.095 * s, ey, 0.058 * s, 0.062 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'wizard':
      ctx.fillStyle = '#6a4bc4';
      ctx.beginPath();
      ctx.ellipse(0, hy - 0.15 * s, 0.24 * s, 0.075 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      path([[-0.13, -0.16], [0.04, -0.46], [0.13, -0.16]], '#7c5ce0');
      drawStar(ctx, 0.01 * s, hy - 0.25 * s, 0.045 * s, '#ffd34d');
      break;
    case 'chef':
      ctx.fillStyle = '#ffffff';
      pill(ctx, -0.12 * s, hy - 0.22 * s, 0.24 * s, 0.08 * s, 0.02 * s);
      ctx.fill();
      ctx.stroke();
      for (const [x, y, r] of [[-0.1, -0.29, 0.075], [0.1, -0.29, 0.075], [0, -0.33, 0.09]]) dot(x, y, r, '#ffffff');
      break;
    case 'flower': {
      // a five-petal flower tucked by the left ear
      const c = tint ?? '#ff8fb8';
      ctx.lineWidth = lw * 0.5;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
        dot(-0.16 + Math.cos(a) * 0.052, -0.21 + Math.sin(a) * 0.052, 0.04, c);
      }
      dot(-0.16, -0.21, 0.03, '#ffcf40');
      break;
    }
    case 'beret':
      ctx.fillStyle = tint ?? '#d93a5a';
      ctx.beginPath();
      ctx.ellipse(0.03 * s, hy - 0.19 * s, 0.21 * s, 0.085 * s, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      dot(0.06, -0.28, 0.02, darken(tint ?? '#d93a5a', 0.2));
      break;
    case 'headphones': {
      // band over the crown of the head, a cup over each ear
      const c = tint ?? '#2fb4a8';
      ctx.beginPath();
      ctx.ellipse(0, hy - 0.02 * s, 0.235 * s, 0.25 * s, 0, Math.PI * 1.08, Math.PI * 1.92);
      ctx.lineWidth = 0.075 * s;
      ctx.strokeStyle = OUTLINE;
      ctx.stroke();
      ctx.lineWidth = 0.045 * s;
      ctx.strokeStyle = c;
      ctx.stroke();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = lw * 0.8;
      for (const side of [-1, 1]) {
        ctx.fillStyle = c;
        pill(ctx, side * 0.215 * s - 0.045 * s, hy - 0.11 * s, 0.09 * s, 0.15 * s, 0.04 * s);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'santa':
      // floppy red hat leaning to the right, white trim and pompom
      path([[-0.15, -0.17], [0.07, -0.36], [0.22, -0.43], [0.15, -0.17]], tint ?? '#e23d3d');
      ctx.fillStyle = '#ffffff';
      pill(ctx, -0.19 * s, hy - 0.215 * s, 0.38 * s, 0.075 * s, 0.037 * s);
      ctx.fill();
      ctx.stroke();
      dot(0.22, -0.43, 0.042, '#ffffff');
      break;
  }
  ctx.restore();
}

/** Rounded rectangle path (ctx.roundRect is missing on older Android WebViews). */
/** A hex colour a little darker (amount 0..1). */
function darken(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.round(v * (1 - amount)).toString(16).padStart(2, '0');
  return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

/** Twinkling sparkles for the golden cat. */
function drawSparkles(ctx: CanvasRenderingContext2D, s: number, hy: number): void {
  const t = performance.now() / 1000;
  for (let i = 0; i < 3; i++) {
    const k = (Math.sin(t * 2.4 + i * 2.1) + 1) / 2;
    if (k < 0.25) continue;
    const a = i * 2.1 + 0.6;
    drawStar(ctx, Math.cos(a) * s * 0.3, hy + s * 0.18 + Math.sin(a) * s * 0.34, s * 0.06 * k, `rgba(255, 246, 190, ${k})`);
  }
}
