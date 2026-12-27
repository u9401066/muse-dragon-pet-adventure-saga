/** 從專案根目錄用 Bun 執行，預設輸出在本檔旁。只讀公開遊戲內容，沒有讀取玩家存檔。 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';

const option = (name:string) => process.argv.find(x=>x.startsWith('--'+name+'='))?.slice(name.length+3);
const out=resolve(option('out')??import.meta.dir);
const load=(key:string)=>import(resolve(key));
const json=(file:string)=>JSON.parse(readFileSync('src/content/'+file+'.json','utf8'));
const files=async (name:string)=>(await load('src/content/'+name+'/index.ts')).files;
const { SHEETS, bodyOf, spriteOf, settle, isDrawn }=await load('src/ui/world/props.ts');
const { artOf }=await load('src/engine/trace.ts');
const { towns }=await load('assets/map/millstone/scenery.ts');
const { detailOf, openedKey }=await load('assets/map/details.ts');
const { markObject }=await load('src/ui/realm.ts');
const { ITEM, STATION, WAYSIDE, SCENE }=await load('src/ui/art-list.ts');
const { FOES }=await load('src/ui/battle-art.ts');
const optional=async (pkg:string,path:string,key:string)=>{
  const name=resolve(option(pkg)??'.',path);
  return existsSync(name)?(await import(name))[key]:{};
};
const wheel=await optional('wheel','assets/map/wheel055/Picture.tsx','pictures');
const props=await optional('props','assets/map/props055/sheets.ts','props055');
const showWheel=readFileSync('src/ui/Overheard.tsx','utf8').includes('wheel055/Picture');
const path=(src?:string)=>src&&existsSync(src)?src.replace(/^.*\/assets\//,'assets/'):'';
const list=(...parts:(string|undefined)[])=>Array.from(new Set(parts.filter(Boolean))).join('、');
function sprite(k:string) {
  return path(SHEETS[k]?.url)||path(SHEETS[k.replace(/-lit$/,'')]?.url)||
    path(FOES[k.replace(/-(blank|restored)$/,'')]?.[k.split('-').at(-1)!])||(isDrawn(k)?'程式繪製 '+k:'待核 '+k);
}
const lines:string[][]=[];
const compact=(x:any)=>String(x??'').replace(/[\t\r\n]+/g,' ').trim();
function put(group:string,key:string,title:string,state:string,art:string,copy:string,idea='',ref=''){
  lines.push([group,key,title,state,art,compact(copy).slice(0,115),idea,ref].map(compact));
}
const zones=await files('maps'), zoneNames=new Map(zones.map((z:any)=>[z.id,z.name]));
const { rowsOf }=await load('scripts/scene-objects.ts');
const { routes, icons }=await load('assets/map/memory/echoes.ts');
const places:any[]=[];
const audit:Record<string,number>={};
let rooms=0, mult=0;
for(const z of zones){
  const at=new Map<string,string>();
  const baseline=rowsOf(z).filter((o:any)=>!o.quest);
  for(const room of [z,...(z.rooms??[])]){
    if(room!==z)rooms++;
    for(const obj of room.objects){
      const loc=[z.id,room===z?'outside':room.id,obj.id].join('/');
      const key=(done=false)=>{
        const facade=room===z&&obj.kind==='building'&&towns[z.id]?.houses[obj.id];
        if(obj.kind==='foe')return path(FOES[obj.foe]?.[done?'restored':'blank']);
        if(obj.kind==='npc')return sprite(bodyOf(obj));
        if(facade)return sprite('town-'+facade);
        if(obj.kind==='chest'&&done)return sprite(openedKey(obj.id));
        return sprite(detailOf(obj,done?[z.story]:[])??spriteOf(obj));
      };
      const start=key(), end=key(true);
      at.set(obj.id,start); places.push(obj);
      const hint:Record<string,string>={'window-desk':'同張書桌，新增小碟、燈和朝左的筆尖','hall-keys':'只拍號碼跳過十三的掛鉤，再對照新木片','post-flag':'旗角破洞與新補丁的針腳特寫','hall-bench':'沿用一張長椅，從睡著的人換成摺好的毯子'};
      const need=baseline.find((o:any)=>o.id===obj.id&&o.needArt);
      const word=need?(obj.kind==='npc'?'人物待查':need.art.startsWith('借用')?'借圖待查':'其他待查'):'';
      if(word) audit[word]=(audit[word]??0)+1;
      put('地圖物件',loc,obj.name,word||((start.startsWith('待核')?'待核':start!==end?'前後圖':'原景')),list(start,end),[...(obj.talk??[]),...(obj.later?.length?['／後來',...obj.later]:[])].join(' '),hint[obj.id]??'',list(obj.kind,need?.art));
    }
  }
  for(const [i,b] of (z.beats??[]).entries())put('地圖目標',z.id+'/'+i,z.name,'指引',at.get(b.object)??'',b.objective,'',b.object);
  if(z.closed)put('封路提示',z.id,z.name,'文字','',z.closed);
}
for(const route of routes)for(const [end,pair]of Object.entries<any>(route.endings))put('跨區回聲',route.id+'/'+end,route.to+'/'+route.object,'共用小圖',path('assets/map/memory/traces.webp'),pair[1],'',list(route.from,route.after,pair[0]));
const traces=await files('traces');
for(const f of [...traces,{zone:'kingdom',...json('maps/kingdom-traces')}]){
  for(const [i,s] of (f.stages??[]).entries())put('城鎮變化',f.zone+'/'+i,zoneNames.get(f.zone) as string,'階段文字','',s.text+' '+s.see.join('、'),'同一視角比對本地上一階段，解鎖後才顯示');
  for(const t of f.traces){
    const road=f.zone==='kingdom';
    const k=road||t.kind==="npc"?bodyOf(markObject(t)):settle(artOf(t));
    const current=sprite(k), expected=t.art&&/^([a-z0-9-]+)：/.exec(t.art)?.[1];
    const planned=path(props['detail-'+t.id]?.url)||path('assets/map/traces/'+expected+'.webp');
    const own=!!expected&&(k==='trace-'+expected||k==='detail-'+t.id)&&!current.startsWith('待核');
    const status=own?'專圖':planned&&current!==planned?'待接':expected?'缺指定圖':current.startsWith('待核')?'待核':'沿用';
    put(road?'大道痕跡':'城鎮痕跡',f.zone+'/'+t.id,(t.near??zoneNames.get(f.zone))+'／'+(t.name??t.on??t.replaces),status,current,t.talk?.join(' '),t.art??'',list(t.from,t.ending,planned!==current?planned:''));
  }
}
for(const s of json('maps/kingdom-stations').stations){
  const pieces=['','-a','-b','-stamp'].map(end=>path(STATION[s.id+end]));
  put('小站',s.id,s.name,pieces.every(Boolean)?'主景雙物木章':'待核',list(...pieces),'','',s.region);
}
for(const w of json('maps/kingdom-waysides').waysides)put('觀察牌',w.id,w.name,path(WAYSIDE[w.id])?'圖文':'待核',path(WAYSIDE[w.id]),w.look);
const find=json('finds'), gain=(src:string,k:string,id:string)=>put('拾得物',src+'/'+k+'/'+id,id,path(ITEM[id])?'道具圖':'通用圖示',path(ITEM[id]),'','',src);
for(const [k,id] of Object.entries(find.foes))gain('對手',k,id as string);
for(const [k,ids] of Object.entries(find.endings))for(const id of ids as string[])gain('結局',k,id);
for(const [z,d] of Object.entries(find.spots))for(const [k,id] of Object.entries(d as Record<string,string>))gain('物件',z+'/'+k,id);
for(const z of json('overheard').overheard)for(const t of z.talks){
  const art=path(wheel[t.id]?.[0]);
  mult+=t.versions?.length??0;
  put('旅途對話',t.id,t.spot,art?(showWheel?'圖文':'待接'):'文字',art,t.lines.map((x:any)=>x.text).join(' '),t.versions?.length?'先核對不同結局可否共用一張圖':'',String(t.versions?.length??0));
}
const related=(from:string)=>Object.keys(SCENE).filter(k=>k.startsWith(from+'--')).map(k=>path(SCENE[k])).filter(Boolean);
let threads=0, answers=0;
for(const f of await files('clues'))for(const c of f.threads){
  threads++;
  if(c.answer)answers++;
  for(const [i,p] of [...c.pieces,...(c.answer?[c.answer]:[])].entries()){
    const id=c.id+'/'+(i===c.pieces.length?'answer':i+1);
    put('手札線索',id,c.title,'文字','',p.text,i===c.pieces.length?'僅解開後顯示':/舊釘孔|拓片|水痕|路標|鞋底|磨痕|畫在|號碼/.test(p.text)?'候選，依該片進度裁切物證':'',list(p.from,...related(p.from)));
  }
}
for(const f of await files('narration'))for(const [id,a] of Object.entries<any>(f.acts)){
  put('幕間摘要',id,id,'文字','',[a.before,a.after,a.still].filter(Boolean).join('／'),'整理回顧時才考慮借圖，避免把後果畫在前情',list(...related(id)));
}
let ponders=0;
for(const f of await files('ponder'))for(const p of f.ponders){
  ponders++;
  for(const [i,page] of p.pages.entries())put('想一想',p.id+'/'+i,page.title,'情境文字','',page.ask+' '+page.detail,'只畫現場不同擺設，不替孩子選答案',list(page.if,...p.from));
}
for(const b of await files('readings'))put('拾得紙頁',b.readingId,b.title,b.status==='verified'?'文字':'未上架','',b.found+' '+b.text,'只畫讀前可見線索，題目作答後再展開細節',b.genre);
for(const f of await files('heard'))for(const q of f.lines){
  put('英語題源',f.grade+'/'+q.n,q.at,'不建議配答案圖','',q.en,'',path(SCENE[q.at.replace('/','--')]));
}
for(const h of json('habits').habits)for(const [k,t]of Object.entries({...h.after,all:h.all}))put('夥伴習慣',h.quest+'/'+k,h.quest,'情境文字','',String(t),'同一頁書角從溼掉到先洗爪，按結局分開');
for(const h of json('hearts').hearts){
  const urls=['stone','door'].map(k=>path('assets/hearts/'+k+'-'+h.breath+'.webp'));
  put('心石試煉',h.breath,h.door,urls.every(Boolean)?'門與心石':'待核',list(...urls),h.before,'',h.layers.map((l:any)=>l.foe).join('、'));
}
for(const foe of json("foes").foes){const k=foe.id,v=FOES[k]??{};put('失名者圖鑑',k,foe.name,path(v.restored)?'恢復圖':'待核',list(path(v.blank),path(v.restored)),'','', '一般顯示');}
const count=(g:string)=>lines.filter(r=>r[0]===g);
const stats=Array.from(new Set(lines.map(r=>r[0]!))).map(g=>{
 const part=count(g),states=[...new Set(part.map(r=>r[3]))].map(s=>s+' '+part.filter(r=>r[3]===s).length).join('、');
 return '|'+g+'|'+part.length+'|'+states+'|';
}).join('\n');
const gaps=lines.filter(r=>r[3]==='缺指定圖');
const md=`# 城鎮、旅途和手札的補圖機會

從專案根目錄用 Bun 執行本目錄的 extra.ts。預設重建同目錄的 extra.md 與 extra.tsv，可用 --out=目錄 改位置。交件分支尚未合併時可加 --wheel=水車工作樹根目錄 --props=物件工作樹根目錄，兩者只查資產，不假定已接進本機畫面。

|畫面或資料|盤點列數|結果|
|---|---:|---|
${stats}

## 怎麼看這些數字

- 每列都能回到一筆遊戲內容。類別會重疊，不能累加成缺圖總數。明列專圖代號卻沒有對應成品的痕跡共 ${gaps.length} 筆，指的是正在借圖，不是畫面空白。待接表示有資產可用，還需套用交件補丁、登記圖包或檢查選圖優先順序。待核不算缺圖。
- ${zones.length} 區、${rooms} 間室內的原生物件共 ${places.length} 筆，其中 ${places.filter(o=>o.talk?.length).length} 筆有對話、${places.filter(o=>o.later?.length).length} 筆另有 later。依 ZoneScene、props、details、towns 解析一般模式基本圖，比對開箱、對手恢復及本區主線完成後的固定選圖。另用 scripts/scene-objects.ts 的 rowsOf 核對原生物件，人物待查 ${audit['人物待查']??0} 筆、借圖待查 ${audit['借圖待查']??0} 筆、其他待查 ${audit['其他待查']??0} 筆。此欄優先列出，頭像缺額或圖名匹配是規則提示，不等於每筆都需要新畫。例子是東境哨站軍旗 post-flag 目前使用燈柱。會動的姿勢、服裝、安心替身、任務注入、運行時遮擋與全排列不在此數。封路和目標是 UI 提示，不為每個指引製圖。
- 城鎮依 trace.art、artOf、settle 核對，包含掛在建築或桌上的物件。大道依 useTravel 的 bodyOf(markObject) 核對。共享同一張圖可有多列。跨區回聲按 ${routes.length} 條 routes 拆開不同結局，共用 ${icons.length} 枚小圖。Changes 手札只列變化，實景由地圖呈現。小站一站一列，列出主景、兩件物品、木章。拾得物依 finds 的三種來源逐件算，對照 ITEM，${find.placed.length} 個 placed 批號不另計。
- 旅途以對話 id 計，另有 ${mult} 個條件版本不重複算。對照 Overheard、HeardBook 與 wheel055 的 pictures。手札線索 ${threads} 條，拆成 ${count('手札線索').length-answers} 片與 ${answers} 個解答。幕間一幕一列，想一想 ${ponders} 題按結局分頁。英語題源是各年級 heard 清單，不是旁白，不要用圖洩漏單字答案。夥伴與想一想原有頭像或龍身不算情境圖。
- Clues、Tasks、Ponder、Journal 的拾得紙頁目前不傳情境圖。最後欄的原章圖檔只供回查，同章插圖不代表該線索已有配圖，不應自動展示。書庫 Reading 已有 art 入口。未盤劇本節點、任務物件與長路故事正文，另由專表處理。

## 明列的待補專圖

${gaps.map(r=>'- '+r[1]+'　'+r[6]+'。現用 '+r[4]).join('\n')||'這批已無未交的指定圖。'}

## 最值得先畫的地方

1. 石磨鎮朝東路標的舊釘孔（cl-blank/1），先只畫拆下牌子留下的痕跡。岔路旅店第六支空牌（cl-blank/4）另畫，等兩段都解鎖才能並排看。
2. 書塔 window-desk，同角度的桌上多了燈、點心盤與朝左的筆。東境哨站 post-flag 比對補丁針腳。先在行走中看原物，回訪時才開放放大比對。
3. 四年級 cl-g4-three-dots 的拓片保留看不清楚的地方，筆畫用實際字形排版校對。六年級 cl-g6-forty-sacks 的數量圖等孩子讀到分圈辦法才出現，讓程式排組，避免畫錯數量。
4. 紙頁 r3-012 只給一封正對窗外的圓洞信，先別畫製皮原因。r3-004 借鍋簿的清點結果留到讀完。手札機制先共用圖檔，條件分歧不共用結局圖。
`;
mkdirSync(out,{recursive:true});
writeFileSync(join(out,'extra.tsv'),[['類別','鍵值','地點或名稱','狀態','現圖或交件圖','摘錄','畫面建議或原規格','條件、來源或可複核原圖'],...lines].map(r=>r.join('\t')).join('\n')+'\n');
writeFileSync(join(out,'extra.md'),md);
console.log(stats);
