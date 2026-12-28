/** 碰一下，世界會回應：哪一種東西怎麼動、出什麼聲音（docs/react.md）。純規則，動畫在 ui/world/react.ts、聲音在 ui/audio.ts */
import type { ZoneObject } from '../content/schema.ts';

/** hop 跳一下、swing 掛著晃、ripple 起水紋、rustle 抖一抖掉葉子、flare 火亮一下、knock 輕輕震、creak 搖一搖 */
export type Move = 'hop' | 'swing' | 'ripple' | 'rustle' | 'flare' | 'knock' | 'creak';
export type Call = 'baa' | 'meow' | 'woof' | 'cluck' | 'quack' | 'neigh' | 'chirp' | 'chime' | 'splash' | 'rustle' | 'crackle' | 'knock' | 'thud' | 'squeak' | 'drum' | 'pluck';
export interface Reaction { move: Move; call: Call; /** 連碰三下，小龍會做的事 */ thrice?: string }

/** 路砧的說明裡，動手的是希爾薇：還沒遇見她以前先當成路邊的擺設，不亮，也沒有按鈕（docs/forge.md） */
export const asleep = (o: Pick<ZoneObject, 'forge'>, unmet: boolean): boolean => unmet && !!o.forge;

type Thing = Pick<ZoneObject, 'kind' | 'name' | 'sprite'>;
/** 動物看名字的最後面：「叫『湯匙』的羊」是羊，「羊圈的木柵」不是 */
const beast = (words: string) => (o: Thing) => new RegExp(`(?:${words})$`).test(o.name) && o.kind !== 'foe' && o.kind !== 'building';
const looks = (re: RegExp) => (o: Thing) => re.test(o.sprite);
const named = (re: RegExp) => (o: Thing) => re.test(o.name);

/** 碰了也不回應的：說明寫著推不動、不要摸，或是沒有點火、結了冰。有反應就和文字打架，有的還會說破線索 */
export const QUIET: ReadonlySet<string> = new Set(['chime-1', 'chime-7', 'chime-11', 'great-bell', 'guest-hearth', 'fire-altar', 'great-lamp', 'floor-lamp', 'gate-candle', 'lamp-door', 'cellar-window',
  'lamp-one', 'lamp-two', 'tower-window', 'back-lamp', 'ice-basin', 'quiet-hearth']);
/** 時間停住的地方，走到第幾階（docs/traces.md）才醒過來；以前什麼都不會動，也沒有聲音 */
export const WAKES: Readonly<Record<string, number>> = { 'late-pear': 1, greyford: 3 };
/** 整個鎮停在同一刻的地方，讀完哪一幕時間才再走。灰渡〈麵包還是熱的〉：每一支煙囪都有煙，煙沒有在動；天亮那一幕煙才往上飄 */
const HALTED: Readonly<Record<string, string>> = { greyford: 'm7-before-daybreak' };
export const halted = (zone: string, completed: readonly string[] = []): boolean => zone in HALTED && !completed.includes(HALTED[zone]!);

