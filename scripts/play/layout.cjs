/**
 * 版型檢查：在真的瀏覽器裡看目前這個畫面有沒有跑版。
 * 別的試玩腳本可以 require 進來，走到哪一頁就查哪一頁；單獨執行則打開常用畫面，換幾種手機尺寸各看一遍。
 *   GAME=http://localhost:4180/ node scripts/play/layout.cjs [寬x高[:large] …]，一種尺寸約半分鐘
 */

/** 在頁面裡執行，回傳看到的問題 */
const look = () => {
  const out = [], W = innerWidth, seen = (e) => { if (e.closest('details:not([open])') && !e.closest('summary')) return false; const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 && r.width > 1 && r.height > 1; };
  const name = (e) => `${e.tagName.toLowerCase()}${[...e.classList].slice(0, 2).map((c) => '.' + c).join('')}「${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 14)}」`;
  const root = document.querySelector('.phone') ?? document.body, all = [...root.querySelectorAll('*')].filter((e) => !(e instanceof SVGElement) && seen(e));
  // 被捲動區遮住的部分不算
  const shown = (e) => { let r = e.getBoundingClientRect(), b = { l: r.left, t: r.top, r: r.right, b: r.bottom }; for (let p = e.parentElement; p; p = p.parentElement) { if (getComputedStyle(p).overflow !== 'visible') { const q = p.getBoundingClientRect(); b = { l: Math.max(b.l, q.left), t: Math.max(b.t, q.top), r: Math.min(b.r, q.right), b: Math.min(b.b, q.bottom) }; } } return b; };
  for (const e of all) {
    const s = getComputedStyle(e), r = e.getBoundingClientRect(), own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    // 一、字超出自己的格子。行尾的全形空格會掛在外面，只看真的有字的地方
    if (own && s.display !== 'inline' && s.textOverflow !== 'ellipsis' && !['auto', 'scroll'].includes(s.overflowX)) {
      const over = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).flatMap((n) => [...n.textContent.matchAll(/\S+/g)].flatMap((m) => { const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); return [...g.getClientRects()]; })).some((q) => q.right > r.right + 2 || q.left < r.left - 2);
      if (over && s.transform === 'none') out.push(`字超出格子 ${name(e)}`);
    }
    // 二、跑到手機外面
    if (own && !e.closest('canvas,.sheetmap,.chartbox') && (r.left < -2 || r.right > W + 2)) { const b = shown(e); if (b.r - b.l > 4 && (b.l < -2 || b.r > W + 2)) out.push(`超出手機 ${name(e)}`); }
    // 三、橫的格線要畫在內文自己身上，行高要和格子一樣高
    const at = s.backgroundImage.indexOf('repeating-linear-gradient('), g = at >= 0 && !/^repeating-linear-gradient\([\d.]+deg/.test(s.backgroundImage.slice(at)) && s.backgroundImage.slice(at);
    if (g) {
      const step = Math.max(...[...g.matchAll(/([\d.]+)px/g)].map((m) => +m[1]));
      if (!own) out.push(`格線畫在外框上，會切到字 ${name(e)}`);
      else if (Math.abs(step - parseFloat(s.lineHeight)) > 0.1) out.push(`格線和行高不一樣 ${name(e)} ${step}／${s.lineHeight}`);
    }
    // 四、整張紙自己在捲，框線又畫在裡面，字會蓋到框
    if (e.classList.contains('sheet') && e.scrollHeight > e.clientHeight + 2 && ['auto', 'scroll'].includes(s.overflowY)) {
      if (/inset 0px 0px 0px [1-9]/.test(s.boxShadow) || /px 0px 0px [1-9][\d.]*px inset/.test(s.boxShadow)) out.push(`捲動的字會蓋到框 ${name(e)}`);
      const go = [...e.querySelectorAll('.go')].at(-1); if (go && go.getBoundingClientRect().top > e.getBoundingClientRect().bottom - 20) out.push(`主要按鈕要捲到底才看得到 ${name(go)}`);
    }
    // 五、按鈕：太小，或被別的東西蓋住
    if (e.matches('button:not(:disabled):not(.term)')) {
      const b = shown(e), w = b.r - b.l, h = b.b - b.t; if (w < 6 || h < 6 || b.b < 0 || b.t > innerHeight) continue;
      if (Math.min(r.width, r.height) < 32) out.push(`按鈕太小 ${name(e)} ${Math.round(r.width)}×${Math.round(r.height)}`);
      if (h < r.height - 3) continue; // 只露出一半的，捲一下就看得到
      const top = document.elementFromPoint((b.l + b.r) / 2, (b.t + b.b) / 2);
      if (top && !e.contains(top) && !top.contains(e) && !top.closest('.toast')) { const sheet = top.closest('.sheet,.cover,.veil,.novel,.talk,.panel'); if (!sheet || sheet.contains(e)) out.push(`按鈕被蓋住 ${name(e)} ← ${name(top)}`); }
    }
  }
  // 展開說明必須有能按到的收起鈕。上層確認視窗出現時，它才是目前的返回目標。
  if (!root.querySelector('[aria-modal="true"]')) {
    for (const id of new Set([...root.querySelectorAll('.term[aria-expanded="true"]')].map(t => t.getAttribute('aria-controls')))) {
      const b = id && document.getElementById(id)?.querySelector('[data-back="detail"]');
      if (!b || !seen(b)) { out.push('詞義缺少收起鈕'); continue; }
      const r = shown(b);
      if (r.r - r.l < 43.9 || r.b - r.t < 43.9 || !b.contains(document.elementFromPoint((r.l + r.r) / 2, (r.t + r.b) / 2))) out.push('詞義收起鈕太小或被遮住');
    }
  }
  // 六、首頁的按鈕不可以蓋到封面的三個人：腳底在原圖 73% 高的地方，裁切方式照 opening.css（50% 72%）
  const art = root.querySelector('.title .jacket img'), front = root.querySelector('.title .binding.front');
  if (art && front && art.naturalWidth) {
    const w = art.clientWidth, h = art.clientHeight, k = Math.max(w / art.naturalWidth, h / art.naturalHeight), feet = art.naturalHeight * k * 0.73 - (art.naturalHeight * k - h) * 0.72, top = front.getBoundingClientRect().top;
    if (h > w && top < feet - 4) out.push(`首頁按鈕蓋到封面人物 ${Math.round(top)}＜${Math.round(feet)}`);
  }
  return [...new Set(out)];
};

