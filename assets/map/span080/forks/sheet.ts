/** 0.8.0 定案路口與小站。更新時以 docs/roads080/crossings.json 和同批路線重驗擺位。 */
import { SCALE, type Pt } from '../../../../src/engine/realm.ts';
import cloudSpire from './cloud-spire.webp';
import ridge from './ridge.webp';
import windBank from './wind-bank.webp';
import coldBrook from './cold-brook.webp';
import farJetty from './far-jetty.webp';
import wheat from './wheat.webp';
import saltPans from './salt-pans.webp';
import sluice from './sluice.webp';
import windbreak from './windbreak.webp';
import blackReef from './black-reef.webp';
import marbleStream from './marble-stream.webp';
import gravelBar from './gravel-bar.webp';
import marsh from './marsh.webp';

export const forkFiles080: Readonly<Record<string, string>> = {
  'fork080-cloud-spire': cloudSpire,
  'fork080-ridge': ridge,
  'fork080-wind-bank': windBank,
  'fork080-cold-brook': coldBrook,
  'fork080-far-jetty': farJetty,
  'fork080-wheat': wheat,
  'fork080-salt-pans': saltPans,
  'fork080-sluice': sluice,
  'fork080-windbreak': windbreak,
  'fork080-black-reef': blackReef,
  'fork080-marble-stream': marbleStream,
  'fork080-gravel-bar': gravelBar,
  'fork080-marsh': marsh,
};

// 圖底中點相對 at 的世界像素偏移與顯示寬度。支路從 mouth 到 at，兩點都不能跟著圖移動。
type Frame = readonly [dx: number, dy: number, width: number];
export interface Fork080 {
  id: string;
  key: string;
  road: string;
  at: Pt;
  art: Frame;
  /** 只有路口故事有這三欄。region 和 fork 從零算起。 */
  region?: number;
  fork?: number;
  mouth?: Pt;
  /** 主景後方的補圖。和 art 共用同一個基準點。 */
  backdrop?: { key: string; art: Frame };
}

