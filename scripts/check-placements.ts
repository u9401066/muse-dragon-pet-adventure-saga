/** 開發用。從正式路網讀圖的落點，不拿任務所屬地區或玩家的站位代替。 */
import { type Pt, type Realm } from '../src/engine/realm.ts';
import { habitatAt } from '../src/engine/landform/ecology.ts';
import { sites } from '../assets/map/road051/observations.ts';
import { type RoadListing, roadPages, roadTraces } from '../src/ui/realm.ts';

type Setting = '人物'|'陸上物件'|'解說牌'|'航線'|'海岸'|'溪岸'|'潮池'|'鹽田';
// 既有 68 處依原畫單逐一列出。新見聞需要明訂用途，不能只靠名字猜。
const numbered = (ns: number[]) => ns.map(n => 'roadside-' + String(n).padStart(2,'0'));
const uses: Record<Setting,string[]> = {
  人物: numbered([2,5,7,9,12,15,17,19,22,25,27,29,31,33,35,37,47,49,51,54,56,58,62,64,66]),
  陸上物件: [...numbered([1,3,4,6,8,10,11,13,14,16,18,20,21,24,26,28,30,32,34,36,45,46,48,50,52,53,55,57,59,63,65,67,68]),
    'rain-gauge','honey-wagon','amber-spring','snow-marker','turtle-lookout','border-heron','border-rope','school-relay','school-north','school-south',
    'cleft-sign','cleft-outside','cleft-inside','cleft-pen','pond-board','tea-bowls','bank-ink-scar'],
  解說牌: ['white-claw','winter-wings','bamboo-frog','gravel-refuge','estuary-sketch'],
  航線: numbered([39,40,41,42,43,44]),
  海岸: ['border-flag'], 溪岸: ['bank-wind-cart','bank-saddle-break','border-raft','border-arch'],
  潮池: ['roadside-61'], 鹽田: ['roadside-38'],
};
const requirements = new Map((Object.keys(uses) as Setting[]).flatMap(s=>uses[s].map(id=>[id,s] as const)));

export function checkPlacements(r: Realm, query?: string, pages: readonly RoadListing[] = roadPages) {
  const errors: string[] = [], detail: string[] = [];
  function inspect(id: string, at: Pt, art: Pt, use: Setting, board = false) {
    const [x,y] = art, here = habitatAt(r,x,y), land = r.isLand(x,y), coast = r.coast.near(x,y,100);
    const setting = board ? '解說牌（' + use + '）' : use;
    const line = id+'　'+setting+'　落點（'+art.join('、')+'）　'+here.name+(coast?'　距海岸 '+coast.d.toFixed(1)+' 格':'');
    if (query === id) detail.push(line);
    const fail = (reason:string) => errors.push(line+'　'+reason);
    if (use==='航線') {
      if (land || r.ground(...at)!=='b' || board) fail('請核對航線及船上物件');
      return;
    }
    if (!land || r.isLake(x,y) || !r.isLand(...at) || r.ground(...at)==='b') fail('陸路落點或互動點落水');
    if (board || use==='解說牌') return;
    if (use==='潮池' || use==='鹽田') fail('須先登錄有潮池或曬鹽設施的現地，內陸請改用解說牌');
    if (use==='海岸' && (!coast || coast.d>5.5 || !r.coast.near(...at,8))) fail('潮汐觀察點離海岸太遠');
    if (use==='溪岸' && here.id!=='stream' && here.id!=='ravine' && !r.rivers.near(x,y,5)) fail('找不到相接的溪岸');
  }
  for (const p of pages) {
    const use:Setting|undefined = p.kind && p.sea!==undefined ? (p.sea?'航線':p.kind==='人物'?'人物':'陸上物件') : requirements.get(p.id) ?? (p.id.startsWith('nature-') && p.tall===null ? '解說牌' : undefined);
    if (!use) { errors.push(p.id+' 未登錄地景用途'); continue; }
    inspect(p.id,p.at,p.art,use,p.tall===null && use!=='解說牌');
  }
  for (const t of roadTraces) inspect(t.id,t.at,t.at,t.sprite==='boat-hull'?'航線':t.kind==='npc'?'人物':'陸上物件');
  for (const s of sites) if (s.zone==='tide') inspect(s.road,s.at,s.mark,'海岸');
  return { errors, detail };
}
