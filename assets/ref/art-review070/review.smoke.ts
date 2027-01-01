import { test,expect } from 'bun:test';
import { mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join,dirname } from 'node:path';
import { motions } from './motion.ts';

test('野外分肢照三向八格取圖，格子尺寸改變會攔下',()=>{
  const file='assets/map/field-motion/walk-straw-guard.webp';
  const check=(width:number)=>motions([{file,sha:'a',context:'b',dim:[width,504]}],new Map())[0]!;
  expect(check(1360)).toMatchObject({columns:8,rows:3,frames:8,paths:[file,file,file],alert:''});
  expect(check(1368).alert).toContain('分格');
});

test('未變更不重審。改台詞只重查該頁，人物有改則整組重查，舊簽核失效',()=>{
  const dir=mkdtempSync(join(tmpdir(),'qa070-'));
  const save=(p:string,s:string)=>{const f=join(dir,p);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,s);};
  const run=(...args:string[])=>Bun.spawnSync([process.execPath,join(import.meta.dir,'review.ts'),'--out','out',...args],{cwd:dir});
  const rows=(name:string)=>readFileSync(join(dir,'out',name+'.jsonl'),'utf8').split('\n').filter(Boolean).map(s=>JSON.parse(s));
  const page='assets/scenes/q7-test--a.webp', npc='assets/map/npc-lee.webp', side='assets/map/npc-lee-side.webp';
  const story=(text:string)=>save('src/content/quests/q7-test.json',JSON.stringify({nodes:{a:{text},b:{text:'留住'}}}));
  const verify=['--reviewer','test','--decisions','marks.json'];
  try{
    save('docs/style.md','保留 WORLD §6 的字數、分級與閱讀題規則。');
    save(page,'same');save('assets/scenes/q7-test--b.webp','same');save(npc,'front');save(side,'side');story('雨天');
    expect(run().exitCode).toBe(0);
    expect(rows('duplicates')).toHaveLength(1);
    const initial=rows('queue');
    expect(initial).toHaveLength(4);
    save('marks.json',JSON.stringify(initial.map(r=>({...r,status:'pass',note:'測試'}))));
    expect(run(...verify).exitCode).toBe(0);
    expect(run(...verify,'--apply').exitCode).toBe(0);
    expect(run(...verify,'--apply').exitCode).not.toBe(0);
    expect(run().exitCode).toBe(0);expect(rows('queue')).toEqual([]);
    const rule='保留 WORLD §6 的分級與閱讀題規則；故事沒有字數上限。';
    save('docs/style.md',rule);
    expect(run().exitCode).toBe(0);expect(rows('queue')).toEqual([]);
    save('docs/style.md',rule+'畫面要看見木紋。');
    expect(run().exitCode).toBe(0);expect(rows('changes')).toHaveLength(4);
    save('docs/style.md',rule);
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

test('初篩與原畫、步態分開，退件不可被初篩覆蓋，換播放程式只重驗動作',()=>{
  const dir=mkdtempSync(join(tmpdir(),'motion-'));
  const save=(p:string,s:string|Buffer)=>{const f=join(dir,p);mkdirSync(dirname(f),{recursive:true});writeFileSync(f,s);};
  const run=(...args:string[])=>Bun.spawnSync([process.execPath,join(import.meta.dir,'review.ts'),'--out','out',...args],{cwd:dir}).exitCode;
  const rows=(name:string)=>readFileSync(join(dir,'out',name+'.jsonl'),'utf8').split('\n').filter(Boolean).map(s=>JSON.parse(s));
  const apply=(mode:string)=>run(mode,'batch.json','--reviewer','test','--apply');
  const mark=(batch:unknown[])=>save('batch.json',JSON.stringify(batch));
  const npc='assets/map/folk066/anno.webp';
  try {
    save(npc,readFileSync(join(import.meta.dir,'../../map/folk066/anno.webp')));
    expect(run('--motion-board')).toBe(0);
    const pic=rows('queue')[0], step=rows('motion-queue')[0];
    mark([{...pic,status:'screened',note:'看過剪影'}]);
    expect(apply('--decisions')).toBe(0);
    expect(run()).toBe(0);expect(rows('screen-queue')).toEqual([]);
    expect(rows('queue')[0].state).toBe('screened');
    mark([{...pic,status:'review',note:'腕部待查'}]);
    expect(apply('--decisions')).toBe(0);
    mark([{...pic,status:'screened',note:'看過剪影'}]);
    expect(apply('--decisions')).not.toBe(0);
    mark([{...pic,status:'pass',note:'放大確認袖口正常'}]);
    expect(apply('--decisions')).toBe(0);
    expect(run()).toBe(0);expect(rows('motion-queue')).toHaveLength(1);
    mark([{...step,status:'pass',note:'只看剪影'}]);
    expect(apply('--motion-decisions')).not.toBe(0);
    mark([{...step,status:'pass',note:'落腳對齊，轉向連續，循環無跳動'}]);
    expect(apply('--motion-decisions')).toBe(0);
    expect(run()).toBe(0);expect(rows('motion-queue')).toEqual([]);
    const dragon='assets/map/party/frames/dragon', clock='src/ui/world/gait-clock.ts';
    for(const dir of ['side','front','back']){
      const path=dragon+'/dragon-'+dir+'.webp';
      save(path,readFileSync(join(import.meta.dir,'../../../',path)));
    }
    save(clock,'原步幅');
    expect(run()).toBe(0);
    mark(rows('queue').map(r=>({...r,status:'pass',note:'三面龍翼完整'})));
    expect(apply('--decisions')).toBe(0);
    const party=rows('motion-queue');
    expect(party.map(r=>r.file)).toEqual([dragon]);
    mark(party.map(r=>({...r,status:'pass',note:'落腳對齊，轉向連續，循環無跳動'})));
    expect(apply('--motion-decisions')).toBe(0);
    expect(run()).toBe(0);expect(rows('motion-queue')).toEqual([]);
    save(clock,'只改隊伍的縱向步幅');
    expect(run()).toBe(0);
    expect(rows('motion-queue').map(r=>[r.file,r.state])).toEqual([[dragon,'context-changed']]);
    expect(rows('queue')).toEqual([]);
    save(clock,'原步幅');
    save('src/ui/world/gait.ts','改了步幅');
    expect(apply('--motion-decisions')).not.toBe(0);
    expect(rows('motion-queue').map(r=>[r.file,r.state])).toEqual([[npc,'context-changed'],[dragon,'context-changed']]);
    expect(rows('queue')).toEqual([]);
  } finally {rmSync(dir,{recursive:true,force:true});}
},30000);