/** 走到哪裡查到哪裡；同一個問題只說一次 */
const told = new Set();
const inspect = async (page, where = '') => {
  const list = await page.evaluate(look).catch(() => []), fresh = list.filter((x) => !told.has(x.replace(/「.*?」|[\d.]+/g, '')));
  for (const x of fresh) { told.add(x.replace(/「.*?」|[\d.]+/g, '')); console.log(`跑版 ${where}：${x}`); }
  return fresh.length;
};
/** 同一個畫面換成橫放和最小的手機，各查一次。走到一次不容易的畫面（營火、結算）用這個，不必整趟重走 */
const TIGHT = [[844, 390], [320, 568]];
const squeeze = async (page, where, each = async () => {}) => {
  const was = page.viewportSize(); let bad = 0;
  for (const [width, height] of TIGHT) { await page.setViewportSize({ width, height }); await page.waitForTimeout(350); bad += await inspect(page, `${width}×${height} ${where}`); await each(width, height); }
  await page.setViewportSize(was); return bad;
};
module.exports = { inspect, look, squeeze };

if (require.main === module) {
  const { chromium } = require('playwright'), fs = require('fs'), root = __dirname + '/../../', game = process.env.GAME ?? 'http://localhost:4180/';
  const sizes = (process.argv.length > 2 ? process.argv.slice(2) : ['320x568', '360x740', '412x800', '430x932', '740x360']).flatMap((x) => { const [box, text] = x.split(':'), at = box.split('x').map(Number); return (text !== undefined || process.argv.length > 2 ? [text ?? ''] : ['', 'large']).map((t) => [...at, t]); });
  (async () => {
    const browser = await chromium.launch({executablePath: process.env.CHROMIUM}); let bad = 0, n = 0;
    for (const [width, height, text] of sizes) {
      told.clear();
      const c = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true }), p = await c.newPage(), at = `${width}×${height}${text ? ' 大字' : ''}`;
      p.on('pageerror', (e) => { bad++; console.log('ERR', at, e.message.slice(0, 200)); });
      const d = JSON.parse(fs.readFileSync(root + 'dev-saves/midgame.json', 'utf-8')); d.settings.encounters = false; if (text) d.settings.text = text; d.sync.updatedAt = d.dragon.lastTickAt = new Date().toISOString();
      const see = async (t) => { await p.waitForTimeout(450); n++; bad += await inspect(p, `${at} ${t}`); if (process.env.SHOT) await p.screenshot({ path: `${width}${text}-${String(n).padStart(3, '0')}-${t}.png` }); };
      await p.goto(game); await p.evaluate((d) => localStorage.setItem('dragon-book-1', JSON.stringify(d)), d); await p.reload();
      await p.locator('.book .go').first().waitFor(); await see('封面');
      // 剛換上來、剛捲到的按鈕 0.4 秒內按到不算（防連點），每次都等一下再按
      const press = async (t) => { const b = p.getByRole('button', { name: t }).first(); await b.scrollIntoViewIfNeeded(); await p.waitForTimeout(500); await b.click(); };
      await press('新遊戲'); await see('首頁-新遊戲'); await press('返回'); await press('讀取存檔'); await see('首頁-讀取'); await press('返回');
      await press('選單'); await see('首頁-選單'); await press('製作群與致謝'); await see('首頁-致謝'); await press('讀整本小說'); await see('首頁-先問'); await press('翻開小說');
      await p.locator('.ebook').waitFor(); await see('小說-目錄'); await p.locator('.ebook summary').first().click(); await see('小說-一章'); await p.locator('.ebook li button').first().click(); await p.locator('.ebook .says').first().waitFor(); await see('小說-內文');
      for (const f of [0.3, 0.7, 1]) { await p.evaluate((f) => { const e = document.querySelector('.ebook .scroll'); e.scrollTop = e.scrollHeight * f; }, f); await see('小說-捲動'); }
      // 小說收起來以後，才按得到下面的「返回」
      await press('目錄'); await press('闔上'); await p.locator('.ebook').waitFor({ state: 'detached' });
      await press('返回'); await press('返回');
      await p.locator('.book .go').first().click(); await p.locator('canvas').first().waitFor(); await p.waitForTimeout(1500);
      for (let i = 0; i < 6; i++) { const b = p.getByRole('button', { name: /^(接著走|知道了|繼續|出發)$/ }).first(); if (!await b.isVisible().catch(() => false)) break; await see('開場'); await b.click(); await p.waitForTimeout(400); }
      await see('地圖');
      await p.locator('.dock button').first().waitFor(); // 等不到就算失敗，不可以當成沒有按鈕而少查一大半
      const dock = await p.locator('.dock button').count();
      for (let i = 0; i < dock; i++) {
        const b = p.locator('.dock button').nth(i); if (!await b.isVisible().catch(() => false)) continue;
        const t = (await b.textContent()).trim().slice(0, 4); await b.click({ timeout: 3000 }).catch(() => {}); await see(t);
        const tabs = p.locator('.panel [role=tab], .panel .tabs button'), k = await tabs.count();
        for (let j = 0; j < k; j++) { const x = tabs.nth(j); if (await x.isVisible().catch(() => false)) { const label = (await x.textContent()).trim().slice(0, 5); await x.click({ timeout: 2000 }).catch(() => {}); await see(`${t}-${label}`); } }
        // 一頁裡的長內容，捲到中間和底下再各看一次
        for (const f of [0.5, 1]) { const moved = await p.evaluate((f) => { const e = [...document.querySelectorAll('.panel .scroll, .panel .sheet')].find((e) => e.scrollHeight > e.clientHeight + 20); if (e) e.scrollTop = e.scrollHeight * f; return !!e; }, f); if (moved) await see(`${t} 捲動`); }
        await b.click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(200); if (await p.locator('.panel').count()) await p.getByRole('button', { name: /^(闔上|收好|回去走走)/ }).first().click({ timeout: 1500 }).catch(() => {});
      }
      await c.close();
    }
    await browser.close(); console.log(`看了 ${n} 個畫面，跑版 ${bad} 處`); process.exit(bad ? 1 : 0);
  })().catch((e) => { console.log('ERR', e.message.slice(0, 400)); process.exit(1); });
}
