import { inherits } from '../../../battle/worn/templates.ts';
import hat0 from './ask-way-cap.webp';
import hat1 from './barrel-hoop-helm.webp';
import hat2 from './bread-tin-helm.webp';
import hat3 from './clanging-helm.webp';
import hat4 from './lanolin-felt-helm.webp';
import hat5 from './las-pot-helm.webp';
import hat6 from './look-back-helm.webp';
import hat7 from './map-scholar-cap.webp';
import hat8 from './night-market-cap.webp';
import hat9 from './red-vane-helm.webp';
import hat10 from './snow-rim-helm.webp';
import hat11 from './snowpass-helm.webp';
import hat12 from './threshing-hat.webp';
import hat13 from './tunnel-leather-helm.webp';
import queue from './queue-helm.webp';

/** 左半是正面，右半是背面。側面沿用戰鬥圖。只讀身上這頂。 */
const pairs: Readonly<Partial<Record<string,string>>> = {
  'ask-way-cap': hat0,
  'barrel-hoop-helm': hat1,
  'bread-tin-helm': hat2,
  'clanging-helm': hat3,
  'lanolin-felt-helm': hat4,
  'las-pot-helm': hat5,
  'look-back-helm': hat6,
  'map-scholar-cap': hat7,
  'night-market-cap': hat8,
  'red-vane-helm': hat9,
  'snow-rim-helm': hat10,
  'snowpass-helm': hat11,
  'threshing-hat': hat12,
  'tunnel-leather-helm': hat13,
  'queue-helm': queue,
};
export const hatPair = (id: string) => pairs[id] ?? pairs[inherits(id) ?? ''];
