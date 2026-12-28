// bun assets/map/roads074/audit/live-gaps.ts
// 現役線沿路按鈕稽核。不得把另案的道路草圖、單次問答或清怪當成常設見聞。
import { writeFileSync } from 'node:fs';
import { nearestMark, nearestPlace, nearestSpot } from '../../../../src/engine/road-interactions.ts';
import { paceOf, SCALE, STROLL, type Pt } from '../../../../src/engine/realm.ts';
import { roadPages, travelMarks } from '../../../../src/ui/realm.ts';
import { journeys } from '../journeys.ts';
import { distance, routes, unit, world } from './routes.ts';

const sites = [...world.stops,...world.stations];
const marks = travelMarks(world,[],()=> '');
const title = new Map(roadPages.map(p=>[p.id,p.name]));
const roads = routes.filter(r=>r.id.startsWith('路'));
const trails = routes.filter(r=>r.id.startsWith('徑'));
type Route = typeof routes[number];

function read(p:Pt, available = marks) {
  const site = nearestPlace(sites,...p);
  if (site) return site.name;
  const spot = world.spots[nearestSpot(world.spots,...p)];
  const hit = nearestMark(available,...p,spot?.at);
  if (hit) return title.get(hit.id) ?? hit.id;
  if (spot) return world.k.regions[spot.region]!.name+'小徑'+(spot.fork+1);
}
const coordinate = (p:Pt)=>p.map(x=>x.toFixed(2)).join('、');
const f = (n:number)=>n.toFixed(2);
const need = (seconds:number)=>Math.max(0,Math.ceil(seconds/30)-1);

