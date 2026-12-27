/** 名字：孩子的、冒險裡那條龍的、龍巢那一隻的，三個分開放（docs/dragon-lineage.md 第 8 節）。純函式 */
import type { StoryNode } from '../content/schema.ts';

/** 還沒取名以前，存檔裡放的字。和這個一樣，就當作還沒取 */
export const UNNAMED = { player: '小騎士', dragon: '小傢伙' } as const;
/** 輸入欄、伺服器與存檔用同一個上限 */
export const NAME_MAX = 12;

/** 去掉頭尾的空白，太長的截短；不把一個字從中間切開 */
export const tidy = (name: string): string => name.trim().slice(0, NAME_MAX).replace(/[\uD800-\uDBFF]$/, '').trim();
/** 他自己取的名字；還沒取就是空字串 */
export const ownName = (name: string, unnamed: string): string => (name === unnamed ? '' : name);

/** 孩子替龍取的名字；還沒取就是空字串。看的是「取過名字」那個記號，所以真的取名「小傢伙」也算 */
export const petName = (dragon: { name: string; named: boolean } | null | undefined): string => (dragon?.named ? dragon.name.trim() : '');
/** 牠的叫法：孩子取了名字就用那個名字，還沒取就叫「小龍」（docs/dragon-name.md）。畫面上要印牠的名字，一律走這裡。手上只有名字的地方（空字串是還沒取）用 orDragon */
export const DRAGON = '小龍';
export const orDragon = (own: string): string => own.trim() || DRAGON;
export const callOf = (dragon: { name: string; named: boolean }): string => orDragon(petName(dragon));

/** 旁白和台詞裡的 {name}、{dragon} 換成現在的名字。只換一遍，名字裡就算有大括號也照原樣印 */
export const named = (text: string, names: { name: string; dragon: string }): string => text.replace(/\{(name|dragon)\}/g, (_, k: 'name' | 'dragon') => (k === 'dragon' ? orDragon(names.dragon) : names.name));
/** 只換 {dragon}。前情提要、聽寫這些地方用；孩子的名字全書只印一次，不在這裡 */
export const called = (text: string, dragon: string): string => text.replaceAll('{dragon}', () => orDragon(dragon));

const early = new WeakMap<object, ReadonlySet<string>>();
/** 替牠取名字以前的那幾格。重讀、電子小說翻回去的時候，那幾格牠還叫「小龍」。沒有取名那一格的劇本是空的 */
export function beforeNaming(nodes: Readonly<Record<string, StoryNode>>): ReadonlySet<string> {
  const had = early.get(nodes);
  if (had) return had;
  const at = Object.keys(nodes).find((k) => { const n = nodes[k]!; return n.type === 'write' && n.keep === 'dragon'; }), after = new Set<string>(), todo = at ? [at] : [];
  while (todo.length) {
    const id = todo.pop()!, n = nodes[id];
    if (!n || after.has(id)) continue;
    after.add(id);
    todo.push(...(n.type === 'choice' ? n.options.map((o) => o.next) : n.type === 'branch' ? [n.then, n.else] : 'next' in n ? [n.next] : []));
  }
  const out = new Set(at ? Object.keys(nodes).filter((k) => !after.has(k)) : []);
  early.set(nodes, out);
  return out;
}
