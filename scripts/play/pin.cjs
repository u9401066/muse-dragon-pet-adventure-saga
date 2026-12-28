// 試走時固定「大地圖回報位置」的時機，搭驛馬、落敗回城的檢查會用到
const trial = game => { const url = new URL(game); url.searchParams.set('debug', '1'); return url.href; };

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
module.exports = {trial, pin, pinned};
