import horse from '../../assets/foes/lost-courier-horse-restored.webp';
import cups from '../../assets/foes/tankard-imp-blank.webp';
import imp from '../../assets/foes/tankard-imp-restored.webp';
import { AVATARS } from './art-list.ts';

/** 在地圖上變成可交談對象的失名者也沿用本來的樣子。 */
const COMPANIONS: Readonly<Record<string, string>> = {
  'lost-courier-horse-restored': horse, 'tankard-imp-blank': cups, 'tankard-imp-restored': imp,
};
export const avatarOf = (code: string): string | undefined => AVATARS[code] ?? COMPANIONS[code];
