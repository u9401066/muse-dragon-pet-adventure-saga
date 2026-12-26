/** 名字：孩子的、冒險裡那條龍的、龍巢那一隻的，三個分開放（docs/dragon-lineage.md 第 8 節）。純函式 */

/** 還沒取名以前，存檔裡放的字。和這個一樣，就當作還沒取 */
export const UNNAMED = { player: '小騎士', dragon: '小傢伙' } as const;
/** 輸入欄、伺服器與存檔用同一個上限 */
export const NAME_MAX = 12;

/** 去掉頭尾的空白，太長的截短；不把一個字從中間切開 */
export const tidy = (name: string): string => name.trim().slice(0, NAME_MAX).replace(/[\uD800-\uDBFF]$/, '').trim();
/** 他自己取的名字；還沒取就是空字串 */
export const ownName = (name: string, unnamed: string): string => (name === unnamed ? '' : name);

/** 旁白和台詞裡的 {name}、{dragon} 換成現在的名字。只換一遍，名字裡就算有大括號也照原樣印 */
export const named = (text: string, names: { name: string; dragon: string }): string => text.replace(/\{(name|dragon)\}/g, (_, k: 'name' | 'dragon') => names[k]);
