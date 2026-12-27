/**
 * 檢查面板的資料：網址加上 ?debug=1 才會下載這一包（main.tsx）。
 * 只留在畫面上，不存檔、不上傳；孩子和小龍的名字會先換掉（docs/audit-assets.md）。
 */
import { media } from '../../assets/runtime/media.ts';
import type { frameSummary } from '../../assets/runtime/monitor.ts';
import { TILE } from '../engine/map.ts';
import type { Play } from './usePlay.ts';
import { STAMP } from './version.ts';

const MOST = 12;
/** 同一件事只記一次，最近發生的放最後 */
const keep = (list: Set<string>, text: string): void => { list.delete(text); list.add(text); if (list.size > 40) list.delete(list.values().next().value!); };
export const missing = new Set<string>(), errors = new Set<string>();

/** 網址只留檔名：網域、資料夾和 ? 後面的都拿掉 */
export const plain = (text: string): string => text.replace(/data:[\w/+-]+;base64,[\w+/=]+/g, '內嵌圖').replace(/(?:https?|blob|file):[^\s'")]+/g, (u) => u.split(/[?#]/)[0]!.split('/').slice(-2).join('/'));
/** 把孩子取的名字換掉。短的名字可能包在長的裡面，先換長的 */
export const hide = (text: string, names: readonly string[]): string => [...new Set(names)].filter(Boolean).sort((a, b) => b.length - a.length).reduce((t, n) => t.replaceAll(n, '＿'), text);

/** 錯誤只取訊息；物件可能帶著存檔內容，不記 */
export const wordsOf = (args: readonly unknown[]): string => plain(args.map((a) => (a instanceof Error ? `${a.name}: ${a.message}` : typeof a === 'string' ? a : '')).filter(Boolean).join(' ')).slice(0, 200);
/** 開始記錄。要在遊戲畫出來以前叫一次 */
export function record(): void {
  window.addEventListener('error', (e) => {
    const t = e.target;
    if (t instanceof HTMLImageElement) keep(missing, `圖 ${plain(t.currentSrc || t.src)}`);
    else keep(errors, `${wordsOf([e.error ?? e.message])}（${plain(e.filename || '')}:${e.lineno}:${e.colno}）`);
  }, true);
  window.addEventListener('unhandledrejection', (e) => keep(errors, wordsOf([e.reason]) || '沒有接住的錯誤'));
  for (const level of ['error', 'warn'] as const) {
    const old = console[level].bind(console);
    console[level] = (...args: unknown[]) => { const text = wordsOf(args); if (text) keep(errors, text); old(...args); };
  }
  const get = window.fetch.bind(window);
  const watched = async (...[input, init]: Parameters<typeof fetch>): Promise<Response> => {
    const name = plain(new URL(input instanceof Request ? input.url : input, location.href).href);
    try {
      const r = await get(input, init);
      if (!r.ok) keep(missing, `檔案 ${name}（${r.status}）`);
      return r;
    } catch (e) { if (!init?.signal?.aborted) keep(missing, `檔案 ${name}（連不上）`); throw e; }
  };
  window.fetch = Object.assign(watched, window.fetch);
}

interface Textures { exists(key: string): boolean; get(key: string): unknown }
const watched = new WeakSet<object>();
/** 地圖上叫了卻沒有的圖，Phaser 會畫成黑框；在這裡記下是哪一張 */
export function watchTextures(t: Textures): void {
  if (watched.has(t)) return;
  watched.add(t);
  const get = t.get.bind(t);
  t.get = (key) => { if (typeof key === 'string' && key && !key.startsWith('__') && !t.exists(key)) keep(missing, `地圖 ${key}（黑框）`); return get(key); };
}
let waiting = new Set<string>();
/** 對話裡只剩第一個字的臉。圖可能還在路上，連續兩次都這樣才算 */
function watchFaces(): void {
  const now = new Set([...document.querySelectorAll('.face:not(:has(img)), .portrait:not(:has(img))')].map((e) => e.getAttribute('aria-label') ?? '').filter(Boolean));
  for (const name of now) if (waiting.has(name)) keep(missing, `人像 ${name}（只顯示第一個字）`);
  waiting = now;
}

/** 畫面上的一行：標題與內容 */
export type Line = readonly [label: string, text: string];
export const NONE = '沒有';
const recent = (list: ReadonlySet<string>): string => { const all = [...list]; return all.length ? `${all.slice(-MOST).join('\n')}${all.length > MOST ? `\n……前面還有 ${all.length - MOST} 件` : ''}` : NONE; };
/** 這臺裝置上每一本書裡，孩子取的名字 */
const namesIn = (play: Play | null): string[] => [play?.shelf.save, ...(play?.shelf.slots ?? []).map((s) => (s && 'save' in s ? s.save : null))].flatMap((s) => (s ? [s.player.name, s.dragon.name] : []));

/** 目前人在哪裡、演到哪一格、圖下載得怎麼樣 */
export function look(play: Play | null): Line[] {
  const out: Line[] = [['版本', STAMP], ['螢幕', `${innerWidth}×${innerHeight}（${devicePixelRatio} 倍）`]];
  if (play) {
    const { walk, overlay: o, shelf, aims, notice } = play, { where, zone, world } = walk, story = shelf.book.current?.save.progress.story ?? {};
    if (world) watchTextures(world.zoneScene.textures);
    watchFaces();
    const spot = where === 'zone' && world?.zoneScene.scene.isActive() ? world.zoneScene : null, [x, y] = spot?.where ?? [0, 0];
    out.push(['地圖', where === 'title' ? '封面' : where === 'kingdom' ? `大地圖 [${walk.at.current.map(Math.round).join(',')}]` : `${zone.id} ${zone.name}${spot ? ` [${Math.floor(x / TILE)},${Math.floor(y / TILE)}]${spot.indoors ? '（在室內，這是門口）' : ''}` : ''}`]);
    const at = (script: string, from?: string) => `${script} 的 ${story[script]?.at ?? from ?? '開頭'}`;
    if (o) out.push(['畫面', o.kind === 'story' ? `劇情 ${at(o.script, o.at)}` : o.kind === 'talk' || o.kind === 'ask' ? `閒聊 ${o.o.id}` : o.kind === 'battle' ? `戰鬥 ${o.foe.id}` : o.kind === 'panel' ? `面板 ${o.tab}` : o.kind]);
    if (shelf.save && where !== 'title') {
      const mine = aims?.following ? aims.following.questId : aims?.goal ? zone.story : '';
      out.push(['任務', mine ? `${at(mine)}（第 ${(story[mine]?.beat ?? 0) + 1} 段）${aims?.aim ? `，下一步 ${aims.aim.object}` : ''}` : `這裡沒有要做的事${aims?.heading ? `，下一站 ${aims.heading.id}` : ''}`]);
    }
    if (walk.near && !o) out.push(['手邊', walk.near.id]);
    if (notice.wait) out.push(['正在等', notice.wait.why ? plain(notice.wait.why) : '下載中']);
    if (walk.failed || walk.lost) out.push(['地圖引擎', walk.failed ? '沒有啟動' : '繪圖資源被收走']);
  }
  const m = media.snapshot(), f = (window as Window & { museFrameStats?: () => ReturnType<typeof frameSummary> }).museFrameStats?.();
  out.push(['圖包', m.downloads ? `下載 ${m.downloads}、失敗 ${m.failures}、包裡少圖 ${m.missing}、還在等 ${m.pending}` : '網站版，圖一張一張下載']);
  if (f?.samples) out.push(['畫格', `每秒約 ${play?.walk.fps ?? 0} 格，慢的 ${f.p95ms} 毫秒，最慢 ${f.worstMs} 毫秒，卡頓 ${f.over50ms}／${f.samples}`]);
  out.push(['缺圖', recent(missing)], ['錯誤', recent(errors)]);
  const names = namesIn(play);
  return out.map(([label, text]) => [label, hide(text, names)] as const);
}

/** 複製出去的文字 */
export const reportOf = (lines: readonly Line[], now = new Date()): string =>
  [`【遊戲回報】${now.toLocaleString('zh-TW', { hour12: false })}`, ...lines.map(([label, text]) => (text.includes('\n') ? `${label}：\n${text.replace(/^/gm, '  ')}` : `${label}：${text}`)), '哪裡怪：'].join('\n');
