/** 小地圖補件，與主線人物、地面及建築分開登記。對照見 c3-extra.md。 */
import type { Sheet } from '../../src/ui/world/props.ts';
import bin from './prop-bin.webp';
import wall from './prop-stone-wall.webp';
import tree from './prop-dead-tree.webp';
import boat from './prop-boat-hull.webp';
import net from './prop-net.webp';
import fishrack from './prop-fishrack.webp';
import anchor from './prop-anchor.webp';
import shelf from './in-shelf-jars.webp';
import table from './in-table-bread.webp';
import candles from './in-candles.webp';
import tally from './in-tally.webp';
import spindle from './in-spindle.webp';
import brushes from './in-brushes.webp';
import measure from './in-measure-box.webp';

export const extraSheets = {
  bin: { url: bin },
  'stone-wall': { url: wall },
  'dead-tree': { url: tree },
  'boat-hull': { url: boat },
  net: { url: net },
  fishrack: { url: fishrack },
  anchor: { url: anchor },
  shelf: { url: shelf },
  'table-bread': { url: table, fire: [-30, 53, 90] },
  candles: { url: candles, fire: [0, 64, 130] },
  tally: { url: tally },
  spindle: { url: spindle },
  brushes: { url: brushes },
  'measure-box': { url: measure },
} satisfies Record<string, Sheet>;
