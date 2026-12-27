import { test,expect } from 'bun:test';
import { mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join,dirname } from 'node:path';

test('未變更不重審。改台詞只重查該頁，人物有改則整組重查，舊簽核失效',()=>{
  const dir=mkdtempSync(join(tmpdir(),'qa070-'));
  const save=(p:string,s:string)=>{const f=join(dir,p);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,s);};
  const run=(...args:string[])=>Bun.spawnSync([process.execPath,join(import.meta.dir,'review.ts'),'--out','out',...args],{cwd:dir});
  const rows=(name:string)=>readFileSync(join(dir,'out',name+'.jsonl'),'utf8').split('\n').filter(Boolean).map(s=>JSON.parse(s));
  const page='assets/scenes/q7-test--a.webp', npc='assets/map/npc-lee.webp', side='assets/map/npc-lee-side.webp';
  const story=(text:string)=>save('src/content/quests/q7-test.json',JSON.stringify({nodes:{a:{text},b:{text:'留住'}}}));
  const verify=['--reviewer','test','--decisions','marks.json'];
  try{
    save(page,'same');save('assets/scenes/q7-test--b.webp','same');save(npc,'front');save(side,'side');story('雨天');
    expect(run().exitCode).toBe(0);
    expect(rows('duplicates')).toHaveLength(1);
    const initial=rows('queue');
    expect(initial).toHaveLength(4);
    save('marks.json',JSON.stringify(initial.map(r=>({...r,status:'pass',note:'測試'}))));
    expect(run(...verify).exitCode).toBe(0);
    save('assets/ref/art-review070/records/test.jsonl',readFileSync(join(dir,'out/verified.jsonl'),'utf8'));
    expect(run().exitCode).toBe(0);expect(rows('queue')).toEqual([]);
    story('晴天');expect(run(...verify).exitCode).not.toBe(0);
    expect(rows('changes').map(r=>[r.file,r.state])).toEqual([[page,'context-changed']]);
    save(side,'new pose');expect(run().exitCode).toBe(0);
    expect(rows('changes')).toHaveLength(3);
    expect(rows('changes').find(r=>r.file===npc).state).toBe('context-changed');
    expect(rows('changes').find(r=>r.file===side).state).toBe('image-changed');
    rmSync(join(dir,npc));expect(run().exitCode).toBe(0);
    expect(rows('missing')).toEqual([npc]);
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('網頁檔名可變，內容換過不能算同一張，未審的圖不列入審核交班表',async()=>{
  const {coverage}=await import('./coverage.ts');
  const dir=mkdtempSync(join(tmpdir(),'qa-web-'));
  try {
    const sha=new Bun.CryptoHasher('sha256').update('船').digest('hex');
    const boat={file:'assets/boat.webp',sha,state:'pass',reviewer:'A',group:'map',source:'local',note:'船身、帆與「船」相符'};
    expect(()=>coverage(dir,dir,[],[])).toThrow('網頁入口');
    writeFileSync(join(dir,'index.html'),'');
    writeFileSync(join(dir,'b302.webp'),'船');
    coverage(dir,dir,[boat,{...boat,file:'assets/other.webp',sha:'old'},
      {...boat,file:'assets/ref/mock.webp'},{...boat,file:'assets/skip.webp',reviewer:undefined}],['assets/gone.webp']);
    const csv=readFileSync(join(dir,'coverage.csv'),'utf8');
    expect(csv).toContain('已入包');
    expect(csv).toContain('b302.webp');
    expect(csv).toContain('未找到相同圖檔');
    expect(csv).toContain('參考圖入包');
    expect(csv).toContain('缺原圖');
    expect(csv).not.toContain('skip.webp');
  }finally{rmSync(dir,{recursive:true,force:true});}
});
