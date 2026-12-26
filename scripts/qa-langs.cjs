// Every language: opens the main screens, fails on page errors, untranslated Turkish left on screen,
// and text that spills out of its box. Saves screenshots to store/qa-langs/ (not in git).
// Needs `npx vite preview --port 4173`.
const { chromium } = require('playwright');
const fs = require('fs');

const KEY = 'kedi-kacisi-save-v1';
const LANGS = ['tr', 'en', 'es', 'pt', 'de', 'fr', 'ru', 'id'];
const OUT = 'store/qa-langs';
const SAVE = { level: 17, tutorialDone: true, sound: false, music: false, hints: 3, wins: 16, stars: 400, earnedStars: 400, streak: 3, seenKinds: ['spin', 'sleepy'] };
// Turkish-only letters: they must not appear on a non-Turkish screen (Patikaç is the name)
const TURKISH = /[ğışİĞŞ]/;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  let bad = 0;
  for (const lang of LANGS) {
    const p = await b.newPage({ viewport: { width: 360, height: 740 } });
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(([key, save]) => {
      if (!sessionStorage.getItem('seeded')) { localStorage.setItem(key, JSON.stringify(save)); sessionStorage.setItem('seeded', '1'); }
    }, [KEY, SAVE]);
    await p.goto(`http://localhost:4173/?debug=1&lang=${lang}`);
    await p.waitForTimeout(1200);
    const problems = [];
    const check = async (screen) => {
      await p.screenshot({ path: `${OUT}/${lang}-${screen}.png` });
      const r = await p.evaluate((tr) => {
        const vis = (el) => { const s = getComputedStyle(el); const rc = el.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && rc.width > 0 && rc.height > 0 && !el.closest('.hidden'); };
        const over = [];
        for (const el of document.querySelectorAll('button, .chip, h1, h2, small, span, p, li, label')) {
          if (!vis(el) || !el.textContent.trim()) continue;
          if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') over.push(el.textContent.trim().slice(0, 40));
          const rc = el.getBoundingClientRect();
          if (rc.right > innerWidth + 1 || rc.left < -1) over.push('off-screen: ' + el.textContent.trim().slice(0, 40));
        }
        const text = [...document.querySelectorAll('body *')].filter((el) => vis(el) && el.children.length === 0).map((el) => el.textContent).join(' ').replace(/Patikaç/g, '');
        const turkish = new RegExp(tr).test(text) ? text.match(new RegExp('\\S*' + tr + '\\S*'))?.[0] : null;
        return { over: [...new Set(over)], turkish };
      }, TURKISH.source);
      for (const o of r.over) problems.push(`${screen}: overflow "${o}"`);
      if (lang !== 'tr' && r.turkish) problems.push(`${screen}: Turkish text "${r.turkish}"`);
    };
    await check('home');
    await p.evaluate(() => document.getElementById('play-btn').click()); await p.waitForTimeout(900);
    await check('intro');
    await p.evaluate(() => document.querySelector('#modal-actions button')?.click()); await p.waitForTimeout(1700);
    await p.evaluate(() => document.querySelector('#modal-actions button')?.click()); await p.waitForTimeout(600);
    await check('game');
    await p.evaluate(() => document.getElementById('back-btn').click()); await p.waitForTimeout(500);
    await p.evaluate(() => document.getElementById('shop-btn').click()); await p.waitForTimeout(600);
    await check('shop');
    await p.evaluate(() => document.querySelector('#modal-actions button:last-child, .modal-close')?.click());
    await p.goto(`http://localhost:4173/?debug=1&lang=${lang}`); await p.waitForTimeout(900);
    await p.evaluate(() => document.getElementById('settings-btn').click()); await p.waitForTimeout(500);
    await check('settings');
    await p.goto(`http://localhost:4173/?debug=1&lang=${lang}`); await p.waitForTimeout(900);
    await p.evaluate(() => document.getElementById('cats-btn').click()); await p.waitForTimeout(700);
    await check('cats');
    await p.goto(`http://localhost:4173/?debug=1&lang=${lang}`); await p.waitForTimeout(900);
    await p.evaluate(() => document.getElementById('ranks-btn').click()); await p.waitForTimeout(700);
    await check('ranks');
    for (const e of errs) problems.push('page error: ' + e);
    console.log(`${lang}: ${problems.length ? problems.length + ' problem(s)' : 'OK'}`);
    for (const x of problems) console.log('   ' + x);
    bad += problems.length;
    await p.close();
  }
  await b.close();
  console.log(bad ? `FAIL: ${bad} problem(s)` : 'ALL LANGUAGES OK');
  process.exit(bad ? 1 : 0);
})();
