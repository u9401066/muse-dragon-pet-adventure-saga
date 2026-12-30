/** 見聞的圖腳用正式王國地圖檢查。條件是找出需要看實景的地方，不能取代人工判讀。
 * 舊見聞的海葵是潮池解說牌，另由 scripts/check-placements.ts 把關，這裡只收 roadVisits 的生態條目。 */
import { roadVisits } from '../../src/content/road-visits.ts';
import { realm } from '../../src/ui/realm.ts';
import { HALF } from '../../src/engine/realm.ts';
import { forestLimit, habitatAt } from '../../src/engine/landform/ecology.ts';
import { riverNear } from '../../src/engine/landform/channel.ts';
import { inCreek } from '../../src/engine/landform/streams.ts';
import { habitatMix } from '../../assets/map/road051/mix.ts';

// 同一區可以有不同需求。只按存檔代號登錄，地區名稱、互動位置及標題都不能代替落點。
const needs = {
  '溪石與急流': ['verge-silver-ridge-creek-bob'],
  '溪岸與可覓食的水面': ['verge-whisperwood-stream-dart'],
  '水草旁有可游泳的水面': ['verge-shore-river-whiskers'],
  '河岸或湖濱': ['verge-three-lamps-duck-file', 'verge-windcut-willow-twig'],
  '水邊草叢或草澤': ['verge-shore-bent-reeds', 'verge-shore-cat-whiskers'],
  '海岸旁的陸地': ['verge-shore-crab-road', 'verge-three-lamps-hatchlings'],
  '低地榕樹': ['verge-silver-ridge-root-strap'],
  '潮溼林下的筆筒樹': ['verge-whisperwood-raindrop-crown'],
  '霧林中的臺灣杉': ['verge-silver-ridge-mist-needles'],
  '低地樟樹': ['verge-grain-camphor-post'],
  '樹蔭或岩蔭下的蕨叢': ['verge-silver-ridge-shade-fronds', 'verge-whisperwood-nest-lining'],
  '山地林蔭': ['verge-silver-ridge-ridge-pheasant'],
  '林下或林緣': ['verge-whisperwood-leaf-call', 'verge-windcut-dripping-crown', 'verge-whisperwood-quiet-bittern'],
  '低地或淺山的樹木': ['verge-windcut-blue-sentinel', 'verge-old-riverbed-lantern-fruit', 'verge-lane-1-twig-thief', 'verge-pond-twig-pair'],
  '林線以下的山坡樹木': ['verge-silver-ridge-bent-pine', 'verge-windcut-cone-scales'],
  '石縫或碎石坡': ['verge-silver-ridge-claw-sprout', 'verge-windcut-yellow-refuge', 'verge-silver-ridge-sheltered-stars'],
  '草地或開花的路肩': [
    'verge-whisperwood-seed-parachute', 'verge-windcut-lily-dust', 'verge-three-lamps-trumpet-buds',
    'verge-lane-1-pale-eggshell', 'verge-lane-1-stake-perch', 'verge-shore-glow-meadow',
  ],
  '低海拔田野或淺山草叢': ['verge-old-riverbed-grass-whiskers'],
  '高原牧草地': ['verge-windcut-grey-lamb'],
  '乾泥地或惡地': ['verge-old-riverbed-hoof-garden'],
  '茶園或野生山茶': ['verge-tea-tea-tips', 'verge-whisperwood-leaf-bite'],
  '田園與苗床': [
    'verge-whisperwood-gourd-visitor', 'verge-old-riverbed-chick-line', 'verge-old-riverbed-pear-babies',
    'verge-old-riverbed-sunny-spiral', 'verge-three-lamps-melon-guest', 'verge-lane-0-stump-singer',
    'verge-lane-0-rabbit-radar', 'verge-lane-0-pumpkin-beard', 'verge-lane-0-downy-storm',
    'verge-mist-road-pear-pockets', 'verge-grain-wheat-awake',
  ],
  // 只描述屋簷、泥腳印或盛水的石窩，不能因此推斷旁邊一定有常流河。
  '可留足跡或積雨的地面': ['verge-windcut-tracks-at-dawn', 'verge-wax-sparrow-spa'],
  '有屋舍的陸地': ['verge-whisperwood-book-moths', 'verge-shore-mud-beak', 'verge-pond-mud-cups'],
} as const;
type Need = keyof typeof needs;

