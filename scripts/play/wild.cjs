// 在野外找失名者：battle.cjs 的 road 和 roam.cjs 共用。網址要加上 ?debug=1&roam=soon，才不等安靜的時間、讀得到牠在哪裡
const fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '../..') + '/', KEYS = [['ArrowRight', 1, 0], ['ArrowLeft', -1, 0], ['ArrowDown', 0, 1], ['ArrowUp', 0, -1]];
/** 石磨鎮 */
const TOWN = [575, 632];
/** 橋都念過名字了，走路不會被攔下來 */
const BRIDGES = [...fs.readFileSync(R + 'src/content/crossings.ts', 'utf8').matchAll(/gate\('([^']+)'/g)].map(m => 'bridge:' + m[1]);
const trial = game => { const url = new URL(game); url.searchParams.set('debug', '1'); url.searchParams.set('roam', 'soon'); return url.href; };
/**
 * 大地圖每 140 毫秒回報一次位置。把「正好輪到回報」固定在備料停住畫面的那一刻，換場時舊地圖只要多跑一格就會報出來；
 * 不固定的話要碰運氣，走很多趟才抓得到一次。網址要有 ?debug=1，從檢查面板拿到遊戲。
 */
const pin = p => p.evaluate(() => {
  const root = document.getElementById('root'), todo = [root[Object.keys(root).find(k => k.startsWith('__reactContainer'))]];
  let read; while (todo.length && !read) { const f = todo.pop(); if (!f) continue; if (typeof f.memoizedProps?.read === 'function') read = f.memoizedProps.read; todo.push(f.sibling, f.child); }
  if (!read) throw Error('找不到檢查面板，網址要加 ?debug=1');
  const {world} = read().walk, map = world.kingdomScene, {loop} = world.game, sleep = loop.sleep.bind(loop);
  if (typeof map.tick !== 'number') throw Error('大地圖回報位置的計時改了名字，這裡要跟著改');
  window.pinned = 0; loop.sleep = () => { sleep(); if (map.scene.isActive()) { map.tick = 139; window.pinned++; } };
});
const pinned = p => p.evaluate(() => window.pinned);

/** 用方向鍵走；look 是現在的樣子：孩子在哪裡、哪一隻正在過來、旁邊有哪些 */
function scout(p) {
  let held = new Set();
  const look = () => p.evaluate(() => {
    const w = window.wilds; if (!w) return null;
    const of = b => b && {id: b.kind.id, mood: b.mood, x: b.x, y: b.y, told: b.told, home: b.nest.home};
    return {me: w.here, chaser: of(w.chaser), bout: of(w.roam.fighting), all: [...w.roam.bodies.values()].map(of), homes: w.homes};
  });
  const steer = async (dx, dy) => {
    const want = new Set(KEYS.filter(([, x, y]) => x * dx + y * dy > 0.38 * Math.hypot(dx, dy)).map(k => k[0]));
    for (const k of held) if (!want.has(k)) await p.keyboard.up(k);
    for (const k of want) if (!held.has(k)) await p.keyboard.down(k);
    held = want;
  };
  const until = async (secs, ask) => { for (const end = Date.now() + secs * 1000; Date.now() < end;) { const got = await ask(await look()); if (got) return got; await p.waitForTimeout(60); } return null; };
  const walk = p.getByRole('button', {name: '沿路走'}).first();
  /** 走到有一隻抬頭看見孩子。guided 用「沿路走」，不然就自己朝最近的那一隻走 */
  const meet = guided => until(28, async s => {
    if (!s) return; if (s.chaser?.told) return s;
    if (guided) { if (await walk.count()) await walk.click({timeout: 500}).catch(() => {}); return; }
    const far = b => Math.hypot(b.x - s.me[0], b.y - s.me[1]), next = s.all.sort((a, b) => far(a) - far(b))[0];
    if (next) await steer(next.x - s.me[0], next.y - s.me[1]);
  });
  /** 迎上去，直到開打 */
  const touched = async () => {
    const hit = await until(14, async s => { if (s?.chaser && !s.bout) await steer(s.chaser.x - s.me[0], s.chaser.y - s.me[1]); return await p.locator('.battle .prompt').count(); });
    await steer(0, 0); return !!hit;
  };
  /** 住處照今天的日期排，每天不一樣：問牠們今天住哪裡，回傳離其中一隻一段路的大道。lo、hi 是牠離石磨鎮多遠 */
  const find = (lo, hi) => p.evaluate(([lo, hi, [tx, ty]]) => {
    const w = window.wilds, far = (x, y) => Math.hypot(x - tx, y - ty);
    for (const n of w.roam.nests.all) {
      const [x, y] = n.home, g = w.roam.lodgers.guest(n, false, 0), at = far(x, y);
      if (at < lo || at > hi || n.wet || !g || g.asleep || g.kind.time !== 'any') continue;
      for (let i = 0; i < 48; i++) {
        const a = i / 48 * Math.PI * 2, u = x + Math.cos(a) * 11, v = y + Math.sin(a) * 11;
        // 從離石磨鎮遠的那一邊走過來，帶路才會經過；中間都要走得過去
        if (w.land.at(u, v).road && far(u, v) > at + 7 && [.2, .4, .6, .8].every(f => w.land.at(x + (u - x) * f, y + (v - y) * f).pace)) return [u, v];
      }
    }
    return null;
  }, [lo, hi, TOWN]);
  /** 打開存檔，再把孩子放到一隻的附近。open 收存檔，負責寫進去和翻開 */
  const settle = async (save, open, [lo, hi]) => {
    // 今天剛好沒有合用的，就換一本書的代號再排一次
    for (const book of ['aa11bb22', 'bb22cc33', 'cc33dd44', 'dd44ee55', 'ee55ff66']) {
      save.sync.book = book; await open(save); await until(12, s => s);
      const at = await find(lo, hi);
      if (at) { save.player.mapPos = {zone: 'kingdom', at}; await open(save); return until(12, s => s); }
    }
    throw Error('這一帶沒有合用的住處');
  };
  return {look, steer, until, meet, touched, settle};
}
module.exports = {BRIDGES, TOWN, trial, pin, pinned, scout};
