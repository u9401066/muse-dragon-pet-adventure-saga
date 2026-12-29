/** 世界事件只協調誰先開口。地形、對話選句、隨機遇敵和發獎仍由原本的規則負責。 */
import { flagOf, type Crossing } from '../content/crossings.ts';
import type { SaveData } from '../save/types.ts';
import { absent } from './company.ts';
import { fought } from './first.ts';

type Where = 'title' | 'zone' | 'kingdom';
export function priority(where: Where, covered: boolean, waiting: boolean, unread: boolean, turn: boolean) {
  if (where === 'title') return '封面';
  if (covered) return '已有畫面';
  if (waiting) return '等候載入';
  if (unread) return '章節開場';
  if (turn) return '升年級';
  return '自由走動';
}

export function bridgeState(b: Crossing, save: SaveData) {
  if (save.progress.flags.includes(flagOf(b))) return '已喚名';
  if (!save.progress.restored.length || save.dragon.stage === 'egg') return '教學期間暫時通行';
  if (absent('dragon', save.progress)) return '小龍休養中暫時通行';
  return '需要喚名';
}

/** 沿用野外原有的初戰與休戰規則。休戰期間仍可主動接近。 */
export function encounterState(save: SaveData, resting: boolean, today: boolean) {
  if (!save.settings.encounters) return '已關閉';
  if (save.dragon.stage === 'egg' || resting) return '小龍不在';
  if (!fought(save)) return '等待教學戰';
  if (today && save.daily.wild.calm) return '只接受主動接近';
  return '依地點和移動判斷';
}

export function companionState(turn: ReturnType<typeof priority>, blocked: boolean, early: boolean, focus: boolean) {
  if (turn !== '自由走動') return turn;
  if (blocked) return '提示優先';
  if (early) return '開場教學';
  if (focus) return '附近事件優先';
  return '等待合適的時機';
}

/** React 還沒切換畫面前，橋頭和遇敵可能在同一次移動同時送到。每次開書獨立，沒有全域鎖。 */
export class WorldEvents {
  private claimed: 'bridge' | 'meet' | 'ferry' | null = null;
  private turn: ReturnType<typeof priority> = '封面';
  private where: Where = 'title';
  last = '';
  get state() { return this.turn; }
  sync(where: Where, turn: ReturnType<typeof priority>) {
    if (where === 'title' || where !== this.where) this.last = '';
    this.where = where;
    this.turn = turn;
    this.claimed = null;
  }
  bridge(b: Crossing, save: SaveData) {
    const state = bridgeState(b, save);
    if (this.where === 'title') return 'hold';
    if (state !== '需要喚名') {
      this.last = flagOf(b) + '　' + state;
      return 'pass';
    }
    if (this.turn !== '自由走動' || this.claimed) return 'hold';
    this.claimed = 'bridge';
    this.last = flagOf(b) + '　' + state;
    return 'ask';
  }
  ferry(destination: string) {
    if (this.where !== 'kingdom' || this.turn !== '自由走動' || this.claimed) return false;
    this.claimed = 'ferry';
    this.last = '搭船前往' + destination;
    return true;
  }
  meet(id: string) {
    if (this.claimed === 'meet') return 'duplicate';
    if (this.where !== 'kingdom' || this.turn !== '自由走動' || this.claimed) return 'leave';
    this.claimed = 'meet';
    this.last = '遇敵　' + id;
    return 'fight';
  }
}
