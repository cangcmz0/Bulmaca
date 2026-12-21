// Checks that every tap on a cat plays a sound: the next note of the level's tune (synth notes,
// no cat recording). Needs `npx vite preview --port 4173`.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 390, height: 780 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => {
    window.__plays = [];
    const st = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) {
      window.__plays.push({ at: performance.now(), dur: Math.round(this.buffer.duration * 1000), rate: this.playbackRate.value });
      return st.apply(this, a);
    };
    window.__osc = 0;
    window.__freqs = [];
    const os = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...a) { window.__osc++; return os.apply(this, a); };
    const sv = AudioParam.prototype.setValueAtTime;
    AudioParam.prototype.setValueAtTime = function (v, t) { if (this.__osc) window.__freqs.push(Math.round(v)); return sv.call(this, v, t); };
    const co = BaseAudioContext.prototype.createOscillator;
    BaseAudioContext.prototype.createOscillator = function () { const o = co.call(this); o.frequency.__osc = true; return o; };
    localStorage.setItem('kedi-kacisi-save-v1', JSON.stringify({ level: 12, tutorialDone: true, sound: true, music: false, seenKinds: ['spin', 'sleepy', 'scared'] }));
  });
  await p.goto('http://localhost:4173/?debug=1&lang=tr');
  await p.waitForTimeout(1500);
  const before = await p.evaluate(() => window.__plays.length);
  await p.click('#play-btn', { force: true });
  await p.waitForTimeout(2200); // banner + sample decode
  const out = [];
  for (let i = 0; i < 14; i++) {
    const target = await p.evaluate(() => {
      const kk = window.__kk;
      const free = kk.state.free().filter((c) => !kk.state.asleep?.has?.(c.id) && !c.asleep);
      const c = free[0];
      if (!c) return null;
      const { px, py } = kk.renderer.cellCenter(c.x, c.y);
      const r = document.getElementById('board').getBoundingClientRect();
      return { x: r.left + px, y: r.top + py };
    });
    if (!target) break;
    const n0 = await p.evaluate(() => window.__plays.length);
    const o0 = await p.evaluate(() => window.__osc);
    const f0 = await p.evaluate(() => window.__freqs.length);
    await p.mouse.click(target.x, target.y);
    await p.waitForTimeout(i < 7 ? 450 : 120); // slow taps, then fast taps
    const res = await p.evaluate(([n, o, f]) => ({ plays: window.__plays.slice(n), osc: window.__osc - o, melody: window.__freqs[f] }), [n0, o0, f0]);
    out.push(res);
  }
  console.log('plays before tap (should be 0):', before);
  out.forEach((r, i) => console.log(`tap ${i + 1}: note ${r.melody} Hz, synth oscillators ${r.osc}, recordings ${r.plays.length}`));
  const silent = out.filter((r) => r.osc < 3).length;
  const meows = out.filter((r) => r.plays.length > 0).length;
  console.log('taps:', out.length, 'silent taps:', silent, 'taps with a meow:', meows, 'distinct notes:', new Set(out.map((r) => r.melody)).size, 'page errors:', errs);
  await b.close();
})();
