// 野外的失名者：真的走在大道上，看牠抬頭、走過來，躲開一次、碰到一次，贏一場、輸一場，再找住下來的那一隻練習
// node roam.cjs [走法…]，走法是 dodge win bye lose camp friend first dragon cut；不寫就全部都走，一種開一次瀏覽器
// GAME 要指到打包好的遊戲。這支會自己加上 ?debug=1&roam=soon：不等安靜的時間，並讀得到牠在哪裡
const {chromium} = require('playwright'), fs = require('fs'), path = require('path'), {BRIDGES, TOWN, trial, pin, pinned, scout} = require('./wild.cjs'), {squeeze} = require('./layout.cjs');
const R = path.resolve(__dirname, '../..') + '/', KEY = 'dragon-book-1', PHONE = {width: 390, height: 844};
const told = {beat: 9, at: null, ending: 'e1', turns: []};
function seed(edit = () => {}) {
  const d = JSON.parse(fs.readFileSync(R + 'dev-saves/newbie.json'));
  Object.assign(d.settings, {encounters: true, encounterRate: 'often', time: 'standard', talk: 'off'});
  Object.assign(d.progress.story, {'ch-g0-last-line': told, 'ch-g3-millstone-wall': told});
  d.progress.flags.push('tip-walk', 'tip-learn', 'tip-dodge'); d.progress.restored = ['stone-ox'];
  d.progress.explored = {...d.progress.explored, millstone: [[1, 1]]}; d.player.mapPos = {zone: 'kingdom', at: [575, 645]};
  d.sync.updatedAt = d.dragon.lastTick = new Date().toISOString();
  d.progress.flags.push(...BRIDGES); edit(d); return d;
}
let bad = 0, good = 0;

async function run(id, edit, near, act) {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
  const c = await browser.newContext({viewport: PHONE, hasTouch: true, isMobile: true}), p = await c.newPage(); p.setDefaultTimeout(12000);
  p.on('pageerror', e => { bad++; console.log('ERR', e.stack.slice(0, 500)); });
  let shots = 0; const begun = Date.now();
  const wait = ms => p.waitForTimeout(ms), b = name => p.getByRole('button', {name}).first();
  const shot = tag => p.screenshot({path: `roam-${id}-${String(++shots).padStart(2, '0')}-${tag}.png`});
  const check = (what, ok) => { ok ? good++ : bad++; console.log(ok ? '  ✓' : '  ✗', what); };
  const {look, steer, until, meet, touched, settle} = scout(p), stop = () => steer(0, 0);
  const saved = async () => { await wait(700); return p.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY); };
  const right = () => p.evaluate(() => {
    const el = document.querySelector('.choice');
    for (let f = el[Object.keys(el).find(n => n.startsWith('__reactFiber'))]; f; f = f.return) { const v = f.memoizedProps; if (Array.isArray(v?.choices) && typeof v.answer === 'number') return v.choices[v.answer]; }
    throw Error('讀不到這一題的答案');
  });
  /** 答到結算那一頁 */
  const fight = async well => {
    const end = p.locator('.battle .desk > .go'), onward = p.locator('.battle .partner-row .go:enabled, .battle .skills .go:enabled').first();
    for (let i = 0; i < 160 && !await end.count(); i++) {
      if (await p.locator('.choice:enabled').count()) {
        const want = await right(), live = p.locator('.choice:enabled'), names = await live.evaluateAll(e => e.map(x => x.firstChild.textContent));
        await live.nth(names.findIndex(n => (n === want) === well)).click({timeout: 2000}).catch(() => {}); await wait(150);
      } else if (await onward.count()) await onward.click({timeout: 2000}).catch(() => {}); else await wait(150);
    }
  };
  console.log(id);
  try {
    const open = async save => {
      await p.goto('about:blank'); await p.goto(trial(process.env.GAME || 'http://localhost:4180/')); await p.evaluate(([k, d]) => localStorage.setItem(k, JSON.stringify(d)), [KEY, save]);
      await p.reload(); await p.locator('.book .go').first().click();
      const on = b('接著走'); await on.or(p.locator('.hud')).first().waitFor({timeout: 25000}); if (await on.count()) await on.click();
    };
    if (near) await settle(seed(edit), open, near); else { await open(seed(edit)); await until(12, s => s); }
    await act({p, wait, b, shot, check, look, save: saved, steer, stop, until, meet, touched, fight});
  } catch (e) { bad++; console.log('  ✗ 卡住', String(e).slice(0, 400)); await shot('stuck').catch(() => {}); }
  console.log(`  ${((Date.now() - begun) / 1000).toFixed(0)} 秒`);
  await browser.close();
}

