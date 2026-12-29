/**
 * 觸發：碰到一樣東西會演哪一段、一段走完該記到哪裡、鎮上的對手現在是什麼樣子。
 * 自己走過去、按「帶路」、從手札按「帶我去」，全部問這一個檔案，才不會同一件事演兩次（docs/trigger.md）。純函式，不碰畫面。
 */
import type { Quest, Zone, ZoneObject } from '../content/schema.ts';
import type { SaveData } from '../save/types.ts';
import { actOf, beatOf, onOffer, stateOf, stepOf, trackedOf } from './quest.ts';

type Progress = SaveData['progress'];
type Told = { beat: number; at: string | null; ending?: string | null | undefined };

/** 這個地方現在演得出來的事，先後就是優先順序：跟著的委託、主章、主線的下一幕、其他主線、答應過的、還沒答應的 */
export function momentsOf(quests: readonly Quest[], zone: Zone, p: Progress, zones: readonly Zone[]): { script: string; object: string }[] {
  const offer = onOffer(quests, p).filter((q) => q.zone === zone.id), goal = stepOf(zone.story, zone.beats, p);
  const followed = trackedOf(quests, p), act = actOf(quests, zone.id, p, zones), mains = offer.filter((q) => q.thread === 'main'), side = offer.filter((q) => q.thread !== 'main');
  const order = [...(followed?.zone === zone.id ? [followed] : []), zone, ...(act ? [act] : []), ...mains, ...side.filter((q) => stateOf(q, p) === 'taken'), ...side.filter((q) => stateOf(q, p) === 'open')];
  const seen = new Set<string>();
  return order.flatMap((m) => {
    const script = 'questId' in m ? m.questId : m.story, beat = 'questId' in m ? beatOf(m, p) : goal;
    if (!beat || seen.has(script) || ('questId' in m && !['open', 'taken'].includes(stateOf(m, p)))) return [];
    seen.add(script);
    return [{ script, object: beat.object }];
  });
}
/** 碰到這個物件時演哪一份劇本；沒有就是平常的對話 */
export const scriptAt = (quests: readonly Quest[], zone: Zone, object: string, p: Progress, zones: readonly Zone[]): string | undefined =>
  momentsOf(quests, zone, p, zones).find((m) => m.object === object)?.script;

/** 這份劇本還能不能從頭或從中間接著演。走完的只能重讀，或走「再走一次」 */
export const playable = (told: Told | undefined): boolean => !told?.ending;
/**
 * 進度只能留在這一段，或往前一段。晚到的、重複的「走完了」不會讓故事倒退，也不會跳過一段；
 * 整份走完以後，段數就不再動。
 */
export const mayMark = (told: Told | undefined, beat: number): boolean =>
  told?.ending ? beat === told.beat : beat === (told?.beat ?? 0) || beat === (told?.beat ?? 0) + 1;

/** 結局可以記嗎：走完又沒有重新翻開的那一份，再按一次「完成」不算數（連點兩下、晚到的第二筆） */
export const mayEnd = (told: (Told & { again?: unknown }) | undefined): boolean => playable(told) || !!told?.again || told?.at != null;

/** 名字已經找回來的對手：在地圖上打的、在故事裡打的都算，牠不會再擋路 */
export const calmedIn = (objects: readonly ZoneObject[], p: Pick<Progress, 'restored'>): string[] =>
  objects.flatMap((o) => (o.foe && p.restored.includes(o.foe) ? [o.id] : []));

/** 同一觀察可有幾種結果。答錯重試與中途離開都不算完成，還有新結果才讓路旁再次提示。 */
export function observationState(records: readonly string[], seen: (id: string) => boolean) {
  if (!records.length) return '沒有可記錄的結果';
  const done = records.filter(seen).length;
  return done === records.length ? '已記進手札' : done ? '還有其他結果' : '尚未記錄';
}
