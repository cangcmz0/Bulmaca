// Checks that every tap on a cat plays a sound, and that it is always the same recording.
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
    const os = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...a) { window.__osc++; return os.apply(this, a); };
    localStorage.setItem('kedi-kacisi-save-v1', JSON.stringify({ level: 12, tutorialDone: true, sound: true, music: false }));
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
    await p.mouse.click(target.x, target.y);
    await p.waitForTimeout(i < 7 ? 450 : 120); // slow taps, then fast taps
    const res = await p.evaluate(([n, o]) => ({ plays: window.__plays.slice(n), osc: window.__osc - o }), [n0, o0]);
    out.push(res);
  }
  console.log('plays before tap (should be 0):', before);
  out.forEach((r, i) => console.log(`tap ${i + 1}:`, JSON.stringify(r.plays.map((x) => x.dur + 'ms@' + x.rate)), 'synth osc:', r.osc));
  const durs = new Set(out.flatMap((r) => r.plays.map((x) => x.dur)));
  const silent = out.filter((r) => r.plays.length === 0 && r.osc === 0).length;
  console.log('distinct recordings on taps:', [...durs], 'silent taps:', silent, 'page errors:', errs);
  await b.close();
})();
