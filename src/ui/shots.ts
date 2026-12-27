/** 插圖回顧：做完的事，照孩子走過的路，把看過的插圖一張一張排好（docs/quest-board.md） */
import { gentleText } from '../../assets/gentle/display.ts';
import type { StoryNode } from '../content/schema.ts';
import { called } from '../engine/names.ts';
import { retell } from '../engine/retell.ts';
import type { SaveData } from '../save/types.ts';
import { taleArt } from './art.ts';
import { scriptOf } from './content.ts';
import { memory } from './knight.ts';

export interface Shot { key: string; /** 哪一件事 */ id: string; src: string; /** 圖出現的時候，書上寫的那一句 */ words: string }
const MOST = 64;
const said = (n: StoryNode): string => (n.type === 'narration' || n.type === 'line' ? n.text : n.type === 'tale' || n.type === 'ending' ? n.title : n.type === 'choice' ? n.prompt : '');
/** 只取開頭完整的幾句。要填孩子名字的句子不放，免得把記號印出來 */
export function lead(text: string): string {
  if (text.includes('{')) return '';
  let out = '';
  for (const s of text.replace(/\s*\n+\s*/g, '').match(/[^。！？]+[。！？]*[」』]*/g) ?? []) { if (out && out.length + s.length > MOST) break; out += s; }
  return out;
}

export function shotsOf(ids: readonly string[], story: SaveData['progress']['story']): Shot[] {
  return ids.flatMap((id) => {
    const seen = new Set<string>();
    return retell(scriptOf(id), story[id]).flatMap(({ id: node, node: n }): Shot[] => {
      const src = taleArt(id, node);
      if (!src || seen.has(src)) return [];
      seen.add(src);
      return [{ key: `${id}/${node}`, id, src, words: gentleText(lead(called(said(n), memory.dragon))) }];
    });
  });
}
