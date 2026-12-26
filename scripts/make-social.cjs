// Ten vertical videos (1080x1920, 30 fps, H.264 + AAC) for TikTok, Reels and Shorts, played in the real game.
// The page runs on a fake clock and every frame is captured on its own, so the picture is sharp and
// never drops a frame. Text stays inside the area the apps keep free of buttons.
// Needs both servers:  npx vite build && npx vite preview --port 4173   and   npx vite --port 5173
// Usage: node scripts/make-social.cjs [name...]        --stills: two JPEGs a second instead of a video   --mix: only redo the sound
const { chromium } = require('playwright');
const { execFileSync, spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const FPS = 30, DT = 1000 / FPS;
const OUT = 'store/videos/sosyal';
const VOICE = require('./social-voice.json'); // seconds per spoken line; recordings: store/videos/ses/<name>.mp3
const TMP = path.join(os.tmpdir(), 'patikac-social');
const b64 = (f, type) => `data:image/${type};base64,` + fs.readFileSync(f).toString('base64');
const cat = (id) => b64(`src/assets/cats/${id}.webp`, 'webp');
const ICON = b64('store/icon-512.png', 'png');

/** Runs before the game: seeded randomness and a clock that only moves when we say so. */
const FAKE_CLOCK = (seed) => {
  let r = seed;
  Math.random = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
  Object.defineProperty(window, 'devicePixelRatio', { get: () => 2 }); // the board stays sharp when the camera zooms in
  let now = 1000, seq = 1;
  const base = Date.UTC(2026, 11, 20, 12);
  const timers = new Map(), frames = new Map(), seen = new Map();
  performance.now = () => now;
  Date.now = () => base + now;
  window.setTimeout = (fn, ms = 0, ...a) => { timers.set(seq, { at: now + Math.max(0, ms), fn, a }); return seq++; };
  window.setInterval = (fn, ms = 0, ...a) => { timers.set(seq, { at: now + Math.max(1, ms), every: Math.max(1, ms), fn, a }); return seq++; };
  window.clearTimeout = window.clearInterval = (id) => { timers.delete(id); };
  window.requestAnimationFrame = (fn) => { frames.set(seq, fn); return seq++; };
  window.cancelAnimationFrame = (id) => { frames.delete(id); };
  window.__step = (ms) => {
    const end = now + ms;
    for (;;) {
      let next = null, id = 0;
      for (const [k, t] of timers) if (t.at <= end && (!next || t.at < next.at)) { next = t; id = k; }
      if (!next) break;
      now = Math.max(now, next.at);
      if (next.every) next.at += next.every; else timers.delete(id);
      next.fn(...next.a);
    }
    now = end;
    const fs = [...frames.values()]; frames.clear();
    for (const f of fs) f(now);
    window.__v?.frame(ms);
    // CSS animations and transitions follow the same clock
    for (const a of document.getAnimations()) {
      if (!seen.has(a)) { a.pause(); seen.set(a, now); }
      const t = now - seen.get(a), done = a.effect.getComputedTiming().endTime;
      if (t >= done) a.finish(); else a.currentTime = t;
    }
  };
};

/** Captions, camera, finger and labels, drawn over the game. Sizes are in the 360x640 layout. */
const HELPERS = () => {
  const css = document.createElement('style');
  css.textContent = `
    #tip, #modal, .bar, #back-btn, #toast { display: none !important; }
    #game .hud { grid-template-columns: 1fr auto; padding: 0 18px; }
    #game .hud-title { text-align: left; font-size: 22px; }
    #game { padding: 40px 6px 118px !important; }
    #game .subhud, #game.clean .hud { visibility: hidden; } #game.split .hud, #game.split .subhud { display: none; }
    #stage { margin-top: 62px; }
    .noboss #banner { display: none !important; }
    .vcap { position: fixed; left: 14px; right: 14px; top: 84px; height: 72px; z-index: 57; display: flex; align-items: center; justify-content: center;
      text-align: center; pointer-events: none; font: 600 27px/1.12 Fredoka, sans-serif; color: #fff; -webkit-text-stroke: 7px #3b2722; paint-order: stroke fill; }
    .vcap.pop { animation: vpop .3s cubic-bezier(.2,1.7,.4,1) both; }
    .vcap.big { font-size: 34px; } .vcap.small { font-size: 23px; }
    .vcap.mid { top: 270px; height: 100px; font-size: 44px; z-index: 57; }
    .vcap.plate span { background: rgba(59,39,34,.82); -webkit-text-stroke: 0; padding: 8px 18px; border-radius: 18px; }
    .split #stage, #game.split #stage { margin-top: 226px; } #game.split { padding: 6px 6px 104px !important; }
    .vsplit { position: fixed; left: 0; right: 0; top: 0; height: 216px; z-index: 40; overflow: hidden; border-bottom: 5px solid #3b2722; background: radial-gradient(circle at 50% 60%, #fff, #c39bff 70%); }
    .vsplit img { position: absolute; left: 50%; top: 34px; width: 188px; height: 188px; margin-left: -94px; object-fit: contain; transform-origin: 50% 100%; }
    .insplit .vcap { top: 184px; }
    .vcap.yellow { color: #ffe14d; } .vcap.red { color: #ff6b5e; }
    @keyframes vpop { from { transform: scale(.4); opacity: 0 } }
    .vdark { position: fixed; inset: 0; z-index: 45; background: rgba(30,14,20,.55); }
    .vlab { position: absolute; z-index: 5; width: 30px; height: 30px; margin: -15px; border-radius: 50%; background: #ffe14d; border: 3px solid #3b2722;
      font: 600 19px/24px Fredoka, sans-serif; text-align: center; color: #3b2722; box-shadow: 0 3px 0 #3b2722; animation: vpop .3s both; }
    .vlab.ok { background: #5fd07a; color: #fff; } .vlab.no { background: #ff6b5e; color: #fff; }
    .vtap { position: absolute; z-index: 6; width: 34px; height: 34px; margin: -17px; border-radius: 50%; background: rgba(255,255,255,.55); border: 3px solid #fff;
      box-shadow: 0 0 0 2px rgba(59,39,34,.6); animation: vtap .32s ease-out both; pointer-events: none; }
    @keyframes vtap { from { transform: scale(.5); opacity: 1 } 40% { transform: scale(.8); opacity: 1 } to { transform: scale(1.7); opacity: 0 } }
    .vcount { position: fixed; left: 50%; top: 470px; margin-left: -32px; width: 64px; height: 64px; border-radius: 50%; z-index: 52; background: #fff; border: 5px solid #3b2722;
      box-shadow: 0 5px 0 #3b2722; font: 600 38px/54px Fredoka, sans-serif; color: #ff5a4a; text-align: center; box-sizing: border-box; animation: vpop .25s both; }
    .vclock { position: fixed; left: 50%; top: 42px; transform: translateX(-50%); z-index: 52; padding: 1px 14px; border-radius: 14px; white-space: nowrap; background: #1f1a2e; border: 4px solid #3b2722;
      font: 600 27px/1.2 Fredoka, sans-serif; color: #7dffb0; letter-spacing: 1px; }
    .vcard { position: fixed; inset: 0; z-index: 56; display: flex; flex-direction: column; align-items: center; padding-top: 158px; font-family: Fredoka, sans-serif; text-align: center; color: #3b2722; }
    .vcard img { width: 236px; height: 236px; object-fit: contain; }
    .vcard h2 { margin: 4px 0 0; font-size: 42px; line-height: 1; color: #fff; -webkit-text-stroke: 8px #3b2722; paint-order: stroke fill; }
    .vcard p { margin: 10px 0 0; width: 270px; padding: 10px 14px; box-sizing: border-box; border-radius: 18px; background: #fff; border: 4px solid #3b2722; font-size: 20px; line-height: 1.15; font-weight: 600; }
    .vend { position: fixed; inset: 0; z-index: 60; display: flex; flex-direction: column; align-items: center; padding-top: 104px; font-family: Fredoka, sans-serif; text-align: center;
      background: radial-gradient(circle at 50% 32%, #ffd9b0, #ff9d69 70%); animation: vfade .15s both; }
    @keyframes vfade { from { opacity: 0 } }
    .vend .ask { min-height: 62px; margin: 0 24px; font-size: 27px; line-height: 1.12; font-weight: 600; color: #fff; -webkit-text-stroke: 7px #3b2722; paint-order: stroke fill; display: flex; align-items: center; }
    .vend img.icon { width: 112px; height: 112px; margin-top: 18px; border-radius: 27px; border: 5px solid #3b2722; box-shadow: 0 7px 0 #3b2722; animation: vpop .35s both; }
    .vend h1 { margin: 14px 0 0; font-size: 50px; line-height: 1; color: #fff; -webkit-text-stroke: 9px #3b2722; paint-order: stroke fill; }
    .vend .cta { margin-top: 14px; padding: 10px 22px; border-radius: 20px; background: #fff; color: #3b2722; font-size: 21px; font-weight: 600; border: 4px solid #3b2722; box-shadow: 0 5px 0 #3b2722; animation: vbeat .8s .3s infinite; }
    @keyframes vbeat { 50% { transform: scale(1.06) } }
    .vend .row { display: flex; margin-top: 10px; } .vend .row img { width: 88px; height: 88px; object-fit: contain; margin: 0 -6px; animation: vpop .35s both; }`;
  document.head.appendChild(css);
  const add = (cls, html, parent = document.body) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; parent.appendChild(d); return d; };
  const Z = 3; // the page zoom; the renderer works in screen pixels
  const cam = { x: 180, y: 320, s: 1 };
  let from = null, to = null, k = 0, ms = 1, shake = 0;
  const at = (c) => { const p = window.__kk.renderer.cellCenter(c.x, c.y); return { left: p.px / Z, top: p.py / Z }; };
  const app = document.getElementById('app');
  const apply = () => {
    const j = shake > 0 ? shake : 0;
    const tx = 180 - cam.x * cam.s + Math.sin(performance.now() / 17) * j, ty = 320 - cam.y * cam.s + Math.cos(performance.now() / 13) * j;
    app.style.transformOrigin = '0 0';
    app.style.transform = cam.s === 1 && !j ? '' : `translate(${tx}px, ${ty}px) scale(${cam.s})`;
  };
  window.__v = {
    t0: performance.now(), events: [],
    now() { return (performance.now() - this.t0) / 1000; },
    mark(kind, arg = '0', d = 0) { this.events.push(`${(this.now() + d).toFixed(3)}:${kind}:${arg}`); },
    frame(dt) {
      if (to) { k = Math.min(1, k + dt / ms); const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; for (const a of ['x', 'y', 's']) cam[a] = from[a] + (to[a] - from[a]) * e; if (k === 1) to = null; }
      if (shake > 0) shake = Math.max(0, shake - dt * 0.03);
      const dj = document.querySelector('.vsplit img'); // nods along with the music
      if (dj) { const b = this.now() * Math.PI * 1.6; dj.style.transform = `rotate(${Math.sin(b) * 3}deg) scaleY(${1 - Math.abs(Math.sin(b)) * 0.045})`; }
      apply();
    },
    cap(text, cls = '', quiet = false) {
      document.querySelectorAll('.vcap').forEach((e) => e.remove());
      if (!text) return;
      add(`vcap ${quiet ? '' : 'pop'} ${cls}`, `<span>${text}</span>`);
      if (!quiet) this.mark('p');
    },
    dark(on) { document.querySelectorAll('.vdark').forEach((e) => e.remove()); if (on) add('vdark', ''); },
    shake(n) { shake = n; },
    cut(x = 180, y = 320, s = 1) { to = null; Object.assign(cam, { x, y, s }); apply(); },
    move(x, y, s, d) { from = { ...cam }; to = { x, y, s }; k = 0; ms = d; },
    /** Camera target that puts a cat in the middle of the free area. */
    onCat(id, s) { const c = at(window.__kk.state.cats.get(id)), st = document.getElementById('stage'); let x = 0, y = 0; for (let e = st; e && e !== app; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return { x: x + c.left, y: y + c.top - 15 / s, s }; },
    label(id, text, cls = '') { const p = at(window.__kk.state.cats.get(id)); const d = add(`vlab ${cls}`, text, document.getElementById('stage')); d.dataset.cat = id; d.style.left = `${p.left - 13}px`; d.style.top = `${p.top - 14}px`; },
    unlabel() { document.querySelectorAll('.vlab').forEach((e) => e.remove()); },
    count(n) { document.querySelectorAll('.vcount').forEach((e) => e.remove()); if (n) { add('vcount', String(n)); this.mark('i'); } },
    clock(t) { document.querySelectorAll('.vclock').forEach((e) => e.remove()); if (t) add('vclock', t); },
    card(html, bg) { document.querySelectorAll('.vcard').forEach((e) => e.remove()); if (html) add('vcard', html).style.background = bg; },
    split(img) { document.body.classList.add('insplit'); add('vsplit', `<img src="${img}">`); },
    end(ask, icon, cats) {
      this.cap(''); this.count(0); this.clock('');
      setTimeout(() => { this.dark(false); this.card(''); }, 250);
      add('vend', `<div class="ask"><span>${ask}</span></div><img class="icon" src="${icon}"><h1>Patikaç</h1><div class="cta">Google Play'de ücretsiz</div><div class="row">${cats.map((c, i) => `<img src="${c}" style="animation-delay:${0.1 + i * 0.07}s">`).join('')}</div>`);
      this.mark('s'); this.mark('m', '0', 0.35);
    },
    tap(id, finger = true) {
      const kk = window.__kk, c = kk.state.cats.get(id), board = document.getElementById('board');
      if (!c) return;
      const held = app.style.transform; app.style.transform = ''; // the game reads taps in board pixels
      const p = kk.renderer.cellCenter(c.x, c.y), r = board.getBoundingClientRect();
      const n = kk.state.history.length, lives = kk.state.lives, asleep = kk.state.asleep.size;
      board.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + p.px, clientY: r.top + p.py, bubbles: true }));
      app.style.transform = held;
      if (finger) { const d = add('vtap', '', document.getElementById('stage')); const q = at(c); d.style.left = `${q.left}px`; d.style.top = `${q.top}px`; setTimeout(() => d.remove(), 320); }
      if (kk.state.history.length > n) this.mark('e'); else if (kk.state.lives < lives) this.mark('b', '0', 0.12); else if (kk.state.asleep.size < asleep) this.mark('k');
    },
  };
};