/** 照順序找，先中先贏 */
const RULES: readonly (readonly [(o: Thing) => boolean, Reaction])[] = [
  [beast('石牛|石像|木馬'), { move: 'knock', call: 'thud' }],
  [beast('羊'), { move: 'hop', call: 'baa', thrice: '小龍也「咩」了一聲。羊停下來，嘴巴裡的草都忘了嚼。' }],
  [beast('貓'), { move: 'hop', call: 'meow', thrice: '小龍學牠「喵」。貓把頭轉開，尾巴倒是動了一下。' }],
  [beast('狗'), { move: 'hop', call: 'woof', thrice: '小龍和狗對著叫，叫到後來，兩個都忘了是誰先開始的。' }],
  [beast('母雞|公雞|小雞|的雞'), { move: 'hop', call: 'cluck', thrice: '小龍學雞走路，脖子一伸一伸的，走了三步就把自己絆倒。' }],
  [beast('鴨子?|鵝'), { move: 'hop', call: 'quack', thrice: '小龍排到最後面，跟著搖搖擺擺走了一圈。' }],
  [beast('馬|驢子?'), { move: 'hop', call: 'neigh', thrice: '小龍噴了一口氣，學馬的樣子。鼻子裡冒出一點點煙。' }],
  [beast('鳥|燕子'), { move: 'hop', call: 'chirp', thrice: '小龍張開翅膀，跳了一下。鳥歪著頭看牠。' }],
  [named(/鼓$/), { move: 'knock', call: 'drum', thrice: '小龍用尾巴接著打，打得比你還快。' }],
  [named(/琴$/), { move: 'knock', call: 'pluck' }],
  [looks(/^(?:bell|detail-.*(?:bell|chime).*)$/), { move: 'swing', call: 'chime', thrice: '小龍把耳朵貼上去，聽到最後一點聲音都不見了才走。' }],
  [named(/^(?!.*(?:繩|碗|架|油)).*(?:鐘|風鈴|八個鈴|鈴鐺)$/), { move: 'swing', call: 'chime' }],
  [looks(/^(?:hearth|brazier|candles|lamp-lit|campfire)$/), { move: 'flare', call: 'crackle', thrice: '小龍坐下來看火，看了很久，眼睛裡也有兩團小小的火。' }],
  [named(/井$/), { move: 'ripple', call: 'splash', thrice: '小龍對著井「喂」了一聲。過了一會兒，井也「喂」了一聲。' }],
  [(o) => /^(?:well|basin|detail-wash-.*|detail-duck-tubs)$/.test(o.sprite) || /(?:水缸|水桶|水盆|洗衣盆|池子?)$/.test(o.name), { move: 'ripple', call: 'splash', thrice: '小龍用爪子拍了一下水，水花跳起來，全部落在牠自己頭上。' }],
  [named(/繩$|繩子?$|帳篷$|雨衣的木釘$/), { move: 'rustle', call: 'rustle' }],
  [named(/帳本$|木牌$|石階$|舊紙$|樓梯$/), { move: 'knock', call: 'knock' }],
  [named(/人影$|空地$/), { move: 'knock', call: 'thud' }],
  [looks(/^(?:straw|haystack|sacks|net|dead-tree|tree-.*|detail-.*(?:patch|garden|flower|vine).*|trace-plot-.*|prop-garden)$/), { move: 'rustle', call: 'rustle', thrice: '小龍整隻鑽進去，只剩尾巴在外面搖。' }],
  [looks(/^(?:spindle|cart|stall|ladder|anchor|detail-.*cart.*|detail-big-scale)$/), { move: 'creak', call: 'squeak' }],
  [looks(/^(?:anvil|stone|cairn|stone-wall|rock-.*|detail-milestone|detail-cairn|columns)$/), { move: 'knock', call: 'thud' }],
  [looks(/^(?:barrel|crate|measure-box|fence|sign|noticeboard|boat-hull|table|table-bread|desk|shelf|bookshelf|bed|bin|fishrack|tally)$/), { move: 'knock', call: 'knock' }],
  [(o) => o.kind === 'building', { move: 'knock', call: 'knock' }],
];
/** 人和失名者不在這裡：他們會自己說話。箱子有自己的開箱聲 */
const TALKERS = /^(?:man|woman|girl|boy|kid|shepherd|granny|elder)/;
export function reactionOf(o: Thing & { id: string }, zone = '', stage = 3): Reaction | null {
  if (QUIET.has(o.id) || stage < (WAKES[zone] ?? 0)) return null;
  if (o.kind === 'foe' || o.kind === 'chest' || TALKERS.test(o.sprite)) return null;
  const hit = RULES.find(([is]) => is(o))?.[1] ?? null;
  // 人物只回應動物的那幾條
  return o.kind === 'npc' && hit?.move !== 'hop' ? null : hit;
}
