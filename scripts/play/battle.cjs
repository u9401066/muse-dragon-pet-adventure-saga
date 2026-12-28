// 五種戰鬥的進出：開打、先不打、切手動、繼續打、從頭再打、離開、輸到營火、贏。另有一種是五年級，一定要遇到動手題
// node battle.cjs [種類…]，種類是 map story road curse heart hand；不寫就全部都走
const {chromium} = require('playwright'), fs = require('fs'), path = require('path'), hands = require('./hands.cjs'), {inspect} = require('./layout.cjs');
const R = path.resolve(__dirname, '../..') + '/', KEY = 'dragon-book-1', OPEN = /^(開始喚名|開始試煉|開始解開詛咒)$/;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const told = {beat: 9, at: null, ending: 'e1', turns: []};
const at = (x, y) => ({zone: 'millstone', at: [x * 48 + 24, y * 48 + 24]});
/** 每一場都帶著餘燼與用品開始，才看得出離開時有沒有還回來 */
function seed(edit) {
  const d = JSON.parse(fs.readFileSync(R + 'dev-saves/newbie.json'));
  d.settings.encounters = false; d.settings.time = 'off'; d.settings.reducedMotion = true;
  Object.assign(d.progress.story, {'ch-g0-last-line': told, 'ch-g3-millstone-wall': told});
  d.progress.flags.push('tip-walk'); d.progress.ember = true;
  d.inventory.push({item: 'proof-slip', count: 2});
  d.sync.updatedAt = d.dragon.lastTick = new Date().toISOString();
  edit(d); return d;
}

/** 每一種：edit 擺好存檔；enter 走到開場；back 是離開後該在的地方；foe 是落敗記在誰名下；won 是贏了以後該成立的事 */
const KINDS = {
  map: {
    name: '地圖失名者', foe: 'parchment-wyvern', edit: d => { d.player.mapPos = {zone: 'millstone', at: [3 * 48 + 24, 19 * 48 + 20]}; },
    enter: async k => { await k.p.locator('.act:not(.up)').first().click(); await k.b('替牠喚名').or(k.b('還是想試試看')).first().click(); },
    back: async k => /靠近/.test(await k.act()), done: s => s.progress.restored.length === 1, after: async k => !/靠近/.test(await k.act()),
  },
  story: {
    name: '劇情戰', foe: 'parchment-wyvern', quest: 'q3-lost-ring', stop: 'b08',
    edit: d => { d.progress.story['q3-lost-ring'] = {beat: 1, at: 'b08', ending: null, turns: []}; d.player.mapPos = {zone: 'millstone', at: [1 * 48 + 10, 10 * 48 + 20]}; },
    enter: async k => { for (let i = 0; i < 60 && !await k.open().count(); i++) { await k.p.locator('.act:not(.up), .novel .go, .bubble').first().click({timeout: 1500}).catch(() => {}); await k.wait(250); } },
    back: async k => /查看/.test(await k.act()), retry: async k => !!await k.p.locator('.bubble, .novel').count(),
    done: s => s.progress.story['q3-lost-ring'].at !== 'b08', after: async k => /原來的位子|放開磨盤/.test(await k.text('.bubble, .novel')),
  },
  road: {
    name: '路上影子', road: true, edit: d => { d.settings.encounters = true; d.player.mapPos = {zone: 'everlight', at: [15 * 48, 20 * 48]}; },
    enter: async k => {
      if (!await k.p.locator('.hud .whisper small').count()) await k.b('離開').click();
      await k.wait(2500); const walk = k.b('沿路走');
      // 影子要走一段路才遇得到；這段時間讓機率一定成真
      await k.p.evaluate(() => { window.realRandom ??= Math.random; Math.random = () => 0.0001; });
      for (let i = 0; i < 180 && !await k.b('的影子').count(); i++) { if (await walk.count()) await walk.click({timeout: 800}).catch(() => {}); await k.wait(400); }
      await k.p.evaluate(() => { Math.random = window.realRandom; });
      await k.b('的影子').click();
    },
    back: async k => !!await k.p.locator('.hud .whisper small').count(), done: s => s.progress.restored.length === 0, after: async k => !!await k.p.locator('.hud .whisper small').count(),
  },
  curse: {
    name: '解咒', foe: 'curse:clinging-ring', edit: d => { d.inventory.push({item: 'clinging-ring', count: 1}); d.equipment.ring = 'clinging-ring'; d.player.mapPos = at(7, 14); },
    enter: async k => {
      if (!await k.p.locator('.panel').count()) { await k.b('行囊').click(); await k.wait(500); }
      if (!await k.b('解開詛咒').count()) await k.p.locator('button', {hasText: '不肯放手的戒指'}).or(k.p.locator('button[aria-label*="不肯放手"]')).first().click();
      await k.b('解開詛咒').click();
    },
    back: async k => !!await k.p.locator('.panel').count(), done: s => s.progress.lifted.includes('clinging-ring'), after: async k => !!await k.p.locator('.panel').count(),
  },
  heart: {
    name: '心石試煉', foe: 'heart:fire',
    edit: d => {
      d.dragon.breaths = ['fire', 'wood', 'ice', 'wind', 'earth']; d.dragon.essence = {fire: 99, wood: 99, ice: 99, wind: 99, earth: 99};
      for (const s of Object.values(d.progress.subjects)) Object.assign(s, {mastery: 5, correct: 60, answered: 70}); d.player.mapPos = at(7, 14);
    },
    enter: async k => {
      if (!await k.p.locator('.hearts').count()) {
        await k.p.getByRole('button', {name: /旅伴|希爾薇|小龍/}).first().click(); await k.wait(400);
        await k.p.getByText('龍巢', {exact: true}).first().click(); await k.b('到塔底找心石').click();
      }
      if (await k.p.locator('.doors').count()) await k.p.locator('.doors button:enabled').first().click();
      await k.b('推開門').click();
    },
    back: async k => !!await k.p.locator('.hearts .threshold').count(), done: s => Object.values(s.dragon.trials ?? s.progress.trials ?? {}).some(t => t.layer === 1),
    after: async k => /過關了/.test(await k.text('.hearts')),
  },
};
/** 同一個對手，換成五年級的存檔：每一場都有一題動手題 */
/** 失名者會飄來飄去，按鈕隔幾秒才回來一次 */
const settle = async (k, ok) => { for (let i = 0; i < 24; i++) { if (await ok().catch(() => false)) return true; await k.wait(500); } return false; };
KINDS.hand = {...KINDS.map, name: '五年級的動手題', hands: true, edit: d => { KINDS.map.edit(d); d.player.grade = 5; /* 全書第一場只出簡單的題，不出動手題，所以當作以前贏過 */ d.dragon.essence = {...d.dragon.essence, fire: 1}; }};

