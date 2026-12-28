import beam from './beam.webp';
import type { Sheet } from '../../../../src/ui/world/props.ts';
import round from './round.webp';
import stool from './stool.webp';
import cover from './cover.webp';
import indigo from './indigo.webp';
import ladder from './ladder.webp';
import pair from './pair.webp';
import chart from './chart.webp';
import shutter from './window.webp';

// 櫃子的輪廓藏在布下。圓桌的五張大椅隨桌，另外一張小凳才可互動。
export const props: Record<string, Sheet> = {
  'round-table': { url:round, scale:.31, foot:.976 },
  'small-stool': { url:stool, scale:.21, foot:.961 },
  'question-stool': { url:stool, scale:.21, foot:.961 },
  'high-chair': { url:cover, scale:.27, foot:.975 },
  'stall-cloth': { url:indigo, scale:.32, foot:.974 },
  'old-beam': { url:beam, scale:.345, foot:.97 },
  'mine-rope': { url:ladder, scale:.26, foot:.967 },
  'fourteen-boots': { url:pair, scale:.26, foot:.96 },
  'floor-map': { url:chart, scale:.36, foot:.958 },
  'watch-window': { url:shutter, scale:.27, foot:.94 },
};
