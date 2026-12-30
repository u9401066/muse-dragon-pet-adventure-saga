/** 地圖只報腳邊的地點。按鈕、旅伴讓位、手札和開發面板共用這裡的判斷。 */
import { glimpses } from '../road/glimpses.ts';
import { observationState } from '../../engine/trigger.ts';
import type { SaveData } from '../../save/types.ts';
import { dragonBeside } from '../met.ts';
import { lookedAt, pageAt, realm, roadTraces } from '../realm.ts';
import type { Walk } from '../useWalk.ts';
import { currentFarmId, fieldId, fieldNote, type Note } from './field-notes.ts';

const prefix = lookedAt('field-'), farm = lookedAt('field-farm-');
function recorded(flag: string) {
  if (flag.startsWith(prefix)) return fieldNote(realm(), flag.slice(lookedAt('').length));
}

export function observations(flags: readonly string[]) {
  const found = new Map<string, Note>();
  for (const flag of flags) {
    const note = recorded(flag);
    if (note) found.set(note.id, note);
  }
  return [...found.values()];
}

/** 只在遇到舊式農田座標時換算，不在走路時展開整本手札。 */
export function newMark(id: string, flags: readonly string[]) {
  const flag = lookedAt(id);
  if (flags.includes(flag)) return;
  if (flag.startsWith(farm) && flags.some(f => f.startsWith(farm) && currentFarmId(f.slice(lookedAt('').length)) === id)) return;
  return flag;
}

export function resultsOf(note: Note) {
  if (!note.study) return [note.id];
  return [...new Set(note.study.choices.filter(c => !c.retry).map(c => c.record ?? note.id))];
}

export function inspectField(note: Note, flags: readonly string[]) {
  return observationState(resultsOf(note), id => !newMark(id, flags));
}

type Spot = Pick<Walk, 'where' | 'wayside' | 'place' | 'chasing'>;
export function roadTrigger({ where, wayside: id, place, chasing }: Spot, save: SaveData) {
  if (where !== 'kingdom' || !id) return null;
  if (place) return { kind: 'hidden', id, reason: '入口優先' } as const;
  const page = pageAt.get(id) ?? glimpses.get(id);
  if (chasing && (page || id.startsWith('field-'))) return { kind: 'hidden', id, reason: '躲避中' } as const;
  if (page) return { kind: 'read', id, label: page.action, reason: '可重讀的觀察牌' } as const;
  if (id.startsWith('field-')) {
    const note = fieldNote(realm(), fieldId(id, dragonBeside(save)));
    if (note) {
      const reason = inspectField(note, save.progress.flags);
      if (reason === '尚未記錄' || reason === '還有其他結果')
        return { kind: 'read', id: note.id, label: note.action, reason } as const;
      return { kind: 'hidden', id: note.id, reason } as const;
    }
  }
  const trace = roadTraces.find(t => t.id === id);
  return trace ? { kind: 'talk', id, trace, reason: '可再交談或查看' } as const :
    { kind: 'hidden', id, reason: '找不到對應內容' } as const;
}

export type RoadTrigger = ReturnType<typeof roadTrigger>;