const marks = {ok: 0, bad: 0};
async function play(browser, id) {
  const kind = KINDS[id], c = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}), p = await c.newPage();
  p.setDefaultTimeout(+(process.env.WAIT||9000));
  p.on('pageerror', e => { marks.bad++; console.log('ERR', e.stack.slice(0, 400)); });
  let shots = 0;
  const k = {
    p, wait: ms => p.waitForTimeout(ms), b: name => p.getByRole('button', {name}).first(), open: () => p.getByRole('button', {name: OPEN}).first(),
    text: async s => (await p.locator(s).allTextContents()).join('｜'), act: () => k.text('.act:not(.up)'),
    shot: async tag => { await inspect(p, `${id} ${tag}`); return p.screenshot({path: `battle-${id}-${String(++shots).padStart(2, '0')}-${tag}.png`}); },
  };
  /** ok 可以是正在問的事：畫面慢一點就多等幾次，等到成立為止 */
  const check = async (what, ok) => { for (let i = 0; typeof ok === 'function' && i < 12; i++) { const now = await ok(); if (now || i === 11) ok = now; else await k.wait(300); } marks[ok ? 'ok' : 'bad']++; console.log(ok ? '  ✓' : '  ✗', kind.name, what); if (!ok) await k.shot('fail'); };
  /** 離開頁面時會立刻存檔，借它把還沒寫的寫完再讀 */
  const save = async () => { await k.wait(900); return p.evaluate(key => JSON.parse(localStorage.getItem(key)), KEY); };
  const load = async () => {
    await p.goto('about:blank'); await p.goto(process.env.GAME || 'file://' + R + 'dist/demo.html');
    await p.evaluate(([key, d]) => localStorage.setItem(key, JSON.stringify(d)), [KEY, seed(kind.edit)]);
    await p.reload(); await p.locator('.book .go').first().click(); await k.wait(2500);
  };
  /** 走到開場；路上影子的開場是「迎戰」那一張 */
  const enter = async () => {
    // 動手題隨機排在第 2、3、5 題；檢查時讓它一定排在前面，才不會沒遇到就打完。不可以固定成同一個數：引擎的圖檔編號也用亂數，會撞在一起
    if (kind.hands) await p.evaluate(() => { window.realRandom ??= Math.random; Math.random = () => window.realRandom() * 0.33; });
    await kind.enter(k); await (kind.road ? k.b('迎戰') : k.open()).waitFor(); await k.wait(300);
  };
  const begin = async () => { await (kind.road ? k.b('迎戰') : k.open()).click(); await p.locator('.battle .prompt').waitFor(); await k.wait(400); if (kind.hands) await p.evaluate(() => { Math.random = window.realRandom; }); };
  const fighting = async () => !!await p.locator('.battle').count();
  /** 現場出的題不在題庫裡：從畫面元件讀這一題的答案，只給試玩用 */
  const right = () => p.evaluate(() => {
    const el = document.querySelector('.choice');
    for (let f = el[Object.keys(el).find(n => n.startsWith('__reactFiber'))]; f; f = f.return) {
      const v = f.memoizedProps; if (Array.isArray(v?.choices) && typeof v.answer === 'number') return v.choices[v.answer];
    }
    throw Error('讀不到這一題的答案');
  });
  const state = async () => (await p.locator('.words').getAttribute('aria-label')) + await p.locator('.status .c17-stars').getAttribute('aria-label');
  /** 遇過的動手題，寫成「對：number」這樣 */
  const wrote = [];
  const answer = async well => {
    if (await p.locator('.hand-duel').count()) {
      await k.shot('hand'); wrote.push(`${well ? '對' : '錯'}：${await hands.solve(p, well)}`); await k.wait(500);
      const said = await k.text('.hand-duel'); await check(`動手題（${wrote.at(-1)}）判得正確`, well ? /寫對了/.test(said) : /正確答案/.test(said)); return k.shot('hand-done');
    }
    const want = await right(), live = p.locator('.choice:enabled'), names = await live.evaluateAll(e => e.map(b => b.firstChild.textContent));
    await live.nth(names.findIndex(n => (n === want) === well)).click(); await k.wait(500);
  };
  const onward = p.locator('.battle .partner-row .go:enabled, .battle .skills .go:enabled').first();
  const next = async () => { await onward.click(); await k.wait(350); };
  /** 結算頁的按鈕直接放在題目那一塊裡；題目底下的「繼續」是另一顆 */
  const finish = async (well, button) => {
    for (let i = 0; i < 80 && !await p.locator('.battle .desk > .go', {hasText: button}).count(); i++) {
      // 動手題在「寫好了」還沒按下去以前才算沒作答；排先後的那一種也有 .choice
      if (await p.locator('.choice:enabled').count() || await k.b('寫好了').count()) await answer(well);
      else if (await onward.count()) await next(); else await k.wait(300);
    }
  };
  const quit = async name => { await k.b('離開・重來').click(); await k.b(name).click(); await k.wait(900); /* 失名者會飄來飄去，等按鈕回來 */ for (let i = 0; i < 12 && !await fighting() && !await kind.back(k).catch(() => false); i++) await k.wait(500); };
  const clean = s => s.progress.ember && same(s.progress.losses, {}) && s.inventory.find(i => i.item === 'proof-slip')?.count === 2;

  console.log(kind.name);
  try {
    await load(); await enter(); await k.shot('intro');
    await k.b(kind.road ? '先繞開' : '先不打').click(); await k.wait(700);
    await check('先不打，回到原處', async () => !await fighting() && await settle(k, () => kind.back(k)));

    await enter(); await begin(); await k.shot('live');
    if (kind.road) await check('影子不拿用品出來用', !await k.b('劃掉一個').count());
    else { await k.b('劃掉一個').click(); await k.wait(200); await check('用木籤劃掉一個選項', await p.locator('.choice.struck').count() === 1); }
    const start = await state();
    await k.b('改成手動').click(); await k.wait(500) /* 同一個位置換了字，0.4 秒內再按不算 */; await k.shot('manual');
    // 有星星時先停下來選招，回到題目才看得到「交給夥伴」
    if (!kind.road) { await check('切成手動，馬上可以選招', await p.locator('.skills .skill:enabled').count() > 0); await k.b('回到題目').click(); }
    await k.b('交給夥伴').click(); await k.wait(150);
    await check('交回給夥伴', await k.b('改成手動').count() === 1);
    const ask = await k.text('.prompt');
    await k.b('離開・重來').click(); await k.wait(200); await k.shot('ask');
    await check('問要不要離開時，後面的題目不能按', await p.locator('.desk[inert]').count() === 1);
    await k.b('繼續打').click(); await k.wait(200);
    await check('繼續打，還是同一題', ask === await k.text('.prompt') && !await p.locator('.desk[inert]').count());
    await answer(true);

    await quit('從頭再打');
    if (kind.road) { await p.locator('.battle .prompt').waitFor(); await k.wait(400); } else { await check('從頭再打，回到開場', async () => await k.open().count() === 1); await begin(); }
    await k.shot('again');
    await check('重來以後，真名和星星都和一開始一樣', start === await state());
    await quit('先離開'); await k.shot('left');
    await check('打到一半離開，回到原處', async () => !await fighting() && await settle(k, () => kind.back(k)));
    let s = await save();
    await check('離開不算輸，餘燼和用品都還在', clean(s));
    if (kind.quest) await check('故事停在開戰前', s.progress.story[kind.quest].at === kind.stop);

    // 遇過一次以後要走很遠才會再遇到，所以重新開書
    if (kind.road) await load();
    await enter(); await begin(); await finish(false, kind.road ? '回城鎮休息' : '在火邊坐下'); await k.shot('lost');
    if (kind.road) {
      await k.b('回城鎮休息').click(); await k.wait(3500); s = await save();
      await check('輸給影子，回到城鎮，不記落敗', !await fighting() && s.player.mapPos.zone !== 'kingdom' && clean(s));
    } else {
      await k.b('在火邊坐下').click(); await k.wait(500); s = await save(); await k.shot('camp');
      await check('輸了坐到營火邊', /營火夜談/.test(await k.text('.camp')) && !await fighting());
      await check('記下一次落敗，餘燼用掉', s.progress.losses[kind.foe]?.times === 1 && !s.progress.ember);
      await k.b('一起看看').click(); await answer(true); await k.b('我懂了').click(); await k.b('從戰鬥前重來').click(); await k.wait(900);
      await check(kind.retry ? '重來，從開戰前那一段讀起' : '重來，回到開場', async () => kind.retry ? kind.retry(k) : await k.open().count() === 1);
      if (kind.retry) await kind.enter(k); await k.open().waitFor();
      await check('帶著餘燼上場', /餘燼/.test(await k.text('.battle .after')));
      await begin(); await finish(false, '在火邊坐下'); await k.b('在火邊坐下').click(); await k.wait(400);
      await k.b(/^(回鎮上休息|今天先休息)$/).click(); await k.wait(1500); s = await save(); await k.shot('rest');
      const town = ['map', 'story', 'hand'].includes(id);
      await check(town ? '今天先休息，回到鎮上' : '今天先休息，回到原處', async () => town ? !!await p.locator('.hud').count() && s.player.mapPos.zone === 'millstone' : kind.back(k));
    }

    await load(); await enter(); await begin(); if (!kind.road) await k.b('劃掉一個').click();
    await finish(true, kind.road ? '繼續趕路' : '繼續'); await k.shot('won');
    await p.locator('.battle .desk > .go').click(); await k.wait(1200); s = await save(); await k.shot('after');
    await check('贏了，結果記下來', kind.done(s) && same(s.progress.losses, {}));
    await check(kind.road ? '影子不扣用品和餘燼' : '贏了才扣掉用過的木籤和餘燼', kind.road ? clean(s) : !s.progress.ember && s.inventory.find(i => i.item === 'proof-slip')?.count === 1);
    await check('贏了以後接到該去的地方', async () => !await fighting() && await kind.after(k));
    if (kind.hands) await check(`答錯、答對都遇到動手題（${wrote.join('、')}）`, wrote.some(w => w[0] === '錯') && wrote.some(w => w[0] === '對'));
  } catch (e) { marks.bad++; console.log('  ✗', kind.name, '卡住', String(e).slice(0, 400)); await k.shot('stuck').catch(() => {}); }
  await c.close();
}

(async () => {
  const want = process.argv.slice(2), wrong = want.filter(id => !KINDS[id]);
  if (wrong.length) { console.log('沒有這種戰鬥', wrong.join(' '), '；可以選', Object.keys(KINDS).join(' ')); process.exit(1); }
  const browser = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
  for (const id of want.length ? want : Object.keys(KINDS)) await play(browser, id);
  await browser.close();
  console.log(`通過 ${marks.ok} 項，失敗 ${marks.bad} 項`); process.exit(marks.bad ? 1 : 0);
})();