class Film {
  constructor(page, sink, voice) { this.voice = voice; this.lines = []; this.quietAt = 0; this.p = page; this.sink = sink; this.rolling = false; this.n = 0; }
  v(fn, ...a) { return this.p.evaluate(([fn, a]) => window.__v[fn](...a), [fn, a]); }
  /** Lets time pass; while rolling, every step becomes a frame. */
  async wait(ms) {
    for (let i = 0; i < Math.round(ms / DT); i++) {
      await this.p.evaluate((d) => window.__step(d), DT);
      if (this.rolling) await this.sink(this.cdp, this.n++);
    }
  }
  /** Opens a level off camera, past its banner. */
  async level(n, { banner = false, settle = 2600 } = {}) {
    const was = this.rolling; this.rolling = false;
    await this.p.evaluate(([n, banner]) => { document.body.classList.toggle('noboss', !banner); window.__kk.start(n); window.dispatchEvent(new Event('resize')); }, [n, banner]);
    await this.p.waitForTimeout(150); // room picture
    if (!banner) await this.wait(settle);
    this.rolling = was;
  }
  async roll() { await this.p.evaluate(() => { window.__v.t0 = performance.now(); window.__v.events = []; }); this.rolling = true; }
  /** The next winning move, or null. */
  next() { return this.p.evaluate(() => { const s = window.__kk.state; if (!s || s.won || !s.cats.size) return null; const h = s.hint(); return h.kind === 'move' ? h.cat.id : null; }); }
  async tap(id, gap = 0, finger = true) {
    if (await this.p.evaluate((id) => window.__kk.state.asleep.has(id), id)) { await this.v('tap', id, finger); await this.wait(130); }
    await this.v('tap', id, finger); if (gap) await this.wait(gap);
  }
  async solve(count, gap, finger = true) {
    for (let i = 0; i < count; i++) { const id = await this.next(); if (id === null) return i; await this.tap(id, typeof gap === 'function' ? gap(i) : gap, finger); }
    return count;
  }
  /** Clears most of a board off camera and leaves `left` cats. */
  async skipTo(left) {
    const was = this.rolling; this.rolling = false;
    while ((await this.p.evaluate(() => window.__kk.state.cats.size)) > left) if (!(await this.solve(1, 100, false))) break;
    await this.wait(1500); this.rolling = was;
  }
  /** A careless game that really ends with no way out: the cats tapped, in order. */
  careless(ns, lo, hi) {
    return this.p.evaluate(([ns, lo, hi]) => {
      for (let tries = 0; tries < 1200; tries++) {
        const n = ns[tries % ns.length];
        window.__kk.start(n);
        const s = window.__kk.state, ids = [];
        s.wakeAll();
        while (!s.stuck && s.cats.size && ids.length <= hi) { const f = s.free(); const c = f[Math.floor(Math.random() * f.length)]; s.tap(c.x, c.y); ids.push(c.id); }
        if (s.stuck && ids.length >= lo && ids.length <= hi) return { n, ids };
      }
      return null;
    }, [ns, lo, hi]);
  }
  /** Awake cats that would bump right now. */
  blocked() { return this.p.evaluate(() => { const s = window.__kk.state, f = new Set(s.free().map((c) => c.id)); return [...s.cats.values()].filter((c) => !f.has(c.id) && !s.asleep.has(c.id)).map((c) => c.id); }); }
  async zoomTo(id, s, ms) { const c = await this.p.evaluate(([id, s]) => window.__v.onCat(id, s), [id, s]); if (ms) await this.v('move', c.x, c.y, c.s, ms); else await this.v('cut', c.x, c.y, c.s); }
  async countdown(ms) { for (const n of [3, 2, 1]) { await this.v('count', n); await this.wait(ms); } await this.v('count', 0); }
  /** Starts spoken line `i` now; the picture carries on. */
  async say(i) { const t = this.n / FPS; this.lines.push({ i, t }); this.quietAt = t + this.voice[i]; await this.v('mark', 'v', this.voice[i].toFixed(2)); }
  /** Waits until the current line is over, plus `pad` seconds. */
  async done(pad = 0.12) { const left = this.quietAt + pad - this.n / FPS; if (left > 0) await this.wait(left * 1000); }
  /** Plays winning moves for as long as the current line lasts. */
  async solveWhile(gap) { while (this.n / FPS < this.quietAt) if (!(await this.solve(1, gap))) { await this.done(); break; } }
  /** The closing card, with spoken line `turn` (or the line already running). */
  async end(ask, turn, cats = ['duman', 'tarcin', 'gece']) { await this.v('end', ask, ICON, cats.map(cat)); if (turn !== null) { await this.wait(150); await this.say(turn); } const t = this.n; await this.done(0.5); const short = 2.4 * FPS - (this.n - t); if (short > 0) await this.wait(short * DT); }
}

