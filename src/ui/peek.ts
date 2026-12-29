/**
 * 檢查面板的資料：網址加上 ?debug=1 才會下載這一包（main.tsx）。
 * 只留在畫面上，不存檔、不上傳；孩子和小龍的名字會先換掉（docs/audit-assets.md）。
 */
import { backTarget } from './back.ts';
import { media } from '../../assets/runtime/media.ts';
import type { frameSummary } from '../../assets/runtime/monitor.ts';
import { roadTrigger } from './nature/observations.ts';
import { momentsOf } from '../engine/trigger.ts';
import { quests, zones } from './content.ts';
import { TILE } from '../engine/map.ts';
import { gauge } from './gauge.ts';
import { hide, mishapLines, namesIn, plain, wordsOf } from './mishaps.ts';
import type { Play } from './usePlay.ts';
import { STAMP } from './version.ts';

const MOST = 12;
/** 同一件事只記一次，最近發生的放最後 */
const keep = (list: Set<string>, text: string): void => { list.delete(text); list.add(text); if (list.size > 40) list.delete(list.values().next().value!); };
export const missing = new Set<string>(), errors = new Set<string>();

export { hide, plain, wordsOf };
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
const names = (play: Play | null): string[] => namesIn([play?.shelf.save, ...(play?.shelf.slots ?? []).map((s) => (s && 'save' in s ? s.save : null))]);

/** 目前人在哪裡、演到哪一格、圖下載得怎麼樣 */
export function look(play: Play | null): Line[] {
  const out: Line[] = [['版本', STAMP], ['螢幕', `${innerWidth}×${innerHeight}（${devicePixelRatio} 倍）`]];
  const target = backTarget(document);
  out.push(['返回', !target ? '沒有登記' : target.dataset.back === 'hold' ? '暫停返回' : target.dataset.back === 'detail' ? '收起詞義' : target.closest('[aria-modal="true"]') ? '對話框' : '上一層']);
  if (play) {
    const { walk, overlay: o, shelf, aims, notice } = play, { where, zone, world } = walk, story = shelf.book.current?.save.progress.story ?? {};
    if (world) watchTextures(world.zoneScene.textures);
    watchFaces();
    const spot = where === 'zone' && world?.zoneScene.scene.isActive() ? world.zoneScene : null, [x, y] = spot?.where ?? [0, 0];
    out.push(['地圖', where === 'title' ? '封面' : where === 'kingdom' ? `大地圖 [${walk.at.current.map(Math.round).join(',')}]` : `${zone.id} ${zone.name}${spot ? ` [${Math.floor(x / TILE)},${Math.floor(y / TILE)}]${spot.indoors ? '（在室內，這是門口）' : ''}` : ''}`]);
    const at = (script: string, from?: string) => `${script} 的 ${story[script]?.at ?? from ?? '開頭'}`;
    if (o) out.push(['畫面', o.kind === 'story' ? `劇情 ${at(o.script, o.at)}` : o.kind === 'talk' || o.kind === 'ask' ? `閒聊 ${o.o.id}` : o.kind === 'battle' ? `戰鬥 ${o.foe.id}` : o.kind === 'panel' ? `面板 ${o.tab}` : o.kind]);
    if (shelf.save && where !== 'title') {
      const events = play.events;
      if (events) {
        out.push(['世界事件', events.state + (events.last ? '　上一次 ' + events.last : '')]);
        out.push(['旅伴對話', shelf.save.settings.talk === 'off' ? '已關閉' : play.companion]);
        if (where === 'kingdom') out.push(['遇敵條件', walk.wild.current?.inspect() ?? '尚未備妥']);
      }
      const trigger = roadTrigger(walk, shelf.save);
      if (trigger) out.push(['路旁觸發', trigger.id + '　' + trigger.reason +
        (trigger.kind === 'hidden' ? '（不提示）' : events && !events.available ? '（' + events.state + '，暫不提示）' : '（可互動）')]);
      if (where === 'zone' && walk.near && !o) {
        const scripts = momentsOf(quests, zone, shelf.save.progress, zones).filter(m => m.object === walk.near!.id);
        out.push(['劇情觸發', walk.guiding ? '帶路中，暫不提示' : scripts.length ? scripts.map(m => at(m.script)).join(' → ') : '這個物件目前沒有待演的劇情']);
      }
      const mine = aims?.following ? aims.following.questId : aims?.goal ? zone.story : '';
      out.push(['任務', mine ? `${at(mine)}（第 ${(story[mine]?.beat ?? 0) + 1} 段）${aims?.aim ? `，下一步 ${aims.aim.object}` : ''}` : `這裡沒有要做的事${aims?.heading ? `，下一站 ${aims.heading.id}` : ''}`]);
    }
    if (walk.near && !o) out.push(['手邊', walk.near.id]);
    if (notice.wait) out.push(['正在等', notice.wait.why ? plain(notice.wait.why) : '下載中']);
    if (walk.failed || walk.lost) out.push(['地圖引擎', walk.failed === 'boot' ? '沒有啟動' : walk.failed ? '那一包沒有送到' : '繪圖資源被收走']);
  }
  const m = media.snapshot(), f = (window as Window & { museFrameStats?: () => ReturnType<typeof frameSummary> }).museFrameStats?.();
  out.push(['圖包', m.downloads ? `下載 ${m.downloads}、失敗 ${m.failures}、包裡少圖 ${m.missing}、還在等 ${m.pending}` : '網站版，圖一張一張下載']);
  out.push(['FPS', gauge.fps ? String(gauge.fps) : '還沒量到']);
  if (f?.samples) out.push(['畫格', `慢的 ${f.p95ms} 毫秒，最慢 ${f.worstMs} 毫秒，卡頓 ${f.over50ms}／${f.samples}`]);
  out.push(['缺圖', recent(missing)], ['錯誤', recent(errors)], ['之前的錯', mishapLines() || NONE]);
  const mine = names(play);
  return out.map(([label, text]) => [label, hide(text, mine)] as const);
}

/** 複製出去的文字 */
export const reportOf = (lines: readonly Line[], now = new Date()): string =>
  [`【遊戲回報】${now.toLocaleString('zh-TW', { hour12: false })}`, ...lines.map(([label, text]) => (text.includes('\n') ? `${label}：\n${text.replace(/^/gm, '  ')}` : `${label}：${text}`)), '哪裡怪：'].join('\n');