export function habitats() {
  const registered = new Map<string, Need>(), seen = new Set<string>();
  for (const need of Object.keys(needs) as Need[]) {
    for (const id of needs[need]) {
      if (registered.has(id)) throw Error('重複登錄棲地 ' + id);
      registered.set(id, need);
    }
  }
  const visits = roadVisits.filter(v => v.kind === '生態');
  for (const { id, kind } of roadVisits) {
    if (seen.has(id)) throw Error('重複的道路見聞 ' + id);
    seen.add(id);
    if (kind === '生態' && !registered.has(id)) throw Error('生態見聞尚未登錄棲地 ' + id);
  }
  for (const id of registered.keys()) if (!visits.some(v => v.id === id)) throw Error('找不到已登錄的生態見聞 ' + id);

  const r = realm();
  return visits.map(({ id, name, art: [x, y], sea }) => {
    const need = registered.get(id)!;
    const here = habitatAt(r, x, y), mix = habitatMix(r, x, y);
    const { elevation: z, weights, plants } = mix;
    const land = !sea && r.isLand(x, y) && !r.isLake(x, y) && !r.rivers.near(x, y, HALF.river) && !inCreek(x, y);
    // 與 habitatAt 共用河岸、支流及岸線範圍。草澤可以聽見蛙鳴，但不能單憑草澤確定有可游泳的水面。
    const creek = inCreek(x, y, 2.2);
    // 主河索引含鏡湖岸線。另取圖腳周圍八個方位，核對獨立高山湖泊。
    const lake = [1, 2].some(d => Array.from({length:8}, (_, i) => i * Math.PI / 4).some(a => r.isLake(x + d*Math.cos(a), y + d*Math.sin(a))));
    const fresh = !!r.rivers.near(x, y, HALF.river + 2.6) || creek || lake;
    const coast = r.coast.near(x, y, 5.5);
    const river = riverNear(r, x, y, HALF.river + 2.6);
    const trees = z < forestLimit(x, y) && mix.density > 0;
    const grove = r.isWoods(x, y) || weights.森林 > 0 || weights.霧林 > 0 || weights.冷杉林 > 0;
    // 比照世界動物與混生植被的規則。栽種的茶園、零星路樹不強求整格都是森林。
    const fits: Record<Need, boolean> = {
      '溪石與急流': z >= 500 && (creek || !!river && (river.stage === 'source' || river.cascade > .4)),
      '溪岸與可覓食的水面': creek || !!river,
      '水草旁有可游泳的水面': fresh,
      '河岸或湖濱': fresh,
      '水邊草叢或草澤': fresh || here.id === 'marsh' || weights.溼地 > 0,
      '海岸旁的陸地': !!coast,
      '低地榕樹': plants.banyan > 0,
      '潮溼林下的筆筒樹': plants['fern-tree'] > 0,
      '霧林中的臺灣杉': plants.taiwania > 0,
      '低地樟樹': plants.camphor > 0,
      '樹蔭或岩蔭下的蕨叢': plants.fern > 0,
      '山地林蔭': z >= 1800 && trees && grove,
      '林下或林緣': trees && grove,
      '低地或淺山的樹木': trees && z < 950,
      '林線以下的山坡樹木': trees && weights.山地 > 0,
      '石縫或碎石坡': plants['rock-a'] > 0 || plants['rock-b'] > 0,
      '草地或開花的路肩': weights.草原 > 0 && mix.lush > 0,
      '低海拔田野或淺山草叢': z < 800 && mix.lush > 0,
      '高原牧草地': here.id === 'pasture' && weights.草原 > 0,
      '乾泥地或惡地': here.id === 'badland' || here.id === 'silt' || weights.乾坡 > 0,
      '茶園或野生山茶': here.id === 'meadow' || plants.tea > 0,
      '田園與苗床': here.id === 'meadow' || here.id === 'grove' || here.id === 'stream',
      '可留足跡或積雨的地面': z < forestLimit(x, y),
      '有屋舍的陸地': z < forestLimit(x, y),
    };
    const actual = [here.name, '海拔約 ' + Math.round(z) + ' 公尺'];
    if (!land) actual.push('需核對陸上圖腳');
    if (need === '海岸旁的陸地') {
      const shore = coast ?? r.coast.near(x, y, 40);
      actual.push(shore ? '距海岸約 ' + (shore.d * r.k.geo.kmPerUnit).toFixed(1) + ' 公里' : '超出海岸帶');
    }
    if (need === '溪石與急流' || need === '溪岸與可覓食的水面' || need === '水草旁有可游泳的水面' || need === '河岸或湖濱')
      actual.push(!fresh ? '河湖索引未見近水' : creek ? '近支流或小溪' : river ? '近河道' : '近湖岸');
    if (need === '霧林中的臺灣杉' && !fits[need]) actual.push('圖腳的臺灣杉適性為零');
    return { id, name, need, actual: actual.join('，'), review: !land || !fits[need] };
  });
}
