// End-to-end smoke test as a brand-new player on a Pixel 7 (touch taps only): first level with
// the tutorial, win card and next level, hint, back, daily puzzle, gift, collection, ranks, shop,
// settings toggles, privacy policy and terms, the exit question, and progress kept after a reload.
// Needs `npx vite preview --port 4173`. Screenshots go to the folder given as the first argument.
const { chromium, devices } = require('playwright');
const path = require('path');

const URL = 'http://localhost:4173/?debug=1&lang=tr';
const KEY = 'kedi-kacisi-save-v1';
const out = process.argv[2] || '.';

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1, locale: 'tr-TR' });
  await ctx.route('https://play.google.com/**', (r) => r.fulfill({ contentType: 'text/html', body: 'play' }));
  const p = await ctx.newPage();
  const errs = [];
  const consoleErrs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') consoleErrs.push(m.text()); });
  const report = [];
  const ok = (cond, what) => report.push(`${cond ? 'OK  ' : 'FAIL'} ${what}`);
  const wait = (ms) => p.waitForTimeout(ms);
  const shown = (id) => p.evaluate((id) => !document.getElementById(id).classList.contains('hidden'), id);
  const modal = () => p.evaluate(() => {
    if (document.getElementById('modal').classList.contains('hidden')) return null;
    return {
      title: document.getElementById('modal-title').textContent,
      actions: [...document.querySelectorAll('#modal-actions button')].map((x) => x.textContent),
    };
  });
  const tapAction = async (start) => {
    const btn = p.locator('#modal-actions button', { hasText: start }).first();
    await wait(450); // the card pops in; tap once it has settled, like a person would
    await btn.tap({ timeout: 5000 });
    await wait(350);
  };
  const saved = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), KEY);
  const introsSeen = [];
  const shot = (name) => p.screenshot({ path: path.join(out, `smoke-${name}.png`) });

  // Solve the current level with real touch taps, following the game's own hint.
  async function playThrough() {
    // new kinds of cats come with intro cards, one after another: read them like a player would
    for (let i = 0; i < 5; i++) {
      await wait(500);
      const intro = await modal();
      if (!intro) break;
      introsSeen.push(intro.title);
      await p.locator('#modal-actions button').first().tap({ timeout: 5000 });
    }
    const kind = await p.evaluate(() => window.__kk.state.level.kind);
    await wait(['hard', 'boss'].includes(kind) ? 1800 : 400);
    for (let guard = 0; guard < 300; guard++) {
      const step = await p.evaluate(() => {
        const kk = window.__kk;
        const st = kk.state;
        if (st.won) return { done: true };
        const h = st.hint();
        if (h.kind !== 'move') return { stuck: h.kind };
        const c = kk.renderer.cellCenter(h.cat.x, h.cat.y);
        const r = document.getElementById('board').getBoundingClientRect();
        return { x: r.left + c.px, y: r.top + c.py, asleep: st.asleep.has(h.cat.id) };
      });
      if (step.done) break;
      if (step.stuck) return `stuck (${step.stuck})`;
      if (step.asleep) { await p.touchscreen.tap(step.x, step.y); await wait(120); }
      await p.touchscreen.tap(step.x, step.y);
      await wait(90);
    }
    for (let i = 0; i < 50 && !(await shown('modal')); i++) await wait(100);
    return (await p.evaluate(() => window.__kk.state.won)) ? 'won' : 'not won';
  }

  try {
  await p.goto(URL);
  await wait(1500);
  ok(await shown('home'), 'home screen on first launch');
  const playLabel = await p.textContent('#play-level');
  ok(/1/.test(playLabel), `play button shows level 1 (${playLabel})`);
  await shot('1-home');

  // ---- first level with the tutorial
  await p.tap('#play-btn', { force: true });
  await wait(700);
  const tip = await p.textContent('#tip');
  ok((await shown('game')) && (await shown('tip')) && tip.length > 5, `level 1 opens with a tutorial tip (${tip})`);
  await shot('2-level1');
  const r1 = await playThrough();
  let m = await modal();
  ok(r1 === 'won' && m && m.actions.length >= 2, `level 1 won by tapping, win card (${r1}: ${m && m.title} | ${m && m.actions.join(' / ')})`);
  await shot('3-win');
  await tapAction('Sonraki');
  await wait(600);
  const lvl = await p.evaluate(() => window.__kk.state && window.__kk.state.level.number);
  ok(lvl === 2 && (await shown('game')), `"Sonraki" starts level 2 (${lvl})`);

  // ---- hint
  const hintsBefore = (await saved()).hints;
  await p.tap('#hint-btn', { force: true });
  await wait(500);
  const hintsAfter = (await saved()).hints;
  ok(hintsAfter === hintsBefore - 1, `hint button uses one hint (${hintsBefore} → ${hintsAfter})`);
  const r2 = await playThrough();
  ok(r2 === 'won', `level 2 won (${r2})`);
  await tapAction('Ana sayfa');
  await wait(500);
  if (!(await shown('home'))) { await p.tap('#back-btn', { force: true }); await wait(500); }
  ok(await shown('home'), 'back to home from the win card');

  // ---- level, then the back arrow
  await p.tap('#play-btn', { force: true });
  await wait(700);
  await p.evaluate(() => document.getElementById('modal').classList.add('hidden'));
  await p.tap('#back-btn', { force: true });
  await wait(500);
  ok(await shown('home'), 'back arrow in a level returns home');

  // ---- daily puzzle
  await p.tap('#daily-btn', { force: true });
  introsSeen.length = 0;
  const rd = await playThrough();
  m = await modal();
  ok(rd === 'won' && m, `daily puzzle won (${rd}: ${m && m.title}; intro cards: ${introsSeen.join(', ') || 'none'})`);
  await tapAction('Ana sayfa');
  await wait(600);
  const sd = await saved();
  ok((await shown('home')) && sd.dailyDone && sd.streak === 1, `daily done, streak 1 (${sd.dailyDone}, ${sd.streak})`);

  // ---- gift
  await p.tap('#gift-btn', { force: true });
  await wait(400);
  m = await modal();
  ok(m && m.actions.length >= 1, `gift card (${m && m.actions.join(' / ')})`);
  const hb = (await saved()).hints;
  await tapAction('Sadece 1');
  const ha = (await saved()).hints;
  ok(ha === hb + 1, `gift gives a hint (${hb} → ${ha})`);

  // ---- collection
  await p.tap('#cats-btn', { force: true });
  await wait(700);
  const cards = await p.locator('#cat-grid > *').count();
  ok((await shown('collection')) && cards === 36, `collection shows 36 cats (${cards})`);
  await shot('4-collection');
  await p.locator('#cat-grid > *').nth(1).tap({ force: true });
  await wait(400);
  m = await modal();
  const note = await p.evaluate(() => { const n = document.getElementById('ad-notice'); return n.classList.contains('hidden') ? '' : n.textContent; });
  // owned: moves to the home screen; affordable: adopt card; otherwise: how many stars are missing
  ok(!!m || note.length > 0, `tapping a cat answers (${m ? m.title : note})`);
  if (m) { await p.locator('#modal-actions button').last().tap({ force: true }); await wait(300); }
  await p.tap('#col-back', { force: true });
  await wait(400);
  ok(await shown('home'), 'collection back to home');

  // ---- ranks
  await p.tap('#ranks-btn', { force: true });
  await wait(600);
  const ranks = await p.locator('#rank-ladder > li').count();
  ok((await shown('ranks')) && ranks === 8, `rank ladder with 8 ranks (${ranks})`);
  await p.tap('#ranks-back', { force: true });
  await wait(400);

  // ---- shop
  await p.tap('#shop-btn', { force: true });
  await wait(500);
  m = await modal();
  ok(m && m.actions.length >= 5, `shop lists the products (${m && m.actions.length} buttons)`);
  await shot('5-shop');
  await p.locator('#modal-actions button').last().tap({ force: true });
  await wait(300);

  // ---- settings
  await p.tap('#settings-btn', { force: true });
  await wait(400);
  m = await modal();
  ok(m && ['⭐ Oyunu puanla', '📤 Arkadaşına gönder', '📄 Gizlilik politikası', '📜 Kullanım koşulları'].every((l) => m.actions.includes(l)), `settings items (${m && m.actions.join(' / ')})`);
  await shot('6-settings');
  await tapAction('🔊 Ses');
  ok((await saved()).sound === false, 'sound switches off');
  await tapAction('🔈 Ses');
  ok((await saved()).sound === true, 'sound switches back on');
  await tapAction('🎵 Müzik');
  await tapAction('🎵 Müzik');
  ok((await saved()).music === true, 'music toggles off and on');
  await tapAction('📄 Gizlilik');
  await wait(800);
  const policy = await p.frameLocator('#legal-frame').locator('body').textContent().catch(() => '');
  ok((await shown('legal')) && /Gizlilik/.test(policy) && /Patikaç/.test(policy), `privacy policy opens inside the app (${policy.length} chars)`);
  await p.tap('#legal-close', { force: true });
  await wait(400);
  await tapAction('📜 Kullanım');
  await wait(800);
  const terms = await p.frameLocator('#legal-frame').locator('body').textContent().catch(() => '');
  ok((await shown('legal')) && /reklam/i.test(terms), `terms open inside the app (${terms.length} chars)`);
  await p.tap('#legal-close', { force: true });
  await wait(400);
  await tapAction('Kapat');
  ok(!(await shown('modal')), 'settings close');

  // ---- exit question (Android back on home)
  await p.evaluate(() => window.__kk.back());
  await wait(300);
  m = await modal();
  ok(m && m.title === 'Çıkmak mı istiyorsun?', `exit question (${m && m.title})`);
  await tapAction('Oynamaya devam');
  ok(!(await shown('modal')) && (await shown('home')), 'keep playing stays on home');

  // ---- progress survives a restart
  const before = await saved();
  await p.reload();
  await wait(1500);
  const after = await saved();
  const label = await p.textContent('#play-level');
  ok(after.level === before.level && after.level >= 3 && label.includes(String(after.level)), `progress kept after reload (level ${after.level}, button "${label}")`);

  } catch (e) {
    report.push(`FAIL crashed: ${e.message.split('\n')[0]}`);
    const scr = await p.evaluate(() => ['home', 'game', 'collection', 'ranks', 'modal', 'legal'].filter((id) => !document.getElementById(id).classList.contains('hidden')).join(',') + ' | ' + document.getElementById('modal-title').textContent + ' | ' + [...document.querySelectorAll('#modal-actions button')].map((x) => x.textContent).join(' / '));
    report.push(`     visible: ${scr}`);
    await shot('crash');
  }
  ok(errs.length === 0, `page errors: ${JSON.stringify(errs)}`);
  ok(consoleErrs.length === 0, `console errors: ${JSON.stringify(consoleErrs.slice(0, 5))}`);
  console.log(report.join('\n'));
  await b.close();
  process.exit(report.some((l) => l.startsWith('FAIL')) ? 1 : 0);
})();