const FILMS = {
  // 1. A quiz: only one of the marked cats can really leave
  async quiz(f) {
    const mark = async () => {
      const right = await f.next(), wrong = await f.blocked();
      const ids = await f.p.evaluate(([right, wrong]) => {
        const s = window.__kk.state, gap = (p, q) => { const c = s.cats.get(p), d = s.cats.get(q); return Math.abs(c.x - d.x) + Math.abs(c.y - d.y); };
        const far = wrong.filter((id) => gap(id, right) >= 2), a = far[0], b = far.slice(1).find((id) => gap(id, a) >= 2);
        return [a, right, b].sort((p, q) => s.cats.get(p).y - s.cats.get(q).y);
      }, [right, wrong]);
      for (let i = 0; i < 3; i++) await f.v('label', ids[i], 'ABC'[i]);
      return { right, letter: 'ABC'[ids.indexOf(right)] };
    };
    const reveal = async (r, turn, letter) => {
      if (r.letter !== letter) throw new Error(`the voice says ${letter}, the board says ${r.letter}`);
      await f.v('unlabel'); await f.v('label', r.right, letter, 'ok'); await f.say(turn);
      await f.v('cap', `Cevap: ${letter} ✅`, 'big yellow'); await f.wait(1100);
      await f.v('unlabel'); await f.tap(r.right, 300);
    };
    await f.level(3);
    let r = await mark();
    await f.v('cap', 'Sadece biri kaçabilir.<br>Hangisi? 🤔', '', true);
    await f.roll(); await f.say(0); await f.done(-0.2); await f.countdown(620);
    await reveal(r, 1, 'C'); await f.solveWhile(330); 
    await f.level(9); r = await mark();
    await f.v('mark', 's'); await f.v('cap', 'Bir de bunu dene 😼', 'big'); await f.say(2); await f.done(); await f.countdown(620);
    await reveal(r, 3, 'B'); await f.solveWhile(190); await f.solve(3, 190);
    await f.end('Kaçını bildin?<br>Yoruma yaz 👇', 4);
  },
  // 2. "This player…": one careless game that really locks up
  async kistirildi(f) {
    const game = await f.careless([9], 11, 14); if (!game) throw new Error('no careless game');
    const { ids } = game; await f.level(9);
    await f.v('cap', 'Bu oyuncu sırayı<br>hiç düşünmedi 😬', '', true);
    await f.roll(); await f.say(0);
    const last = ids.length - 1; let i = 0;
    for (; i < 5; i++) await f.tap(ids[i], 640);
    await f.done(); await f.say(1); await f.v('cap', 'Kaç kedim, kaç! 🏃', 'big');
    for (; i < 8; i++) await f.tap(ids[i], 380);
    await f.done(); await f.say(2); await f.v('cap', 'Fırıldaklar her<br>kaçışta dönüyor 🌀');
    const spin = await f.p.evaluate(() => [...window.__kk.state.cats.values()].find((c) => c.kind === 'spin')?.id ?? null);
    if (spin !== null) await f.p.evaluate((id) => window.__kk.renderer.spotlight([...window.__kk.state.cats.values()].filter((c) => c.kind === 'spin').map((c) => c.id), 2600), spin);
    const gap = 2300 / Math.max(1, last - i);
    for (; i < last; i++) await f.tap(ids[i], gap);
    await f.done(); await f.tap(ids[last], 250);
    await f.v('mark', 'q', '2.4'); await f.say(3); await f.v('cap', 'Bir dakika…', 'big'); await f.wait(1100);
    await f.v('cap', 'Niye kimse<br>kaçamıyor? 😨'); await f.done();
    await f.v('mark', 'z'); await f.v('dark', true); await f.v('shake', 9); await f.v('cap', 'KİLİTLENDİ! 🪤', 'mid red'); await f.say(4); await f.wait(1500);
    await f.end('Sen olsan önce<br>hangisine basardın?', null, ['tekir', 'dj', 'duman']);
  },
  // 3. A flawless run: every cat that leaves plays the next note
  async nota(f) {
    await f.level(15);
    await f.p.evaluate(() => window.__kk.state.wakeAll()); await f.wait(700);
    await f.v('cap', 'Sesi aç 🔊<br>Her kedi bir nota', 'big', true);
    await f.roll(); await f.say(0); await f.done(-0.25);
    await f.v('cap', ''); await f.v('move', 180, 335, 1.12, 5000);
    await f.solve(40, 430);
    await f.v('move', 180, 320, 1, 500); await f.v('mark', 'w', '0', 0.25); await f.wait(700);
    await f.v('cap', 'Kusursuz ✨', 'big yellow'); await f.wait(1500);
    await f.end('Bir daha dinle 😌', 1);
  },
  // 4. "POV: just a normal, calm cat game"
  async pov(f) {
    await f.level(1);
    await f.v('cap', 'POV: Sakin bir<br>kedi oyunu açtın 😌', '', true);
    await f.roll(); await f.say(0); await f.wait(1500); await f.solve(2, 700); await f.done();
    await f.say(1); await f.v('cap', 'Ay, çok tatlı! 🥰', 'big'); await f.solve(1, 500); await f.done();
    await f.say(2); await f.v('cap', 'Seviye 100.000', 'big'); await f.v('dark', true); await f.v('mark', 'q', '2.3'); await f.wait(1900);
    await f.level(100000); await f.v('dark', false); await f.v('cut', 105, 235, 2.7); await f.v('mark', 'z'); await f.v('shake', 10); await f.v('move', 180, 320, 1, 1300);
    await f.say(3); await f.v('cap', 'BU NE?! 💀', 'big red'); await f.wait(1900);
    const bad = await f.blocked();
    for (let i = 0; i < 3; i++) { await f.v('tap', bad[(i * 7 + 3) % bad.length]); await f.v('shake', 5); await f.wait(560); }
    await f.wait(200);
    await f.end('Kaçıncı seviyeye kadar<br>sakin kalırsın?', 4, ['korsan', 'kral', 'buyucu']);
  },
  // 5. Guess the direction: the sweating cat runs backwards
  async ters(f) {
    const free = () => f.p.evaluate(() => { const s = window.__kk.state, c = s.free().find((c) => c.kind === 'scared' && !s.asleep.has(c.id)); return c ? c.id : null; });
    await f.level(17); let id = await free();
    for (const n of [18, 20, 21, 25, 26, 33, 58]) { if (id !== null) break; await f.level(n); id = await free(); }
    if (id === null) throw new Error('no free scared cat');
    await f.p.evaluate(() => document.getElementById('game').classList.add('clean'));
    await f.zoomTo(id, 2.1);
    await f.v('cap', 'Bu kedi hangi<br>yöne kaçacak? 😰', 'plate', true);
    await f.roll(); await f.say(0); await f.wait(2300);
    await f.v('cap', 'Baktığı yöne mi 👀<br>tersine mi?', 'plate'); await f.done(-0.1); await f.countdown(560);
    await f.v('move', 180, 320, 1, 1000); await f.tap(id, 150); await f.say(1); await f.v('cap', 'TERSİNE! 😹', 'big yellow'); await f.wait(1300);
    await f.v('cap', 'Korkak kediler<br>geri geri kaçar');
    for (let i = 0; i < 9; i++) { const c = await free(); const go = c ?? await f.next(); if (go === null) break; await f.tap(go, c !== null ? 560 : 260); }
    await f.wait(200);
    await f.end('Beynin buna<br>alışabilir mi? 🧠', 2, ['atkili', 'sutlac', 'benek']);
  },
  // 6. Split screen: a cat with headphones "plays" the game under it
  async djkedi(f) {
    await f.p.evaluate(() => document.getElementById('game').classList.add('clean', 'split'));
    await f.level(9);
    await f.v('split', cat('dj'));
    await f.v('cap', 'Kedime oyun açtım 🎧', '', true);
    await f.roll(); await f.say(0); await f.wait(600); await f.solveWhile(430);
    await f.say(1); await f.v('cap', '“Mesaj atma.<br>Oynuyorum.”', 'yellow'); await f.solveWhile(360);
    await f.solve(3, 330);
    await f.say(2); await f.v('cap', 'Kaç saattir böylesin?'); await f.solveWhile(330);
    await f.say(3); await f.v('cap', '“Bir bölüm daha.”', 'yellow'); await f.solveWhile(300);
    await f.solve(14, 210); await f.wait(500);
    await f.end('Telefonu bırakmayan<br>arkadaşına gönder 😹', 4, ['duman', 'dj', 'gece']);
  },
  // 7. The boss is beaten… and comes back bigger
  async boss(f) {
    await f.level(16); await f.skipTo(6);
    await f.v('cap', 'Son kediler…<br>Boss’u yeniyorum 😎', '', true);
    await f.roll(); await f.say(0); await f.wait(300); await f.solve(6, 340); await f.done();
    await f.say(1); await f.v('cap', 'KAZANDIM! 🎉', 'big yellow'); await f.done();
    for (let i = 0; i < 60 && !(await f.p.evaluate(() => window.__kk.state.cats.size > 0)); i++) await f.wait(DT);
    await f.v('mark', 'q', '3'); await f.v('mark', 'z'); await f.v('shake', 9); await f.v('cap', ''); await f.say(2); await f.done();
    await f.say(3); await f.v('cap', 'NE DEMEK<br>İKİNCİ DALGA?! 😨', 'red'); await f.wait(1700);
    await f.say(4); await f.v('cap', 'Tamam. Sakinim. 🙃', 'big'); await f.solve(3, 330);
    const bad = await f.blocked(); await f.v('tap', bad[4 % bad.length]); await f.v('shake', 6); await f.wait(600);
    await f.v('cap', 'Sakinim. 🫠', 'big'); await f.solve(9, 200);
    await f.end('Sen 2. dalgayı<br>geçebilir misin?', 5, ['korsan', 'kral', 'sef']);
  },
  // 8. Pause the video: the cat you stop on is you
  async hangikedi(f) {
    const cats = [
      ['korsan', 'Korsan', 'Planı yok ama<br>özgüveni tam', '#7fc7d9'], ['sef', 'Şef', 'Gece 3’te<br>buzdolabının başında', '#ffc46b'], ['dj', 'DJ Pati', 'Kulaklığı var,<br>seni duymuyor', '#c39bff'],
      ['kral', 'Kral', 'Kirayı ödemiyor<br>ama ev onun', '#ff8f7a'], ['profesor', 'Profesör', 'Her konuda fikri var,<br>kimse sormadı', '#9fd48a'], ['atkili', 'Atkılı', 'Ağustosta bile<br>“biraz serin” der', '#8fb8ff'],
      ['ressam', 'Ressam', 'Duvarı tırmaladı,<br>adına sanat dedi', '#ffd873'], ['buyucu', 'Büyücü', 'İş görünce<br>ortadan kaybolur', '#a58cff'], ['prenses', 'Prenses', 'Mesajını gördü,<br>cevap vermeyecek', '#ff9fc6'],
      ['smokin', 'Smokin', 'Markete giderken<br>bile şık', '#b8c0cc'], ['lokum', 'Lokum', 'Diyete pazartesi<br>başlıyor', '#ffb3d1'], ['golge', 'Gölge', 'Gruptan çıktı,<br>kimse fark etmedi', '#8d93b8'],
    ].map(([id, n, t, bg]) => ({ html: `<img src="${cat(id)}"><h2>${n}</h2><p>${t}</p>`, bg: `radial-gradient(circle at 50% 40%, #fff, ${bg} 62%)` }));
    const show = (i) => f.v('card', cats[i % cats.length].html, cats[i % cats.length].bg);
    await f.level(9); for (let i = 0; i < cats.length; i++) await show(i); // decode every picture first
    await show(2);
    await f.v('cap', 'Videoyu durdur ⏸️<br>Hangi kedi sensin?', '', true);
    await f.roll(); await f.say(0); await f.wait(700);
    for (let i = 1; i <= 54; i++) { await show(i * 5); if (i % 4 === 0) await f.v('mark', 'p'); await f.wait(DT * 4); }
    await show(0); await f.v('mark', 'z'); await f.say(1); await f.v('cap', 'Ben: Korsan 🏴‍☠️', 'big'); await f.done(0.1);
    await f.end('Çıkan kediyi yoruma yaz,<br>arkadaşını etiketle 👇', 2, ['dj', 'korsan', 'prenses']);
  },
  // 9. "Just one more level"
  async birbolum(f) {
    const nights = [[9, '23:00', 'Bir bölüm oynayıp<br>uyuyacağım 😌', 520, 4], [13, '00:20', 'Bu son.', 300, 6], [21, '01:45', 'Tamam, bu<br>gerçekten son.', 210, 11], [33, '03:10', 'Boss’a az kaldı,<br>şimdi bırakılmaz! 👀', 120, 17]];
    for (let i = 0; i < nights.length; i++) {
      const [n, time, text, gap, taps] = nights[i];
      await f.level(n); await f.v('clock', time);
      await f.v('cap', text, text.includes('<br>') ? '' : 'big', i === 0);
      if (i === 0) await f.roll(); else await f.v('mark', 's');
      await f.say(i); await f.wait(350); await f.solve(taps, gap); await f.done(0.05);
    }
    await f.v('mark', 'q', '2.6'); await f.v('dark', true); await f.v('clock', '07:00 ⏰'); await f.v('cap', 'GÜNAYDIN ☀️', 'mid');
    for (const d of [0, 0.15, 0.3]) await f.v('mark', 'i', '0', d);
    await f.v('shake', 6); await f.wait(500); await f.say(4); await f.done(0.3);
    await f.end('Bunu yapan<br>arkadaşını etiketle 😹', 5, ['gece', 'duman', 'tekir']);
  },
  // 10. The maker's true story: testers said it was too easy
  async kolaydediler(f) {
    const game = await f.careless([41, 42, 43, 45, 46, 47, 50, 51], 7, 13); if (!game) throw new Error('no careless game');
    const { ids } = game;
    await f.level(6);
    await f.v('cap', 'Kendi oyunumu yaptım.<br>“Çok kolay” dediler 🙄', '', true);
    await f.roll(); await f.say(0); await f.wait(500); await f.solveWhile(330);
    await f.say(1); await f.v('cap', 'Ben de<br>zorlaştırdım.', 'big'); await f.solveWhile(330);
    await f.level(game.n); await f.v('mark', 'q', '1.4'); await f.v('mark', 'z'); await f.v('cut', 105, 235, 2.6); await f.v('move', 180, 320, 1, 1200); await f.v('shake', 9);
    await f.say(2); await f.v('cap', 'Buyurun 😼', 'big yellow'); await f.wait(1500);
    for (let i = 0; i < ids.length; i++) {
      if (i === 4) { const bad = await f.blocked(); await f.v('tap', bad[2 % bad.length]); await f.v('shake', 6); await f.wait(560); }
      await f.tap(ids[i], 260);
    }
    await f.v('mark', 'z'); await f.v('dark', true); await f.v('shake', 9); await f.v('cap', 'Hiçbiri<br>kaçamıyor! 🪤', 'mid red'); await f.say(3); await f.done(0.25);
    await f.end('Hâlâ kolay mı? 😼<br>Yoruma yaz', 4, ['profesor', 'kral', 'buyucu']);
  },
};

