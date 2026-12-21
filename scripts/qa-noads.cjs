// Remove Ads check: with `noAds` no ad overlay ever shows, every ad offer is a "🎁" gift that pays
// straight away, free hints and rescues stop at their limits, and without Remove Ads the offers
// still say "📺". Needs `npx vite preview --port 4173`.
const { chromium } = require('playwright');

const KEY = 'kedi-kacisi-save-v1';
const URL = 'http://localhost:4173/?debug=1&lang=tr';

async function page(b, save) {
  const p = await b.newPage({ viewport: { width: 390, height: 780 } });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(([key, save]) => {
    if (!sessionStorage.getItem('seeded')) { localStorage.setItem(key, JSON.stringify(save)); sessionStorage.setItem('seeded', '1'); }
    // any moment the ad overlay or the "ad starting" cover is visible counts as an ad shown
    window.__adsSeen = 0;
    new MutationObserver(() => {
      for (const id of ['ad', 'ad-wait']) {
        const el = document.getElementById(id);
        if (el && !el.classList.contains('hidden')) window.__adsSeen++;
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }, [KEY, save]);
  await p.goto(URL);
  await p.waitForTimeout(1200);
  return { p, errs };
}

const modal = (p) => p.evaluate(() => {
  const m = document.getElementById('modal');
  if (m.classList.contains('hidden')) return null;
  return {
    title: document.getElementById('modal-title').textContent,
    text: document.getElementById('modal-text').textContent,
    actions: [...document.querySelectorAll('#modal-actions button')].map((b) => ({ label: b.textContent, primary: b.classList.contains('btn-primary') })),
  };
});
const clickAction = (p, i) => p.evaluate((i) => document.querySelectorAll('#modal-actions button')[i].click(), i);
const saved = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);

(async () => {
  const b = await chromium.launch();
  const report = [];
  const ok = (cond, what) => report.push(`${cond ? 'OK  ' : 'FAIL'} ${what}`);

  // ---- Remove Ads owner
  const { p, errs } = await page(b, { level: 12, tutorialDone: true, sound: false, music: false, noAds: true, hints: 0, wins: 20, seenKinds: ['spin', 'sleepy', 'scared'] });

  await p.click('#gift-btn', { force: true });
  await p.waitForTimeout(300);
  let m = await modal(p);
  ok(m && m.actions.length === 1 && m.actions[0].label.startsWith('🎁'), `daily gift: one 🎁 button (${m && m.actions.map((a) => a.label).join(' | ')})`);
  await clickAction(p, 0);
  await p.waitForTimeout(400);
  ok((await saved(p)).hints === 3, `daily gift paid 3 hints straight away (hints ${(await saved(p)).hints})`);

  await p.click('#cats-btn', { force: true });
  await p.waitForTimeout(500);
  const starLabel = await p.textContent('#ad-stars-label');
  const before = (await saved(p)).bonusStars ?? 0;
  await p.click('#ad-stars', { force: true });
  await p.waitForTimeout(400);
  ok(starLabel.startsWith('🎁'), `collection stars button: "${starLabel}"`);
  ok((await saved(p)).bonusStars === before + 5, 'collection stars paid +5 without an ad');
  await p.click('#col-back', { force: true });
  await p.waitForTimeout(300);

  // spend the gift's hints so the hint button offers its free hints
  await p.evaluate((k) => { const d = JSON.parse(localStorage.getItem(k)); d.hints = 0; localStorage.setItem(k, JSON.stringify(d)); }, KEY);
  await p.reload();
  await p.waitForTimeout(1200);
  await p.click('#play-btn', { force: true });
  await p.waitForTimeout(2200);
  await p.click('#hint-btn', { force: true });
  await p.waitForTimeout(300);
  m = await modal(p);
  ok(m && m.actions[0].label === '🎁 +2 ipucu' && /3 kez/.test(m.text), `hint button: "${m && m.actions[0].label}" / "${m && m.text}"`);
  await clickAction(p, 0);
  await p.waitForTimeout(500);
  ok((await saved(p)).hints === 1, `free hints: +2, one shown at once (hints ${(await saved(p)).hints})`);

  // lose on purpose by bumping blocked cats; take every free rescue until none is left
  const rescues = [];
  let final = null;
  for (let i = 0; i < 80 && !final; i++) {
    m = await modal(p);
    if (m) {
      const gift = m.actions.findIndex((a) => a.label.startsWith('🎁'));
      if (gift >= 0) { rescues.push(m.actions[gift].label); await clickAction(p, gift); await p.waitForTimeout(500); continue; }
      final = m;
      break;
    }
    const target = await p.evaluate(() => {
      const kk = window.__kk;
      if (!kk.state || kk.state.won) return null;
      const free = new Set(kk.state.free().map((c) => c.id));
      const c = kk.state.cats.find ? kk.state.cats.find((c) => !free.has(c.id) && !kk.state.asleep.has(c.id)) : [...kk.state.cats.values()].find((c) => !free.has(c.id) && !kk.state.asleep.has(c.id));
      if (!c) return null;
      const { px, py } = kk.renderer.cellCenter(c.x, c.y);
      const r = document.getElementById('board').getBoundingClientRect();
      return { x: r.left + px, y: r.top + py };
    });
    if (!target) break;
    await p.mouse.click(target.x, target.y);
    await p.waitForTimeout(1100);
  }
  ok(rescues.length === 3, `3 free rescues per level (${rescues.join(' | ')})`);
  ok(final && !final.actions.some((a) => /🎁|📺/.test(a.label)), `after that, no ad or gift button (${final && final.actions.map((a) => a.label).join(' | ')})`);
  ok(final && final.actions.some((a) => a.primary), 'the card still has a main button');
  ok(await p.evaluate(() => window.__adsSeen) === 0, 'no ad overlay ever showed');
  ok(errs.length === 0, `no page errors ${JSON.stringify(errs)}`);

  // ---- regular player: offers still say "📺"
  const r = await page(b, { level: 12, tutorialDone: true, sound: false, music: false, noAds: false, hints: 0, wins: 20, seenKinds: ['spin', 'sleepy', 'scared'] });
  await r.p.click('#gift-btn', { force: true });
  await r.p.waitForTimeout(300);
  m = await modal(r.p);
  ok(m && m.actions.length === 2 && m.actions[0].label.startsWith('📺'), `without Remove Ads the gift still offers the ad (${m && m.actions.map((a) => a.label).join(' | ')})`);

  console.log(report.join('\n'));
  console.log(report.some((l) => l.startsWith('FAIL')) ? 'RESULT: FAIL' : 'RESULT: PASS');
  await b.close();
})();