/** 營火換成橫放和最小的手機：主要的按鈕一定看得到，幫忙的選項看得到，或有寫往下滑 */
const narrow = (k, main) => squeeze(k.p, '野外的營火', async (w, h) => {
  await k.shot(`camp-${w}`);
  const go = await k.p.locator('.camp .go').boundingBox(), help = await k.p.locator('.camp .grow button').first().boundingBox(), way = await k.p.locator('.camp .scroll').boundingBox();
  k.check(`${w}×${h}：「${main}」在畫面裡`, !!go && go.y >= 0 && go.y + go.height <= h);
  k.check(`${w}×${h}：幫忙的選項看得到，或寫著往下滑`, !help || help.y + 24 <= way.y + way.height || await k.p.locator('.camp .more').count() === 1);
});
/** 整本書第一次有一隻抬頭：旅伴說一句怎麼躲，遊戲不停，那一隻多等一下；說過就記住 */
const first = who => async k => {
  // 牠什麼時候抬頭、什麼時候動身，在網頁裡記；截圖很慢，在外面量不準
  await k.p.evaluate(() => { const log = window.moods = []; setInterval(() => { const w = window.wilds, m = w?.roam.fighting ? 'fight' : w?.chaser?.told ? w.chaser.mood : ''; if (m !== log.at(-1)?.[0]) log.push([m, performance.now()]); }, 30); });
  const line = k.p.locator('.overheard[data-dodge]'), s = await k.meet(true), at = (await k.look()).me; k.check(`${s?.chaser?.id ?? '沒有一隻'} 抬頭`, !!s);
  await line.waitFor({timeout: 2000}); await k.wait(600); await k.shot('line'); const said = await line.textContent();
  k.check(`${who}說「${said}」`, said === who + '牠過來了。想躲就往旁邊走，牠追不快。');
  const now = await k.look(); k.check('說的時候照樣在走，帶路沒有停', Math.hypot(now.me[0] - at[0], now.me[1] - at[1]) > .3 && await k.b('停下').count() === 1);
  k.check('手指點得過去', await line.evaluate(el => { const r = el.getBoundingClientRect(); return !el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }));
  // 站著等牠。再往前走，可能走進小站或橋邊，牠就回去了，話也跟著收掉
  await k.b('停下').click();
  const came = await k.until(10, () => k.p.evaluate(() => { const i = window.moods.findIndex(m => m[0] === 'come'); return i > 0 && (window.moods[i][1] - window.moods[i - 1][1]) / 1000; })); await k.shot('come');
  k.check(`多等一下才走過來（${came ? came.toFixed(1) : '沒有'} 秒）`, came > 2); if (!came) console.log('   ', JSON.stringify(await k.p.evaluate(() => window.moods))); k.check('記進存檔', !!await k.until(5, async () => (await k.save()).progress.flags.includes('tip-dodge')));
  k.check('說完自己收掉', !!await k.until(8, async () => !await line.count()));
  // 走到身邊也先停一步，話讀滿四秒才碰得到
  const hit = await k.until(10, () => k.p.evaluate(() => { const i = window.moods.findIndex(m => m[0] === 'fight'); return i > 0 && (window.moods[i][1] - window.moods.find(m => m[0] === 'notice')[1]) / 1000; }));
  k.check(`開打的時候話已經讀夠久（${hit ? hit.toFixed(1) + ' 秒' : '這一次沒有碰到'}）`, !hit || hit >= 4);
};
const fresh = d => { d.progress.flags = d.progress.flags.filter(f => f !== 'tip-dodge'); };
const WAYS = {
  // dragon 先看過所有動物，不會跳出提示，話就在平常的左上角
  first: [fresh, [14, 60], first('希爾薇')],
  dragon: [d => { fresh(d); d.progress.story['m6-fold-corner'] = told; d.settings.reducedMotion = true; d.progress.flags.push(...['muntjac', 'mikado', 'magpie', 'egret', 'dipper', 'kingfisher', 'night-heron', 'leopard-cat'].map(k => `wild:${k}:first:day:600.000:900.000`)); }, [14, 60], first('小龍')],
  // 話說到一半，牠就不來了：收掉，不算說過，下一隻再說
  cut: [fresh, [36, 140], async k => {
    const line = k.p.locator('.overheard[data-dodge]'), told = async () => (await k.save()).progress.flags.includes('tip-dodge');
    const rate = async n => { await k.p.locator('.cog').click(); await k.p.getByRole('tab', {name: '設定'}).click(); await k.p.locator('input[name=encounters]').nth(n).evaluate(e => e.click()); await k.wait(300); await k.p.keyboard.press('Escape'); await k.wait(700); };
    await k.meet(true); await line.waitFor({timeout: 2000}); await rate(3); await k.shot('off');
    k.check('設定關掉，牠不見了，話也收掉', !(await k.look()).all.length && !await line.count()); k.check('沒讀完，不算說過', !await told());
    await rate(2); k.check('再打開，下一隻抬頭', !!(await k.meet(true) || await k.meet(true))); await line.waitFor({timeout: 2000}).catch(() => {}); await k.shot('again'); k.check('再說一次', await line.count() === 1);
  }],
  // 離城鎮太近，躲著躲著就走進城門的保護範圍，牠會自己回家，看不出有沒有躲掉
  dodge: [() => {}, [14, 90, 0, 24], async k => {
    const s = await k.meet(true); await k.shot('notice'); k.check(`沿路走時，${s?.chaser?.id ?? '沒有一隻'} 抬頭看見孩子`, !!s);
    const came = await k.until(10, s => s?.chaser?.mood === 'come' && Math.hypot(s.chaser.x - s.me[0], s.chaser.y - s.me[1]) < 4 && s); await k.shot('come'); k.check('牠自己走過來', !!came);
    let fought = false;
    // 和孩子一樣看著路躲：八個方向裡挑走得過去、又離牠最遠的，不會自己走進河邊的死角
    const away = await k.until(16, async s => {
      if (s?.bout) return fought = true; if (!s?.chaser) return s;
      const [dx, dy] = await k.p.evaluate(([x, y, bx, by]) => {
        let best = [0, 0], most = -Infinity;
        for (let i = 0; i < 8; i++) {
          const u = Math.cos(i * Math.PI / 4), v = Math.sin(i * Math.PI / 4); let clear = 0;
          while (clear < 6 && window.wilds.land.at(x + u * (clear + .5), y + v * (clear + .5)).pace) clear += .5;
          // 半路離牠多近也要算，不能從牠身上穿過去
          const near = Math.min(...[.25, .5, 1].map(f => Math.hypot(x + u * clear * f - bx, y + v * clear * f - by) / (f < 1 ? .8 : 1)));
          if (clear >= 1 && near > most) { most = near; best = [u, v]; }
        }
        return best;
      }, [...s.me, s.chaser.x, s.chaser.y]);
      await k.steer(dx, dy);
    });
    await k.stop(); await k.shot('away'); k.check('往旁邊走，躲開了', !!came && !!away && !fought && !await k.p.locator('.battle').count());
    k.check('躲的時候帶路沒有取消，放手後接回去', !!await k.until(6, async () => await k.b('停下').count()));
  }],
  win: [() => {}, [14, 60], async k => {
    // 一換成題目就點到選項：手指還在躲，不算作答。遊戲只擋剛換上來的 0.6 秒，截圖或電腦忙一下就過了，所以在網頁裡等它一出來就點兩下
    await k.p.evaluate(() => { const eye = new MutationObserver(() => { const c = document.querySelector('.battle .choice'); if (!c) return; eye.disconnect(); window.rushed = 1; c.click(); setTimeout(() => { window.rushed = 2; c.click(); }, 150); }); eye.observe(document.body, {childList: true, subtree: true}); });
    await k.meet(); await k.stop(); k.check('碰到就開打，沒有先問', !!await k.touched()); await k.stop(); k.check('兩下都點到了', !!await k.until(3, () => k.p.evaluate(() => window.rushed === 2))); await k.shot('battle');
    k.check('剛換成題目就點到選項，不算作答', await k.p.locator('.choice:enabled').count() === 4 && await k.p.locator('.battle .why').count() === 0);
    const clock = () => k.p.locator('.clock em').textContent().catch(() => ''), a = await clock(); await k.wait(1600);
    k.check('還沒點畫面，沙漏不走', a === await clock() && /點一下畫面/.test(await k.p.locator('.battle .note').first().textContent().catch(() => '')));
    await k.p.locator('.battle .prompt').tap(); await k.wait(2200); k.check(`點了以後才開始（${a} → ${await clock()}）`, a !== await clock());
    await k.fight(true); await k.shot('won'); const {bout} = await k.look();
    await k.p.locator('.battle .desk > .go').click(); await k.wait(500); await k.shot('thanks'); const s = await k.save(), now = await k.look();
    k.check('贏了留在路上，住下來一隻', s.player.mapPos.zone === 'kingdom' && !!s.progress.settled?.[bout.id]);
    k.check('故事裡的第一次復名沒有用掉', !s.progress.restored.includes(bout.id) || bout.id === 'stone-ox');
    k.check('牠道謝，走回家住下來', now.homes.some(h => h.id === bout.id)); await k.wait(2500); await k.shot('home');
  }],
  bye: [d => { for (const id of ['old-treant', 'stone-ox']) d.progress.settled = {...d.progress.settled, [id]: {at: [610, 960], on: '2026-12-01', wet: false}}; d.settings.time = 'off'; }, [14, 60], async k => {
    await k.meet(); await k.touched(); const {bout} = await k.look(); await k.fight(true); await k.p.locator('.battle .desk > .go').click(); await k.wait(1800); await k.shot('walk');
    k.check('已經有一隻住下來的那一種，照樣會來', !!bout && ['old-treant', 'stone-ox'].includes(bout.id)); const {me} = await k.look();
    k.check('道謝以後自己走掉，不是一下就不見', await k.p.evaluate(() => window.wilds.thanks.length) === 1);
    k.check('走出畫面才收掉，沒有多住一隻', !!await k.until(20, () => k.p.evaluate(() => !window.wilds.thanks.length)) && Math.abs((await k.look()).homes.find(h => h.id === bout.id).at[1] - me[1]) > 50); await k.shot('gone');
  }],
  // 離鎮超過 30 單位，營火就不說要回城。牠和起點都要近一點，打輸的地方才一定在裡面
  lose: [d => { d.settings.time = 'off'; }, [14, 28, 28], async k => {
    await k.meet(); await k.touched(); await k.stop(); await k.fight(false); await k.shot('lost'); await k.p.locator('.battle .desk > .go').click(); await k.wait(700); await k.shot('camp');
    k.check('離城鎮近：主要的按鈕是回城', await k.p.locator('.camp .go', {hasText: '回石磨鎮'}).count() === 1 && await k.b('再試一次').count() === 1);
    const {me} = await k.look(); await pin(k.p);
    await k.b('回石磨鎮').click(); await k.until(30, async () => (await k.save()).player.mapPos.zone === 'millstone'); await k.wait(1500); const s = await k.save(); await k.shot('town');
    k.check('回到鎮上，不寫進故事的落敗紀錄', s.player.mapPos.zone === 'millstone' && !Object.keys(s.progress.losses).length && s.daily.wild.lost === 1);
    // 出城要站在石磨鎮外，不是站回打輸的地方
    await k.p.getByRole('button', {name: '離開', exact: true}).tap(); await k.until(20, async () => (await k.save()).player.mapPos.zone === 'kingdom'); await k.wait(6500);
    const {at} = (await k.save()).player.mapPos, far = to => Math.hypot(at[0] - to[0], at[1] - to[1]); await k.shot('leave');
    k.check(`離開後站在石磨鎮外（${at}），不是打輸的地方（${me.map(Math.round)}）`, await pinned(k.p) > 0 && far(TOWN) < 6 && far(me) > 6);
  }],
  // 離每一座城鎮都超過 30 單位（TUNE.haven），輸了才是就地坐下
  camp: [d => { d.settings.time = 'off'; d.daily = {...d.daily, date: new Date(Date.now() + 288e5).toISOString().slice(0, 10), wild: {right: 0, wins: 0, lost: 2, easy: false, calm: false}}; }, [36, 140, 0, 36], async k => {
    await k.meet(); await k.touched(); await k.stop(); await k.fight(false); await k.p.locator('.battle .desk > .go').click(); await k.wait(700); await k.shot('camp');
    k.check('離城鎮遠：就地坐下，可以接著走', await k.p.locator('.camp .go', {hasText: '接著走'}).count() === 1);
    await narrow(k, '接著走');
    await k.b('先別讓牠們過來').click(); await k.b('接著走').click(); await k.wait(900); const s = await k.save(); await k.shot('on');
    k.check('接著走，留在原地；選了先別過來', s.player.mapPos.zone === 'kingdom' && s.daily.wild.calm && !await k.p.locator('.camp').count() && await k.p.locator('.hud').count() === 1);
  }],
  friend: [d => { d.progress.settled = {'stone-ox': {at: [577, 648], on: '2026-12-01', wet: false}}; d.player.mapPos.at = [575, 647]; d.settings.time = 'off'; d.settings.encounters = false; }, null, async k => {
    const near = await k.until(14, async s => { const h = s?.homes[0]; if (!h) return; if (await k.p.locator('.act', {hasText: '練習'}).count()) return s; await k.steer(h.at[0] - s.me[0], h.at[1] - s.me[1]); });
    await k.stop(); await k.wait(400); await k.shot('friend'); k.check('走到住下來的旁邊，可以找牠練習', !!near);
    k.check('設定關掉以後，路上只剩住下來的', (await k.look()).all.length === 0);
    await k.b('練習').click(); await k.p.locator('.battle').waitFor(); await k.b(/^開始喚名$/).click(); await k.fight(false); await k.shot('lost');
    await k.p.locator('.battle .desk > .go').click(); await k.wait(900); const s = await k.save(); await k.shot('after');
    k.check('練習輸了留在原地，不坐營火、不記連輸', !await k.p.locator('.camp, .battle').count() && s.player.mapPos.zone === 'kingdom' && !s.daily.wild.lost);
  }],
};
(async () => {
  const want = process.argv.slice(2), wrong = want.filter(id => !WAYS[id]);
  if (wrong.length) { console.log('沒有這種走法', wrong.join(' '), '；可以選', Object.keys(WAYS).join(' ')); process.exit(1); }
  for (const id of want.length ? want : Object.keys(WAYS)) await run(id, ...WAYS[id]);
  console.log(`通過 ${good} 項，失敗 ${bad} 項`); process.exit(bad ? 1 : 0);
})();