/** Game sound (already dipped under the speech) plus each spoken line at its moment. */
function mix(name, silent, wav, out, lines) {
  const vo = `store/videos/ses/${name}.mp3`, has = fs.existsSync(vo), turns = VOICE[name].turns;
  // plain gain (no loudness riding, that would undo the dip): the notes film is about the game's own sound
  const loud = spawnSync('ffmpeg', ['-nostdin', '-hide_banner', '-i', wav, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const gain = (name === 'nota' ? -15 : -23) - Number(loud.slice(loud.lastIndexOf('Summary')).match(/I:\s+(-?[\d.]+)/)[1]);
  const parts = has ? lines.map(({ i, t }, k) => {
    const from = turns.slice(0, i).reduce((a, b) => a + b, 0), d = turns[i];
    return `[2:a]atrim=${from.toFixed(3)}:${(from + d).toFixed(3)},asetpts=PTS-STARTPTS,aresample=44100,aformat=channel_layouts=stereo,afade=t=in:d=0.01,afade=t=out:st=${(d - 0.03).toFixed(3)}:d=0.03,adelay=${Math.round(t * 1000)}:all=1[v${k}]`;
  }) : [];
  const graph = has
    ? `${parts.join(';')};${lines.map((_, k) => `[v${k}]`).join('')}amix=inputs=${lines.length}:normalize=0,loudnorm=I=-15:TP=-2:LRA=9,aresample=44100[vo];[1:a]aresample=44100,volume=${gain.toFixed(1)}dB,alimiter=limit=0.6:level=0[bg];[bg][vo]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.84:level=0[a]`
    : '[1:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=44100[a]';
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-i', wav, ...(has ? ['-i', vo] : []), '-filter_complex', graph, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out]);
}

const outOf = (name) => path.join(OUT, `${String(Object.keys(FILMS).indexOf(name) + 1).padStart(2, '0')}-${name}.mp4`);

async function shoot(browser, name, stills) {
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'tr-TR' });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(FAKE_CLOCK, 4711 + index * 97);
  await page.addInitScript(() => localStorage.setItem('kedi-kacisi-save-v1', JSON.stringify({ tutorialDone: true, seenKinds: ['spin', 'sleepy', 'scared'], reminders: { spin: 10, sleepy: 10, scared: 10 }, hints: 5, sound: false, music: false, noAds: true, level: 9 })));
  await page.goto('http://localhost:4173/?debug=1&zoom=3&lang=tr', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(HELPERS);
  const cdp = await ctx.newCDPSession(page);
  const tmp = path.join(TMP, name); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  const silent = path.join(tmp, 'v.mp4');
  const enc = stills ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
  const f = new Film(page, async (cdp, n) => {
    if (stills && n % 15 && n) return;
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: stills ? 70 : 95 });
    const buf = Buffer.from(data, 'base64');
    if (stills) fs.writeFileSync(path.join(tmp, `${String(n).padStart(4, '0')}.jpg`), buf);
    else if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
  }, VOICE[name].turns);
  f.cdp = cdp;
  await FILMS[name](f);
  const events = await page.evaluate(() => window.__v.events);
  const secs = f.n / FPS;
  await ctx.close();
  if (!stills) {
    enc.stdin.end(); await new Promise((r) => enc.on('close', r));
    const wav = path.join(tmp, 'a.wav'), out = outOf(name);
    execFileSync('node', ['scripts/render-audio.cjs', 'soundtrack', secs.toFixed(2), wav, events.join(',')]);
    fs.writeFileSync(path.join(tmp, 'lines.json'), JSON.stringify({ secs, lines: f.lines }));
    mix(name, silent, wav, out, f.lines);
  }
  console.log(`${name}: ${secs.toFixed(1)} s, ${events.length} sounds${errors.length ? ', PAGE ERRORS: ' + errors.join(' | ') : ''}`);
}

(async () => {
  const args = process.argv.slice(2), stills = args.includes('--stills');
  const which = args.filter((a) => !a.startsWith('--'));
  const queue = which.length ? which : Object.keys(FILMS);
  fs.mkdirSync(OUT, { recursive: true });
  if (args.includes('--mix')) { // only the sound again, over pictures already shot
    for (const n of queue) { const tmp = path.join(TMP, n); mix(n, path.join(tmp, 'v.mp4'), path.join(tmp, 'a.wav'), outOf(n), JSON.parse(fs.readFileSync(path.join(tmp, 'lines.json'))).lines); console.log(`${n}: mixed`); }
    return;
  }
  let failed = 0;
  await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => {
    const browser = await chromium.launch();
    while (queue.length) { const n = queue.shift(); try { await shoot(browser, n, stills); } catch (e) { failed++; console.log(`${n}: FAILED ${e.stack.slice(0, 600)}`); } }
    await browser.close();
  }));
  process.exit(failed ? 1 : 0);
})();
