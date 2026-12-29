/** React 與 Phaser 的唯一接點：搖桿輸入、靠近的物件、手機效能 */
import type { Crossing } from '../../content/crossings.ts';
import type { ZoneObject } from '../../content/schema.ts';
import type { Passage } from '../../engine/ferry.ts';
import type { Gate } from '../../engine/map.ts';

export interface PlaceMark { name: string; at: readonly [number, number]; grade: number; /** 蓋在小島上的小站：島心 */ isle?: readonly [number, number] | null }
/** 王國路邊的一則故事：第幾區的第幾個路口 */
export interface SpotMark { region: number; fork: number }
export interface Travel { lat: number; lon: number; terrain: string; at: [number, number] }

/** 手邊可以互動的東西：物件，或門與出口 */
export type Near = ZoneObject | Gate;

/** 腳下的材質，決定腳步聲 */
export type Ground = 'grass' | 'stone' | 'wood';

/** 野外碰到的那一隻：哪一種、牠的家、家在不在水面上 */
export interface Meeting { id: string; at: [number, number]; wet: boolean }

/** 檢查用（main.tsx 的 ?debug=1&roam=soon）：不等安靜的時間，並把野外的狀態交給試玩腳本。平常是關著的 */
export const trial: { soon: boolean; watch?: (wilds: unknown) => void } = { soon: false };

export interface LinkEvents {
  /** 首次走近畫面中的鳥獸，位置用王國地圖單位 */
  sighting: (key: string, x: number, y: number, highlight?:()=>void) => void;
  ferry: (offer: Passage) => void;
  guiding: (active: boolean) => void;
  /** 大地圖上沿著路走到底了；半路停下來的不算 */
  came: () => void;
  near: (o: Near | null) => void;
  /** 走進一個地方：地名與題辭 */
  arrive: (p: { name: string; line: string }) => void;
  /** 在地區裡走到哪裡（像素）；在室內時是門外那一格 */
  tread: (x: number, y: number) => void;
  place: (p: PlaceMark | null) => void;
  /** 走到路邊故事的地標旁 */
  spot: (s: SpotMark | null) => void;
  /** 走到大道旁的痕跡邊；id 是 kingdom-traces.json 的代號 */
  mark: (id: string | null) => void;
  travel: (t: Travel) => void;
  /** 大地圖上被地形擋住；ground 是前方的地形代號 */
  blocked: (ground: string) => void;
  /** 野外的失名者碰到孩子了，直接開打 */
  meet: (m: Meeting) => void;
  /** 有一隻看到孩子、正要走過來；走開或打起來就是 false */
  chase: (on: boolean) => void;
  /** 整本書第一次有一隻走過來：旅伴說怎麼躲。給牠在畫面上的位置，話不要蓋住牠 */
  dodge: (at: { left: number; top: number }) => void;
  /** 走到住下來的那一隻旁邊；離開是 null */
  friend: (id: string | null) => void;
  /** 牠抬頭的短音，和走近住下來那一隻的輕鈴 */
  cue: (what: 'notice' | 'friend') => void;
  fps: (fps: number) => void;
  /** 手機收走繪圖資源，等了幾秒還沒還回來 */
  lost: () => void;
  /** 踏出一步：每走約半格由場景發出一次，聲音由 App 播放 */
  step: (ground: Ground) => void;
  /** 場景要說的一句話：走到別人腳印的盡頭 */
  hint: (text: string) => void;
  /** 遠處的鐘響了；0–1 */
  toll: (loud: number) => void;
}

/** -1–1；搖桿與鍵盤都寫進這裡 */
export const stick = { x: 0, y: 0 };
/** 底部列佔去的高度（含手機下緣的安全區）；鏡頭用它把主角留在看得見的地方 */
export const deck = { height: 66 };
/** 上面任務列的底邊離畫面頂多遠（含手機上緣的安全區）；躲在它後面的不算看得到 */
export const brow = { height: 72 };
/** 浮在地圖上的小東西（小天空、提示字）蓋住哪一塊，從畫面左上角算幾像素；躲在它後面的也不算看得到 */
export interface Patch { left: number; right: number; top: number; bottom: number }
export const covers = new Map<Element, Patch>();
/** 直接印在地圖上的字（座標、已存檔）。沒有底色，擋不住人，只有地名要讓開 */
export const jots = new Map<Element, Patch>();
/** 走路時底下的行動按鈕。下面接著就是底部列，所以往下都算蓋住 */
export const buttons = new Map<Element, Patch>();
/** 放在那個東西的 ref 上：量好、跟著變大變小，拿掉就忘掉 */
export const covering = (el: HTMLElement | null) => gauge(el, covers);
export const jotting = (el: HTMLElement | null) => gauge(el, jots);
export const pressing = (el: HTMLElement | null) => gauge(el, buttons, true);
function gauge(el: HTMLElement | null, into: Map<Element, Patch>, down = false): (() => void) | undefined {
  const phone = el?.closest('.phone');
  if (!el || !phone) return;
  const tell = () => { const { left, right, top, bottom } = el.getBoundingClientRect(), o = phone.getBoundingClientRect(); into.set(el, { left: left - o.left, right: right - o.left, top: top - o.top, bottom: down ? Infinity : bottom - o.top }); };
  const watch = new ResizeObserver(tell);
  // 掛在哪裡，那裡變高變寬就會跟著移動
  tell(); for (const at of [el, el.offsetParent]) if (at) watch.observe(at);
  return () => { watch.disconnect(); into.delete(el); };
}
/** 行動按鈕、它和底部列的空隙，再加上主角腳下的光環 */
export const ABOVE_DECK = 84;
/** 對話或面板開啟時為 true，世界暫停接受移動 */
export const hold = { on: false };
/** 哪些橋過得去。由打開的那本書安裝，換書就卸下，沒有全域的通關清單 */
export const passage: { allow?: (b: Crossing) => boolean } = {};
export const mayPass = (b: Crossing): boolean => passage.allow?.(b) ?? false;
/** 裝備對走路的加成，例如 0.15 為快 15% */
export const boots = { pace: 0, sight: 0 };
/** 希爾薇身上的行裝：立牌的名字（world/props.ts）；圖還沒到時畫面沿用平常的盔甲 */
export const attire = { suit: 'sylvie', /** 希爾薇這段路不在身邊（src/engine/company.ts） */ away: false, /** 小龍這段路留在別的地方休息 */ resting: false };

/** 當下在鏡頭中、能看清楚的鳥獸，供沿路對話取用。退場或休息就撤下。 */
export const visibleWildlife = new Map<object,string>();

const handlers: { [K in keyof LinkEvents]: Set<LinkEvents[K]> } = { sighting: new Set(), ferry: new Set(), guiding: new Set(), came: new Set(), near: new Set(), arrive: new Set(), tread: new Set(), place: new Set(), spot: new Set(), mark: new Set(), travel: new Set(), blocked: new Set(), fps: new Set(), lost: new Set(), step: new Set(), hint: new Set(), toll: new Set(), meet: new Set(), chase: new Set(), dodge: new Set(), friend: new Set(), cue: new Set() };

export function on<K extends keyof LinkEvents>(key: K, fn: LinkEvents[K]): () => void {
  handlers[key].add(fn);
  return () => { handlers[key].delete(fn); };
}
export function emit<K extends keyof LinkEvents>(key: K, ...args: Parameters<LinkEvents[K]>): void {
  for (const fn of handlers[key]) (fn as (...a: Parameters<LinkEvents[K]>) => void)(...args);
}
