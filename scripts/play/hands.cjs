// 作答動手題：從畫面元件讀出這一題，照正確或錯誤的答案真的去點，再按「寫好了」。只給試玩用
/** 這一題的資料（src/engine/hands-core.ts 的 Hand） */
const read = p => p.evaluate(() => {
  const root = document.querySelector('.hand-duel');
  const look = f => { for (; f; f = f.sibling) { const h = f.memoizedProps?.h; if (h?.kind && Array.isArray(h.accept)) return h; const deep = look(f.child); if (deep) return deep; } };
  const h = root && look(root[Object.keys(root).find(n => n.startsWith('__reactFiber'))].child);
  if (!h) throw Error('讀不到這一題動手題');
  return JSON.parse(JSON.stringify(h));
});
/** 照順序挑磚，排出 want；湊不出來回傳 null */
const lay = (tiles, count, gap, want, used = []) => {
  if (used.length === count) return used.map(i => tiles[i]).join(gap) === want ? used : null;
  for (let i = 0; i < tiles.length; i++) {
    if (used.includes(i) || !want.startsWith([...used, i].map(n => tiles[n]).join(gap))) continue;
    const found = lay(tiles, count, gap, want, [...used, i]); if (found) return found;
  }
  return null;
};
/** 錯的作答：同一種寫法，內容不一樣 */
const wrongOf = h => {
  const [good] = h.accept, list = good.split(',').map(Number), no = x => !h.accept.includes(x);
  switch (h.kind) {
    case 'number': return h.form === 'plain' ? (Number(good) === 7 ? '8' : '7') : '1/97';
    case 'line': return `${list[0] === 0 ? 1 : list[0] - 1}`;
    case 'typo': { const free = [...h.text].flatMap((c, i) => (/[，。？！、；：]/.test(c) || list.includes(i) ? [] : [i])); return [free[0], ...list.slice(1)].sort((a, b) => a - b).join(); }
    case 'order': return [...list].reverse().join();
    case 'tiles': {
      const all = h.tiles.map((_, i) => i), need = h.slots ?? all.length;
      for (let i = 0; i < all.length; i++) { const text = [...all.slice(i), ...all.slice(0, i)].slice(0, need).map(n => h.tiles[n]).join(h.gap); if (no(text)) return text; }
      throw Error('排不出錯的答案');
    }
  }
};
const TYPE = {
  async number(p, h, text) {
    const keys = async (cell, digits) => { if (h.form !== 'plain') await p.locator('.hand-cell:not(.sign)').nth(cell).click(); for (const d of digits) await p.locator('.hand-keys').getByText(d, { exact: true }).click(); };
    if (/^[-−]/.test(text)) { await p.locator('.hand-cell.sign').click(); text = text.slice(1); }
    if (h.form === 'plain') return keys(0, text);
    const [, whole, top, bottom] = /^(?:(\d+)(?: |$))?(?:(\d+)\/(\d+))?$/.exec(text), first = h.form === 'mixed' ? 1 : 0;
    if (h.form === 'mixed' && whole) await keys(0, whole);
    if (top || h.form === 'fraction') { await keys(first, top ?? whole); await keys(first + 1, bottom ?? '1'); }
  },
  /** 第一下停在最左邊，之後一下走一格 */
  async line(p, h, text) { for (let i = 0; i <= Number(text); i++) await p.getByRole('button', { name: '往右一格' }).click(); },
  async typo(p, h, text) { for (const i of text.split(',')) await p.locator('.hand-typo > *').nth(Number(i)).click(); },
  async order(p, h, text) { for (const i of text.split(',')) await p.locator('.hand-duel .choice').nth(Number(i)).click(); },
  async tiles(p, h, text) { for (const i of lay(h.tiles, h.slots ?? h.tiles.length, h.gap, text)) await p.locator('.hand-duel .hand-tiles button:not(.undo)').nth(i).click(); },
};
/** 作答一題動手題，回傳是哪一種 */
exports.solve = async (p, well) => {
  const h = await read(p);
  if (!TYPE[h.kind]) throw Error(`不會作答這種動手題：${h.kind}`);
  await TYPE[h.kind](p, h, well ? h.accept[0] : wrongOf(h));
  await p.getByRole('button', { name: '寫好了' }).click();
  return h.kind;
};
