#!/usr/bin/env bun
/** 從實際出場回查，與只檢查已交圖檔的美術清冊相互補足。只在開發時載入。 */
import { existsSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { files as maps } from '../src/content/maps/index.ts';
import { files as stories } from '../src/content/story/index.ts';
import { files as quests } from '../src/content/quests/index.ts';
import { files as tales } from '../src/content/roads/index.ts';
import { files as changes } from '../src/content/traces/index.ts';
import { questSchema, roadTaleSchema, storyChapterSchema, traceFileSchema, zoneSchema, type StoryNode, type ZoneObject } from '../src/content/schema.ts';
import { leaveTraces } from '../src/engine/trace.ts';
import { actorCode, faceOf, faceArt } from '../src/ui/art.ts';
import { FOES, foeSkin } from '../src/ui/battle-art.ts';
import { PORTRAIT } from '../src/ui/art-list.ts';
import { bodyOf, SHEETS } from '../src/ui/world/props.ts';
import { fitOf, STEPS } from '../assets/map/folk066/step.ts';
import { roleOf, scheduled, tempo } from '../assets/map/folk066/routine.ts';
import { gestureOf } from '../assets/map/gestures/index.ts';
import { crowns } from '../assets/map/town048/crowns.ts';
import { neighbourScale, neighbours } from '../assets/map/town048/people.ts';
import { figureScale } from '../assets/map/scale.ts';
import { artPacks } from './art-packs.ts';

function motion(o: ZoneObject, sprite: string) {
  if (o.path) {
    const { job, speed, pause } = roleOf(o.id);
    return { kind: '巡路', job, speed, nightSpeed: speed * tempo(22), pause, frames: fitOf(sprite) ? STEPS : 0 } as const;
  }
  const gesture = gestureOf(o.id);
  if (gesture) return { kind: '動作', ...gesture } as const;
  return { kind: '駐點' } as const;
}

export function checkActors() {
  const zones = maps.map(z => zoneSchema.parse(z)), tasks = quests.map(q => questSchema.parse(q));
  const packed = new Set(Object.values(artPacks()).flat()), faults = new Set<string>();
  const uses: { code:string; name:string; source:string; at:string; expr:string; face:string; state:string }[] = [];
  const spots: { code:string; name:string; source:string; zone:string; room:string; id:string; at:number[]; path:number[][]; sprite:string; file:string; when:string; face:string; shared:boolean; scale:number|null; rise:number|null; motion:ReturnType<typeof motion> }[] = [];
  const checked = new Set<string>();
  function verify(file:string) {
    if (checked.has(file)) return;
    checked.add(file);
    if (!existsSync(file)) faults.add('缺檔 '+file);
    if (/\/(portraits|avatars)\//.test(file) && !packed.has(file) && !/\/(dragon|sylvie)[.-]/.test(file)) faults.add('漏包 '+file);
  }
  function dialogue(source:string, s:{cast?: Readonly<Record<string,string|undefined>>|undefined; nodes:Record<string,StoryNode>}) {
    for (const [at,n] of Object.entries(s.nodes)) {
      if (n.type!=='line' && n.type!=='testify') continue;
      const name=s.cast?.[n.speaker]??n.speaker, code=faceOf(n.speaker,s.cast), expr=n.type==='line' ? n.expr??'neutral' : 'neutral';
      const {portrait,src:file}=faceArt(code,expr);
      if (file) verify(file);
      uses.push({code:code||'未對應-'+name,name,source,at,expr,face:file?basename(file):'',
        state:!file?'首字':!portrait?'頭像':PORTRAIT[code+'-'+expr]===file?'指定表情':'同人替代表情'});
    }
  }
  function post(source:string,zone:string,room:string|undefined,o:ZoneObject,when?:string) {
    if (o.kind!=='npc') return;
    const sprite=bodyOf(o), foe=/^(.+)-(restored|blank)$/.exec(sprite);
    const file=SHEETS[sprite]?.url ?? (foe && FOES[foeSkin(foe[1]!,zone)]?.[foe[2] as 'restored'|'blank']);
    if (!file) faults.add([source,zone,o.id,'未接到地圖人物圖',sprite].join(' '));
    if (file) verify(file);
    const area=zones.find(z=>z.id===zone), rows=room?area?.rooms?.find(a=>a.id===room)?.rows:area?.rows;
    for (const [x,y] of [o.at,...(o.path??[])]) {
      if (!rows?.[y]?.[x]) faults.add([source,zone,room,o.id,'位置或巡路越界',x,y].join(' '));
    }
    const code = actorCode(o), face = faceArt(code).src, action = motion(o, sprite);
    if (face) verify(face);
    const checkPose = (key: string) => {
      const pose = SHEETS[key]?.url;
      if (pose) verify(pose);
      else faults.add([source, zone, o.id, '缺動作圖', key].join(' '));
    };
    if (action.kind === '巡路') {
      if (!scheduled(o.id) || !action.frames) faults.add([source, zone, o.id, '缺巡路作息或步幅設定'].join(' '));
      checkPose(sprite + '-side');
      checkPose(sprite + '-back');
    } else if (action.kind === '動作') {
      if (action.base !== sprite) faults.add([source, zone, o.id, '動作與人物不符', action.base, sprite].join(' '));
      checkPose(action.idle);
      checkPose(action.action);
    }
    const scale = SHEETS[sprite] ? neighbourScale(o, sprite) ?? figureScale(sprite) : null;
    if (scale !== null && !(scale > 0 && Number.isFinite(scale))) faults.add(zone + ' ' + o.id + ' 人物比例錯誤');
    const pixels = crowns[sprite];
    const rise = scale && pixels ? scale * pixels : null;
    if (sprite.startsWith('npc-') && !rise) faults.add(sprite + ' 缺少立牌高度，請執行 bun scripts/actor-heights.ts');
    spots.push({code:code || '未對應-' + o.name, name:o.name, source, zone, room:room??'', id:o.id,
      at:o.at, path:o.path??[], sprite, file:file?basename(file):'', when:when??o.when??'',
      face:face?basename(face):'', shared:Object.hasOwn(neighbours, sprite.replace(/^npc-/, '')), scale, rise, motion:action});

  }
  for (const s of stories.map(v=>storyChapterSchema.parse(v))) dialogue(s.chapterId,s);
  for (const s of tales.map(v=>roadTaleSchema.parse(v))) dialogue(s.taleId,s);
  for (const q of tasks) {
    dialogue(q.questId,q);
    for (const o of q.adds??[]) post(q.questId,q.zone,o.room,o,o.flag);
  }
  for (const z of zones) {
    for (const o of z.objects) post('地圖',z.id,undefined,o);
    for (const room of z.rooms??[]) for (const o of room.objects) post('室內',z.id,room.id,o);
  }
  for (const f of changes.map(v=>traceFileSchema.parse(v))) {
    const z=zones.find(v=>v.id===f.zone)!;
    const bare={...z,objects:[],exits:[],rooms:z.rooms?.map(room=>({...room,objects:[]}))};
    for (const t of f.traces) {
      if (t.kind!=='npc') continue;
      const changed=leaveTraces(bare,[t]);
      const list=t.room?changed.rooms?.find(a=>a.id===t.room)?.objects:changed.objects;
      const o=list?.find(a=>a.id===t.id);
      if (o) post(t.id,z.id,t.room,o);
      else faults.add('人物無法依變化配置 '+t.id);
    }
  }
  const debt=new Map<string,number>();
  for (const u of uses) if (!u.face) debt.set(u.code,(debt.get(u.code)??0)+1);
  const pending=[...debt].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([id,n])=>id+'\t'+n).join('\n')+'\n';
  const summary = [stories.length+' 篇章、'+tasks.length+' 任務、'+tales.length+' 沿路故事',
    uses.length+' 句發言，其中 '+uses.filter(u=>!u.face).length+' 句只顯示首字，涉及 '+debt.size+' 個代號',
    spots.length+' 筆人物配置，含 '+spots.filter(s=>s.path.length>0).length+' 筆巡路、'+spots.filter(s=>s.motion.kind==='動作').length+' 筆特殊動作',
    spots.filter(s=>!s.face).length+' 筆配置沒有預設頭像，'+spots.filter(s=>s.shared).length+' 筆使用共用村民圖'].join('。');
  // 一個人可能出現在好幾個地方。逐站記錄，避免補甲地的圖時掩蓋乙地的新缺口。
  const mapPending = spots.filter(s => !s.face).map(s => [s.zone, s.room || '戶外', s.source, s.id, s.code].join('\t')).sort().join('\n');
  return {uses,spots,faults:[...faults],summary,pending,mapPending:mapPending ? mapPending+'\n' : ''};
}
export function actorRegressions(report:ReturnType<typeof checkActors>) {
  const allowed = new Map(readFileSync(import.meta.dir+'/actors-pending.tsv','utf8').trim().split('\n').map(s=>s.split('\t') as [string,string]));
  const out=[...report.faults];
  const known = new Set(readFileSync(import.meta.dir+'/actors-pending-map.tsv','utf8').split('\n'));
  for (const row of report.mapPending.split('\n')) {
    if (row && !known.has(row)) out.push('新出場缺預設頭像 '+row);
  }
  for (const s of report.pending.trim().split('\n').filter(Boolean)) {
    const [code,n]=s.split('\t') as [string,string];
    if (+n>Number(allowed.get(code)??0)) out.push(code+' 有 '+n+' 句缺圖，請查 bun scripts/check-actors.ts '+code);
  }
  return out;
}
/** 只用完整姓名、代號或來源比對。查到別稱時，帶回同一人的其餘出場。 */
export function actorEntries(report:ReturnType<typeof checkActors>, q:string) {
  const rows = [...report.uses, ...report.spots];
  const codes = new Set(rows.filter(a => a.name === q || a.code === q).map(a => a.code));
  return rows.filter(a => codes.has(a.code) || a.source === q);
}
if (import.meta.main) {
  const report=checkActors(), q=process.argv[2];
  if (q==='--pending') process.stdout.write(report.pending);
  else if (q==='--pending-map') process.stdout.write(report.mapPending);
  else if (q==='--json') console.log(JSON.stringify(report));
  else {
    console.log(report.summary);
    if (q) {
      const hits=actorEntries(report,q);
      if (!hits.length) {console.error('查不到人物或出場紀錄');process.exitCode=1;}
      for (const row of hits) console.log(JSON.stringify(row));
    }
    const errors=actorRegressions(report);
    for(const error of errors) console.error(error);
    if(errors.length) process.exitCode=1;
  }
}
