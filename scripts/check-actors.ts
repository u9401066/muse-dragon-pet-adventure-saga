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
import { faceOf, PEOPLE, avatarOf, portraitOf } from '../src/ui/art.ts';
import { FOES, foeSkin } from '../src/ui/battle-art.ts';
import { PORTRAIT } from '../src/ui/art-list.ts';
import { bodyOf, SHEETS } from '../src/ui/world/props.ts';
import { artPacks } from './art-packs.ts';

export function checkActors() {
  const zones = maps.map(z => zoneSchema.parse(z)), tasks = quests.map(q => questSchema.parse(q));
  const packed = new Set(Object.values(artPacks()).flat()), faults = new Set<string>();
  const uses: { code:string; name:string; source:string; at:string; expr:string; face:string; state:string }[] = [];
  const spots: { code:string; name:string; source:string; zone:string; room:string; id:string; at:number[]; path:number[][]; sprite:string; file:string; when:string }[] = [];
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
      const portrait=portraitOf(code,expr), file=portrait??avatarOf(code);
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
    spots.push({code:PEOPLE[o.name]??o.sprite,name:o.name,source,zone,room:room??'',id:o.id,at:o.at,path:o.path??[],sprite,file:file?basename(file):'',when:when??o.when??''});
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
    spots.length+' 筆人物配置，含 '+spots.filter(s=>s.path.length>0).length+' 筆巡路'].join('。');
  return {uses,spots,faults:[...faults],summary,pending};
}
export function actorRegressions(report:ReturnType<typeof checkActors>) {
  const allowed = new Map(readFileSync(import.meta.dir+'/actors-pending.tsv','utf8').trim().split('\n').map(s=>s.split('\t') as [string,string]));
  const out=[...report.faults];
  for (const s of report.pending.trim().split('\n').filter(Boolean)) {
    const [code,n]=s.split('\t') as [string,string];
    if (+n>Number(allowed.get(code)??0)) out.push(code+' 有 '+n+' 句缺圖，請查 bun scripts/check-actors.ts '+code);
  }
  return out;
}
if (import.meta.main) {
  const report=checkActors(), q=process.argv[2];
  if (q==='--pending') process.stdout.write(report.pending);
  else if (q==='--json') console.log(JSON.stringify(report));
  else {
    console.log(report.summary);
    if (q) {
      const hits=[...report.uses,...report.spots].filter(a=>[a.code,a.name,a.source].includes(q));
      if (!hits.length) {console.error('查不到人物或出場紀錄');process.exitCode=1;}
      for (const row of hits) console.log(JSON.stringify(row));
    }
    const errors=actorRegressions(report);
    for(const error of errors) console.error(error);
    if(errors.length) process.exitCode=1;
  }
}