function scan({id,name,path}:Route, first=false, available=marks) {
  const gaps:{id:string;name:string;start:Pt;end:Pt;from:string;to:string;seconds:number;km:number;sea:number}[] = [];
  let previous = '線首', start = path[0]!, km = 0, seconds = 0, sea = 0;
  let blocked = 0, total = 0, afloat = 0;
  const hits = new Set<string>();
  function finish(to:string, end:Pt) {
    if (seconds>0) gaps.push({id,name,start,end,from:previous,to,seconds,km,sea});
    previous = to;
    seconds = sea = km = 0;
  }
  for (let j=1;j<path.length;j++) {
    const a = path[j-1]!, b = path[j]!;
    const d = distance(a,b), n = Math.ceil(d/.1);
    for(let k=0;k<n;k++) {
      const t = (k+.5)/n;
      const p:Pt = [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      const ground = world.ground(...p), speed = paceOf(ground);
      if (!speed) {
        finish('阻斷',p);
        blocked += d/n*unit;
        continue;
      }
      const dt = d/n*SCALE/STROLL/speed;
      total += dt;
      if (ground==='b') afloat += dt;
      const button = read(p,available) ?? (first && world.spots.some(s=>distance(s.mouth,p)<1.1) ? '未讀岔口' : undefined);
      if (button) {
        hits.add(button);
        finish(button,p);
      } else {
        if (!seconds) start = p;
        seconds += dt;
        km += d/n*unit;
        if (ground==='b') sea += dt;
      }
    }
  }
  finish('線尾',path.at(-1)!);
  return {id,name,total,afloat,blocked,count:hits.size,gaps,
    max:Math.max(0,...gaps.map(g=>g.seconds)),long:gaps.filter(g=>g.seconds>30)};
}

// 聯絡道兩頭是岔口。另測玩家從城鎮到小站的完整導航線，不重複加總。
const links = world.crossroads.map(({id,name})=>{
  const [from,to] = journeys[id]!.map(label=>sites.find(s=>s.name===label)!.at);
  return scan({id,name,path:world.route(from!,to!)});
});
const live = roads.map(r=>scan(r));
const optional = trails.map(r=>scan(r));
const first = roads.map(r=>scan(r,true));
const gaps = live.flatMap(r=>r.gaps).sort((a,b)=>b.seconds-a.seconds);
const longest = gaps.filter(g=>g.seconds>30);
const short = live.flatMap(r=>r.gaps).filter(g=>g.seconds>=15 && g.seconds<=30);
const atSea = longest.filter(g=>g.sea>0);
const extras = longest.reduce((n,g)=>n+need(g.seconds),0);
const blocked = live.concat(optional).filter(s=>s.blocked>0);
const count = (a:typeof live)=>a.reduce((n,g)=>n+g.long.length,0);
const bird = roadPages.find(p=>p.id==='border-heron');
const birdGaps = gaps.filter(g=>g.from===bird?.name || g.to===bird?.name).sort((a,b)=>a.start[1]-b.start[1]);
const oldLine = roads.find(r=>r.name==='舊河原');
const oldGap = oldLine ? scan(oldLine,false,marks.filter(m=>m.id!==bird?.id)).max : 0;
const school = roadPages.find(p=>p.id==='school-relay');
const msg = [
  '# 現役路網的互動空檔',
  '',
  '在專案根目錄執行 `bun assets/map/roads074/audit/live-gaps.ts` 即可重算。這份只量遊戲現在展開的路網，代號沿用 routes.csv。draft.md 的候選線與兩條封閉舊路未納入。',
  '',
  '## 哪些路還需要看',
  '',
  longest.length ? `- ${roads.length} 條線裡，${live.filter(v=>v.long.length).length} 條有超過 30 秒的空檔，共 ${longest.length} 段，其中 ${atSea.length} 段包含搭船時間。另有 ${short.length} 段落在 15 至 30 秒之間。熟路重走以能按下去的地方計算。` : `- 重走 ${roads.length} 條線，最長空檔 ${f(gaps[0]!.seconds)} 秒。共有 ${short.length} 段介於 15 至 30 秒，沒有超過 30 秒的路段。`,
  `- 首次自動帶路另計未讀岔口的停步提示，超過 30 秒的空檔共 ${count(first)} 段。提示消失後，仍要走到小徑盡頭才有故事按鈕。另查 ${optional.length} 條小徑單程，最長空檔 ${f(Math.max(...optional.map(s=>s.max)))} 秒，逾時 ${count(optional)} 段。`,
  longest.length ? `- 逐段以「無按鈕秒數除以 30、無條件進位再減一」估得 ${extras} 點。共線、觸發半徑、折返尚未扣除。可先看停泊處、匯流口、山肩與林緣，長船程優先安排船上可看或可聽的事。保留聚落附近較密集的互動。` : '- 聚落和岔口附近的按鈕較密，15 秒以內仍保留，沒有為了湊秒數挪到別處。',
  bird && birdGaps.length ? `- 舊河原若撤下「${bird.name}」，最長會空 ${f(oldGap)} 秒。放回路肩後，這一段分成 ${birdGaps.map(g=>f(g.seconds)).join(' 和 ')} 秒。遊戲在（${coordinate(bird.at)}）顯示按鈕，圖在（${coordinate(bird.art)}）。物種與資料來源見 [臺灣題材 A15](../../../../docs/taiwan-notes.md)。` : '- 舊河原的黑冠麻鷺尚未在行進線上觸發。',
  `- 退霧後仍無法通行的中心線段（量到阻斷便分段，單位公里）：${blocked.map(s=>s.id+' '+f(s.blocked)).join('、')||'未測到'}。`,
  school ? `- 校場外的驛站已列入，位置（${coordinate(school.at)}），正中央讀到「${read(school.at)??'未觸發'}」。` : '- 目前無校場外的驛站。',
  '',
  '## 逐線重走',
  '',
  '| 路線 | 時間（秒） | 其中船程（秒） | 不同按鈕 | 最長空檔（秒） | 逾時段數 |',
  '|---|---:|---:|---:|---:|---:|',
  ...live.map(s=>`| ${s.id} ${s.name} | ${f(s.total)} | ${f(s.afloat)} | ${s.count} | ${f(s.max)} | ${s.long.length} |`),
  '',
  '聯絡道若從兩端的聚落或小站實際帶路，會包含兩邊的引道。以下不重複加入總數。',
  '',
  ...links.map(s=>`- ${s.name}（${journeys[s.id]!.join('往')}）最長空檔 ${f(s.max)} 秒，逾時 ${s.long.length} 段。`),
  '',
  longest.length ? '## 超過 30 秒的路段' : '## 最長的八段空檔',
  '',
  '| 路線 | 前後按鈕或邊界 | 起點 X、Y | 終點 X、Y | 公里 | 空檔（秒） | 含船程（秒） | 估補 |',
  '|---|---|---|---|---:|---:|---:|---:|',
  ...(longest.length ? longest : gaps.slice(0,8)).map(g=>`| ${g.id} | ${g.from} → ${g.to} | ${coordinate(g.start)} | ${coordinate(g.end)} | ${f(g.km)} | ${f(g.seconds)} | ${f(g.sea)} | ${need(g.seconds)} |`),
  '',
  '## 量法與限制',
  '',
  `- 白霧退到最後一步，含 ${sites.length} 處城鎮及小站、${marks.length} 筆常設見聞和 ${world.spots.length} 處小徑故事。梨坡關、晚梨村、灰渡依進度開放。過橋喚名、支線任務限定痕跡、遭遇戰和出海確認不算常設互動。`,
  `- 沿折線每隔最多 0.1 格取中點。每格 ${SCALE} 像素，每秒 ${STROLL} 像素，乘上實際地面速度，陸路 ${paceOf('=')} 倍、航線 ${paceOf('b')} 倍。不加快靴。不計登船停頓。觸發沿用 nearestPlace、nearestMark、nearestSpot，名牌與圖的觸發範圍都算。`,
  '- 座標為首個空白取樣點與下一按鈕起點，分段秒數未四捨五入即判斷是否超過 30 秒。線首與線尾若是岔口，不當成按鈕。分線量測不把不同線的空檔直接串在一起。沒有模擬房屋門前的繞行、讀取延遲或玩家移動方向。',
];
writeFileSync(import.meta.dir+'/live-gaps.md',msg.join('\n')+'\n');
console.log(msg.slice(6,11).join('\n'));