export const forks080: readonly Fork080[] = [
  { id: 'w3-uphill-water', key: 'r1-01', road: 'mines', region: 0, fork: 0, mouth: [545.9,594.6], at: [540.8,597.8], art: [-96,-56,168] },
  { id: 'w3-names-under-bridge', key: 'r1-02', road: 'mines', region: 0, fork: 1, mouth: [516,579.3], at: [517.9,573.6], art: [0,-56,168] },
  { id: 'w3-extra-bowl', key: 'r1-03', road: 'mines', region: 0, fork: 2, mouth: [472.8,554.1], at: [475.7,548.9], art: [0,-56,168] },
  { id: 'w5-shells-on-the-ridge', key: 'r1-04', road: 'pass-west', region: 0, fork: 3, mouth: [466.6,515.2], at: [470.1,520.1], art: [96,-56,168], backdrop: { key: 'fork080-cloud-spire', art: [117,-148,221] } },
  { id: 'w3-red-rope-in-fog', key: 'r1-05', road: 'pass-west', region: 0, fork: 4, mouth: [520.6,490.2], at: [518.8,484.4], art: [0,-56,168] },
  { id: 'w5-empty-fold', key: 'r1-06', road: 'pass-west', region: 0, fork: 5, mouth: [587.9,471.5], at: [587.1,477.4], art: [-128,-56,168] },
  { id: 'w5-tracks-going-in', key: 'r1-07', road: 'pass-east-2', region: 0, fork: 6, mouth: [641.4,448.9], at: [638.4,443.7], art: [0,-56,168] },
  { id: 'w5-both-shorter', key: 'r1-08', road: 'haul-road-2', region: 0, fork: 7, mouth: [634.5,395.2], at: [628.8,399], art: [-96,-56,168] },
  { id: 'w3-rain-on-the-other-side', key: 'r1-09', road: 'haul-road-2', region: 0, fork: 8, mouth: [616.1,358.6], at: [621.5,361.2], art: [72,-56,168], backdrop: { key: 'fork080-ridge', art: [32,-140,306] } },
  { id: 'w5-three-names-one-peak', key: 'r1-10', road: 'tower-hill', region: 0, fork: 9, mouth: [581.4,329.4], at: [585.4,325], art: [0,-56,168] },
  { id: 'w3-roots-at-the-door', key: 'r2-01', road: 'inn-west-1', region: 1, fork: 0, mouth: [418.9,760.2], at: [417.3,766], art: [-112,-56,168] },
  { id: 'w3-dots-on-the-window', key: 'r2-02', road: 'inn-west-1', region: 1, fork: 1, mouth: [383.5,743.8], at: [388.7,740.9], art: [0,-56,168] },
  { id: 'w3-sir-log', key: 'r2-03', road: 'inn-west-1', region: 1, fork: 2, mouth: [358.5,710.7], at: [353.9,714.6], art: [-96,-56,168] },
  { id: 'w5-blue-comes-late', key: 'r2-04', road: 'paper-library', region: 1, fork: 3, mouth: [330.1,698.1], at: [325.1,694.8], art: [0,-56,168] },
  { id: 'w5-the-box-that-smells', key: 'r2-05', road: 'paper-library', region: 1, fork: 4, mouth: [307.5,734], at: [302.6,730.5], art: [0,-56,168] },
  { id: 'w3-umbrella-older-than-kings', key: 'r2-06', road: 'paper-library', region: 1, fork: 5, mouth: [278.2,766.2], at: [274.1,762.7], art: [0,-56,168] },
  { id: 'w5-bitten-tea', key: 'r2-07', road: 'paper-library', region: 1, fork: 6, mouth: [242.7,794.9], at: [239.4,789.9], art: [0,-56,168] },
  { id: 'w5-four-coats', key: 'r2-08', road: 'library-tower', region: 1, fork: 7, mouth: [205.1,813.3], at: [208.4,818.4], art: [96,-56,168] },
  { id: 'w3-paper-from-bark', key: 'r2-09', road: 'library-tower', region: 1, fork: 8, mouth: [168.5,840.4], at: [173.8,843.1], art: [72,-56,168] },
  { id: 'w5-the-little-tower-of-words', key: 'r2-10', road: 'library-tower', region: 1, fork: 9, mouth: [165,853.9], at: [170.8,855.5], art: [48,-56,168] },
  { id: 'w3-hired-the-wind', key: 'r3-01', road: 'watch-climb', region: 2, fork: 0, mouth: [790.5,676.8], at: [787.6,671.5], art: [0,-56,168] },
  { id: 'w5-no-mason-was-here', key: 'r3-02', road: 'watch-climb', region: 2, fork: 1, mouth: [820.1,648], at: [824.4,652.1], art: [96,-56,168] },
  { id: 'w3-walking-pinecone', key: 'r3-03', road: 'cloud-road-3', region: 2, fork: 2, mouth: [850.3,620], at: [847.3,614.8], art: [0,-56,168] },
  { id: 'w3-the-lake-that-goes-away', key: 'r3-04', road: 'pasture-cliff', region: 2, fork: 3, mouth: [889.4,599.8], at: [889.8,605.8], art: [128,-56,168] },
  { id: 'w5-letters-in-the-grass', key: 'r3-05', road: 'pasture-cliff', region: 2, fork: 4, mouth: [900,599.8], at: [900.5,593.8], art: [0,-56,168] },
  { id: 'w5-people-who-lean', key: 'r3-06', road: 'pasture-cliff', region: 2, fork: 5, mouth: [910,600.4], at: [909.8,606.4], art: [-128,-56,168], backdrop: { key: 'fork080-wind-bank', art: [116,-101,150] } },
  { id: 'w3-left-by-the-ice', key: 'r3-07', road: 'pasture-cliff', region: 2, fork: 6, mouth: [979.5,591], at: [977.8,596.7], art: [-112,-56,168], backdrop: { key: 'fork080-cold-brook', art: [-157,58,190] } },
  { id: 'w5-borrowed-road', key: 'r3-08', road: 'cliff-star-2', region: 2, fork: 7, mouth: [1018.5,532.4], at: [1024.5,532.9], art: [0,-56,168] },
  { id: 'w5-a-word-to-stop-the-wind', key: 'r3-09', road: 'cliff-star-2', region: 2, fork: 8, mouth: [1018.3,503.5], at: [1024.2,502.5], art: [0,-56,168] },
  { id: 'w3-two-honest-bells', key: 'r3-10', road: 'cliff-star-2', region: 2, fork: 9, mouth: [1011.3,458.6], at: [1005.4,457.7], art: [0,-56,168] },
  { id: 'w3-river-that-carries', key: 'r4-01', road: 'post-ferry', region: 3, fork: 0, mouth: [820,852.5], at: [816.3,857.2], art: [-96,-56,168] },
  { id: 'w3-village-with-two-stories', key: 'r4-02', road: 'post-ferry', region: 3, fork: 1, mouth: [837.6,872.6], at: [831.7,873.9], art: [-48,-56,168] },
  { id: 'w3-last-on-the-ferry', key: 'r4-03', road: 'post-ferry', region: 3, fork: 2, mouth: [842.1,881.4], at: [846.9,877.8], art: [0,-56,168], backdrop: { key: 'fork080-far-jetty', art: [84,-68,360] } },
  { id: 'w5-the-sea-moved-out', key: 'r4-04', road: 'dry-road-1', region: 3, fork: 3, mouth: [646.8,1100.4], at: [640,1090], art: [0,-56,168], backdrop: { key: 'fork080-wheat', art: [-10,-64,290] } },
  { id: 'w3-broken-tiles-white-salt', key: 'r4-05', road: 'shore-1', region: 3, fork: 4, mouth: [697.6,1146.1], at: [700,1145], art: [0,-56,168], backdrop: { key: 'fork080-salt-pans', art: [94,-78,215] } },
  { id: 'w5-after-the-big-wind', key: 'r4-06', road: 'pass-bridge', region: 3, fork: 5, mouth: [869.2,1030.2], at: [875.5,1031.5], art: [-35,-54,124] },
  { id: 'w3-well-that-bites', key: 'r4-07', road: 'pass-bridge', region: 3, fork: 6, mouth: [877.3,1052.8], at: [873.5,1051.2], art: [0,-56,168] },
  { id: 'w5-no-name-on-the-stone', key: 'r4-08', road: 'bridge-mill', region: 3, fork: 7, mouth: [913.9,1121.6], at: [919.9,1121.2], art: [0,-56,168], backdrop: { key: 'fork080-sluice', art: [-24,-45,275] } },
  { id: 'w5-numbered-villages', key: 'r4-09', road: 'long-bend', region: 3, fork: 8, mouth: [996.8,1151.2], at: [991.1,1149.1], art: [0,-56,168] },
  { id: 'w5-whose-fault-was-the-bridge', key: 'r4-10', road: 'long-bend', region: 3, fork: 9, mouth: [994.4,1161.5], at: [1000.4,1162.4], art: [0,-56,168] },
  { id: 'w3-a-rope-please', key: 'r5-01', road: 'west-coast-1', region: 4, fork: 0, mouth: [578.2,1137.5], at: [578.2,1139.1], art: [134,32,87] },
  { id: 'w5-heart-shaped-wall', key: 'r5-02', road: 'west-coast-1', region: 4, fork: 1, mouth: [538.3,1170.2], at: [540.1,1172], art: [126,54,133] },
  { id: 'w3-three-bowls', key: 'r5-03', road: 'west-coast-1', region: 4, fork: 2, mouth: [493.8,1201], at: [494.9,1203.3], art: [71,-35,102] },
  { id: 'w3-house-to-let', key: 'r5-04', road: 'west-coast-2', region: 4, fork: 3, mouth: [465.3,1244.8], at: [466.4,1247.1], art: [-105,23,97] },
  { id: 'w5-counting-in-the-fog', key: 'r5-05', road: 'west-coast-2', region: 4, fork: 4, mouth: [413.3,1264.1], at: [413.8,1265.6], art: [104,7,99] },
  { id: 'w3-fish-that-keeps-its-word', key: 'r5-06', road: 'west-coast-2', region: 4, fork: 5, mouth: [367.4,1275.4], at: [367.2,1277], art: [-96,131,156] },
  { id: 'w5-measuring-the-queen', key: 'r5-07', road: 'west-coast-2', region: 4, fork: 6, mouth: [323,1260.5], at: [323,1258], art: [0,-56,168] },
  { id: 'w5-before-the-bell', key: 'r5-08', road: 'west-coast-2', region: 4, fork: 7, mouth: [288.6,1259.8], at: [286.3,1261], art: [71,130,113] },
  { id: 'w3-full-moon-crossing', key: 'r5-09', road: 'west-coast-2', region: 4, fork: 8, mouth: [271.1,1228.7], at: [272.7,1226.8], art: [0,-56,168], backdrop: { key: 'fork080-windbreak', art: [-32,-103,280] } },
  { id: 'w5-lamp-owed', key: 'r5-10', road: 'west-coast-2', region: 4, fork: 9, mouth: [263.3,1212.7], at: [262.3,1212.5], art: [-138,-57,152], backdrop: { key: 'fork080-black-reef', art: [-138,10,217] } },
  { id: 'thousand-steps', key: 'st-thousand-steps', road: 'mines', at: [541.3,586.8], art: [0,-80,305] },
  { id: 'switchback', key: 'st-switchback', road: 'mines', at: [485.6,562.5], art: [224,-112,422] },
  { id: 'smoking-vale', key: 'st-smoking-vale', road: 'pass-west', at: [491.9,502.7], art: [0,-80,256] },
  { id: 'swaying-bridge', key: 'st-swaying-bridge', road: 'pass-west', at: [555.1,478.8], art: [-64,-128,271] },
  { id: 'seashell-pass', key: 'st-seashell-pass', road: 'pass-west', at: [615.2,462.4], art: [-144,-112,256] },
  { id: 'cloud-sea-hut', key: 'st-cloud-sea-hut', road: 'haul-road-2', at: [625.7,383.6], art: [-192,80,256] },
  { id: 'flower-carts', key: 'st-flower-carts', road: 'inn-west-1', at: [392.9,755.1], art: [112,-112,179] },
  { id: 'jelly-well', key: 'st-jelly-well', road: 'inn-west-1', at: [376.1,729.7], art: [144,-80,211] },
  { id: 'green-bamboo', key: 'st-green-bamboo', road: 'paper-library', at: [319.4,715.9], art: [-144,-80,202] },
  { id: 'oldest-tree', key: 'st-oldest-tree', road: 'paper-library', at: [269.4,775.4], art: [-192,-144,448] },
  { id: 'covered-walk', key: 'st-covered-walk', road: 'library-tower', at: [195.4,821.4], art: [-160,-128,387] },
  { id: 'persimmon-racks', key: 'st-persimmon-racks', road: 'watch-climb', at: [809,663], art: [-128,-80,144] },
  { id: 'walled-garden', key: 'st-walled-garden', road: 'watch-climb', at: [832.5,636.8], art: [-192,-80,288] },
  { id: 'gold-lily-slope', key: 'st-gold-lily-slope', road: 'pasture-cliff', at: [945,601.2], art: [-80,-272,441] },
  { id: 'marble-gorge', key: 'st-marble-gorge', road: 'cliff-star-2', at: [1023.8,551], art: [0,-80,320], backdrop: { key: 'fork080-marble-stream', art: [-46,-42,205] } },
  { id: 'lights-out-hill', key: 'st-lights-out-hill', road: 'cliff-star-2', at: [1018.8,514], art: [240,-80,366] },
  { id: 'banyan-market', key: 'st-banyan-market', road: 'post-ferry', at: [832.1,864.3], art: [240,-176,595] },
  { id: 'hundred-ponds', key: 'st-hundred-ponds', road: 'post-ferry', at: [846.5,901.9], art: [-256,-48,386] },
  { id: 'melon-sandbar', key: 'st-melon-sandbar', road: 'ferry-pass-1', at: [873.4,978], art: [-32,-144,315], backdrop: { key: 'fork080-gravel-bar', art: [-15,-49,350] } },
  { id: 'ox-sugar-mill', key: 'st-ox-sugar-mill', road: 'bridge-mill', at: [914.1,1130.9], art: [-208,-32,292] },
  { id: 'moon-gullies', key: 'st-moon-gullies', road: 'long-bend', at: [950.5,1189.6], art: [0,-80,339] },
  { id: 'long-net-beach', key: 'st-long-net-beach', road: 'west-coast-1', at: [555.8,1141.2], art: [-96,-144,239] },
  { id: 'oyster-racks', key: 'st-oyster-racks', road: 'west-coast-2', at: [482.1,1209.8], art: [-224,-96,365] },
  { id: 'hanging-pencils', key: 'st-hanging-pencils', road: 'west-coast-2', at: [358.2,1273.1], art: [0,-80,432] },
  { id: 'dark-beach', key: 'st-dark-beach', road: 'west-coast-2', at: [265.7,1201], art: [-48,-144,256] },
  { id: 'spoonbill-marsh', key: 'st-spoonbill-marsh', road: 'west-coast-2', at: [284,1180], art: [0,-80,259], backdrop: { key: 'fork080-marsh', art: [-55,-104,341] } },
  { id: 'turtle-back-isle', key: 'st-turtle-back-isle', road: 'lane-reef', at: [559.6,1319.6], art: [0,-343,448] },
  { id: 'seven-storey-light', key: 'st-seven-storey-light', road: 'lane-tide', at: [542.2,1419.7], art: [0,-343,256] },
  { id: 'free-tea', key: 'st-free-tea', road: 'tea-road-2a', at: [691.3,747.4], art: [-64,-112,192] },
  { id: 'lantern-market', key: 'st-lantern-market', road: 'candle-market', at: [588.3,960], art: [-176,128,208] },
];

