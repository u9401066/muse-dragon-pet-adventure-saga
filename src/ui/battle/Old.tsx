/** 真名空格裡的古字。安心顯示時維持空白 */
import { gentle } from '../../../assets/gentle/mode.ts';
import type { Foe } from '../../content/schema.ts';
import { oldGlyph } from './script.ts';

export function Old({ foe, char, at }: { foe: Pick<Foe, 'id' | 'kind'>; char: string; at: number }) {
  const g = gentle() ? undefined : oldGlyph(foe, char, at);
  return g ? <span className={`old ${g.script}`} aria-hidden="true">{g.text}</span> : null;
}
