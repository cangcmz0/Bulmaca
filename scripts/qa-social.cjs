// Tester-report features: Settings "Rate" opens the Play listing, "Share" hands over a ready-made
// invite (copied on desktop), Android back asks before leaving from home and closes the question
// again, back in a level goes home, and the review sheet is asked for once at the win milestone.
// Needs `npx vite preview --port 4173`.
const { chromium } = require('playwright');

const KEY = 'kedi-kacisi-save-v1';
const URL = 'http://localhost:4173/?debug=1&lang=tr';

const modal = (p) => p.evaluate(() => {
  const m = document.getElementById('modal');
  if (m.classList.contains('hidden')) return null;
  return {
    title: document.getElementById('modal-title').textContent,
    actions: [...document.querySelectorAll('#modal-actions button')].map((b) => ({ label: b.textContent, primary: b.classList.contains('btn-primary') })),
  };
});
const clickLabel = (p, start) => p.evaluate((start) => {
  const b = [...document.querySelectorAll('#modal-actions button')].find((x) => x.textContent.startsWith(start));
  if (!b) return false;
  b.click();
  return true;
}, start);
const saved = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const visible = (p, id) => p.evaluate((id) => !document.getElementById(id).classList.contains('hidden'), id);

async function solve(p, n) {
  return p.evaluate(async (n) => {
    const kk = window.__kk;
    document.getElementById('modal').classList.add('hidden');
    kk.start(n);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await wait(['hard', 'boss'].includes(kk.state.level.kind) ? 1700 : 150);
    const board = document.getElementById('board');
    for (let guard = 0; guard < 400 && !kk.state.won; guard++) {
      const st = kk.state;
      const h = st.hint();
      if (h.kind !== 'move') return 'doomed';
      const tap = () => {
        const c = kk.renderer.cellCenter(h.cat.x, h.cat.y), r = board.getBoundingClientRect();
        board.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + c.px, clientY: r.top + c.py, bubbles: true }));
      };
      if (st.asleep.has(h.cat.id)) { tap(); await wait(20); }
      tap();
      await wait(40);
    }
    for (let i = 0; i < 40 && document.getElementById('modal').classList.contains('hidden'); i++) await wait(100);
    return kk.state.won ? 'won' : 'not won';
  }, n);
}

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, permissions: ['clipboard-read', 'clipboard-write'] });
  // the Play listing itself is not needed, only that the game opens it
  await ctx.route('https://play.google.com/**', (r) => r.fulfill({ contentType: 'text/html', body: 'play' }));
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(([key]) => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem(key, JSON.stringify({ level: 20, wins: 11, sound: false, music: false, hints: 0 }));
      sessionStorage.setItem('seeded', '1');
    }
    // no real share sheet here, so the copy fallback runs
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  }, [KEY]);
  await p.goto(URL);
  await p.waitForTimeout(1200);
  const report = [];
  const ok = (cond, what) => report.push(`${cond ? 'OK  ' : 'FAIL'} ${what}`);

  // ---- settings: rate + share
  await p.click('#settings-btn', { force: true });
  await p.waitForTimeout(300);
  let m = await modal(p);
  const labels = m ? m.actions.map((a) => a.label) : [];
  ok(labels.includes('⭐ Oyunu puanla') && labels.includes('📤 Arkadaşına gönder'), `settings has rate + share (${labels.join(' | ')})`);

  const popup = ctx.waitForEvent('page', { timeout: 3000 }).catch(() => null);
  await clickLabel(p, '⭐');
  const pop = await popup;
  if (pop) await pop.waitForLoadState().catch(() => {});
  const popUrl = pop ? pop.url() : '';
  ok(popUrl.startsWith('https://play.google.com/store/apps/details?id=com.patikac.game'), `rate opens the Play listing (${popUrl || 'no window'})`);
  if (pop) await pop.close();
  ok(!(await visible(p, 'modal')), 'settings closed after rate');

  await p.click('#settings-btn', { force: true });
  await p.waitForTimeout(300);
  await clickLabel(p, '📤');
  await p.waitForTimeout(500);
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  ok(clip.includes('Patikaç oynuyorum') && clip.includes('20. bölümdeyim') && clip.endsWith('https://play.google.com/store/apps/details?id=com.patikac.game'), `share copies the invite (${clip})`);
  const notice = await p.textContent('#ad-notice').catch(() => '');
  ok(/kopyalandı/.test(notice ?? ''), `copied notice shown (${notice})`);

  // ---- Android back on home: asks first
  await p.evaluate(() => window.__kk.back());
  await p.waitForTimeout(200);
  m = await modal(p);
  ok(m && m.title === 'Çıkmak mı istiyorsun?' && m.actions[0].label === 'Oynamaya devam' && m.actions[0].primary && m.actions[1].label === 'Çık',
    `back on home asks (${m && m.title}: ${m && m.actions.map((a) => a.label).join(' | ')})`);
  await p.evaluate(() => window.__kk.back());
  await p.waitForTimeout(200);
  ok(!(await visible(p, 'modal')) && (await visible(p, 'home')), 'back again closes the question, still on home');
  await p.evaluate(() => window.__kk.back());
  await p.waitForTimeout(200);
  await clickLabel(p, 'Oynamaya devam');
  await p.waitForTimeout(200);
  ok(!(await visible(p, 'modal')) && (await visible(p, 'home')), '"Oynamaya devam" closes the question');

  // ---- back inside a level goes home, no question
  await p.evaluate(() => { window.__kk.start(20); document.getElementById('modal').classList.add('hidden'); });
  await p.waitForTimeout(300);
  await p.evaluate(() => window.__kk.back());
  await p.waitForTimeout(300);
  ok((await visible(p, 'home')) && !(await visible(p, 'modal')), 'back in a level goes home without asking');

  // ---- review sheet: asked once at the 12th win, not again at the 13th
  const r1 = await solve(p, 20);
  await p.waitForTimeout(1800);
  const s1 = await saved(p);
  ok(r1 === 'won' && s1.wins === 12 && s1.reviewAsks === 1, `12th win asks for a review (${r1}, wins ${s1.wins}, asks ${s1.reviewAsks})`);
  const r2 = await solve(p, 21);
  await p.waitForTimeout(1800);
  const s2 = await saved(p);
  ok(r2 === 'won' && s2.wins === 13 && s2.reviewAsks === 1, `13th win does not ask again (${r2}, wins ${s2.wins}, asks ${s2.reviewAsks})`);

  // ---- English strings
  const en = await ctx.newPage();
  await en.goto(URL.replace('lang=tr', 'lang=en'));
  await en.waitForTimeout(1000);
  await en.evaluate(() => window.__kk.back());
  await en.waitForTimeout(200);
  m = await modal(en);
  ok(m && m.title === 'Leave the game?' && m.actions.map((a) => a.label).join('|') === 'Keep playing|Exit', `english exit question (${m && m.title})`);
  await en.evaluate(() => window.__kk.back());
  await en.click('#settings-btn', { force: true });
  await en.waitForTimeout(300);
  m = await modal(en);
  ok(m && m.actions.some((a) => a.label === '⭐ Rate the game') && m.actions.some((a) => a.label === '📤 Share with a friend'), 'english rate + share');

  ok(errs.length === 0, `page errors: ${JSON.stringify(errs)}`);
  console.log(report.join('\n'));
  await b.close();
  process.exit(report.some((l) => l.startsWith('FAIL')) ? 1 : 0);
})();