const backdrops = forks080.flatMap(({ id, at, backdrop }) => {
  if (!backdrop) return [];
  const { key, art: [dx, dy, width] } = backdrop;
  return [{ id, key, x: at[0] * SCALE + dx - width / 2, y: at[1] * SCALE + dy, width }];
});

/** 主景仍用原本的路口故事或小站圖庫。只列出這一站需要另外載入的圖。 */
export function forkKeys080(id: string): readonly string[] {
  const found = backdrops.find(p => p.id === id);
  return found ? [found.key] : [];
}

/** 在路面與主景之間畫一次。呼叫端已把畫布平移到地磚原點，ids 只給已開放的故事和小站。 */
export function paintForks080(
  g: CanvasRenderingContext2D, art: Readonly<Record<string, HTMLImageElement | undefined>>,
  X: number, Y: number, tile: number, ids?: readonly string[],
): void {
  const pad = 2;
  for (const { id, key, x, y, width } of backdrops) {
    if (x > X + tile + pad || x + width < X - pad || y < Y - pad || (ids && !ids.includes(id))) continue;
    const img = art[key];
    if (!img?.naturalWidth || !img.naturalHeight) continue;
    const h = width * img.naturalHeight / img.naturalWidth;
    if (y - h <= Y + tile + pad) g.drawImage(img, x, y - h, width, h);
  }
}
