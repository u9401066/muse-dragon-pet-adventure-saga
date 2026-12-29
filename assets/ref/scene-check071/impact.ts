/** 美術簽的是原稿，場景簽的是畫面。只列出必須回看的位置，不代替人簽核。 */
type Asset = { file:string; sha:string; state:string; context?:string };
type Placement = { id:string; file:string|null; stand:unknown };
type Scene = { id:string; signature:string; places:Placement[]; gates:{id:string;reachable:boolean}[] };
type Change = { scene:string; id:string; file?:string|undefined; signature:string };
export type Snapshot = { version:1; scenes:Record<string,string>; variants:Record<string,string>; art:Record<string,string> };

export function impact(assets:Asset[], scenes:Scene[], changes:Change[], status:Map<string,string>, old?:Snapshot) {
  if (old && old.version!==1) throw Error('請用同版本的場景快照比對');
  const files = new Map(assets.map(a=>[a.file,a]));
  const current:Snapshot={version:1,scenes:{},variants:{},art:{}};
  const queue=new Map<string,{scene:string;objects:Set<string>;files:Set<string>;why:Set<string>}>();
  function add(scene:string,reason:string,id?:string,file?:string|null) {
    let row=queue.get(scene);
    if(!row){row={scene,objects:new Set(),files:new Set(),why:new Set()};queue.set(scene,row);}
    row.why.add(reason);
    if(id)row.objects.add(id);
    if(file)row.files.add(file);
  }
  const byFile=new Map<string,Set<string>>();
  function link(scene:string,id:string,file?:string|null) {
    if(!file)return;
    const locations=byFile.get(file)??new Set<string>();locations.add(scene);byFile.set(file,locations);
    const art=files.get(file);
    if(!art){add(scene,'找不到圖檔',id,file);return;}
    const stamp=art.sha+'/'+(art.context??'');
    current.art[file]=stamp;
    if(old && old.art[file]!==stamp) add(scene,'圖檔或用途改變',id,file);
    if(['new','review','image-changed','context-changed'].includes(art.state)) add(scene,'原圖待審或待修',id,file);
  }
  for(const s of scenes) {
    current.scenes[s.id]=s.signature;
    if(old && old.scenes[s.id]!==s.signature)add(s.id,'場景版本改變');
    const verdict=status.get(s.id);
    if(verdict!=='實景通過')add(s.id,verdict??'尚無實景紀錄');
    for(const g of s.gates)if(!g.reachable)add(s.id,'出入口不通',g.id);
    for(const p of s.places){
      if(!p.stand)add(s.id,'待查站位',p.id,p.file);
      link(s.id,p.id,p.file);
    }
  }
  for(const v of changes) {
    const key=v.scene+'/'+v.id;
    if(key in current.variants)throw Error('任務物件識別重複 '+key);
    current.variants[key]=v.signature;
    if(!old || old.variants[key]!==v.signature)add(v.scene,old?'任務物件或條件改變':'任務物件初次建檔',v.id,v.file);
    link(v.scene,v.id,v.file);
  }
  if(old){
    for(const id of Object.keys(old.scenes))if(!(id in current.scenes))add(id,'場景已移除');
    for(const key of Object.keys(old.variants))if(!(key in current.variants))add(key.slice(0,key.lastIndexOf('/')),'任務物件已移除',key.split('/').at(-1));
  }
  return {snapshot:current, byFile:Object.fromEntries([...byFile].map(([k,v])=>[k,[...v].sort()])),
    queue:[...queue.values()].map(r=>({scene:r.scene,why:[...r.why],files:[...r.files],objects:[...r.objects]})).sort((a,b)=>a.scene.localeCompare(b.scene))};
}
