/** 從根目錄執行 bun assets/ref/story056/check.ts /tmp/plates [--web]。離線編輯用，含劇透。 */
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import '../../../src/ui/packs-all.ts';
import { artPacks } from '../../../scripts/art-packs.ts';
import { packsOf } from '../../../scripts/list-content.ts';
import { SCENE } from '../../../src/ui/art-list.ts';

const out = process.argv[2];
assert(out && !out.startsWith('--'), '請指定輸出目錄');
const run = Bun.spawnSync(['bun','assets/ref/story055/inventory.ts',out]);
assert.equal(run.exitCode,0,run.stderr.toString());
const table = (f:string) => readFileSync(f,'utf8').trimEnd().split('\n').slice(1).map(r=>r.split('\t'));
const nodes = table(out+'/nodes.tsv'), plan = table(out+'/plan.tsv');
const byKey = new Map(nodes.map(row=>[row[1]+'--'+row[3],row]));
const index = new Map<string,string[]>();
for(const n of nodes){
  if(!n[7]) continue;
  const key = basename(n[7],'.webp');
  const list = index.get(key)??[];
  list.push(n[1]+'--'+n[3]); index.set(key,list);
}
assert.deepEqual([...index.keys()].sort(), Object.keys(SCENE).sort(), '可見圖鍵與登記不合');
const packs=artPacks(), flat=Object.values(packs).flat(), packed=new Set(flat);
assert.equal(packed.size,flat.length,'重複分包');
const owner=new Map(Object.entries(packs).flatMap(([id,files])=>files.map(f=>[resolve(f),id])));
const web = process.argv.includes('--web');
const unique=new Map<string,string>(), same:string[]=[];
for(const [key,url] of Object.entries(SCENE)){
  const path=resolve(url);
  assert(owner.get(path)?.startsWith('scene-'),key+' 未進劇情圖包');
  const data=readFileSync(path);
  const sha=createHash('sha256').update(data).digest('hex');
  if(unique.has(sha)) same.push(key+' = '+unique.get(sha));
  unique.set(sha,key);
  if(web) assert(data.equals(readFileSync('dist/web/img/scenes/'+key+'.webp')),key+' 網頁圖片不一致');
}
const expected=new Map<string,Set<string>>();
function mark(k:string,tag:string){
  assert(byKey.has(k),'節點已變更 '+k);
  const s=expected.get(k)??new Set<string>();s.add(tag);expected.set(k,s);
}
for(const p of plan)mark(p[1]+'--'+p[3],'畫單');
for(const r of table('assets/ref/story055/main.tsv'))if(r[9]==='候選')mark(r[0]+'--'+r[2],'特寫');
for(const r of table('assets/ref/story055/side.tsv'))if(r[5]==='特寫候選')mark(r[1]+'--'+r[3],'特寫');
for(const r of nodes)if(r[4]==='passage')mark(r[1]+'--'+r[3],'閱讀');
const lines=[['圖鍵','篇名','類型','來源','進度','一般模式實際顯示段落','安心處理','圖包','位元組']];
for(const [k,s] of expected){
  const n=byKey.get(k)!;
  const present=SCENE[k], uses=index.get(k)??[];
  const state=present?(uses.length?'已接':'有檔待接'):n[7]?'共用':'待畫';
  const safety=uses.map(id=>byKey.get(id)![9]).join('、');
  lines.push([k,n[2]!,n[4]!,[...s].join('、'),state,uses.join('、'),safety,present?owner.get(resolve(present))!:'',present?String(statSync(present).size):'']);
}
writeFileSync(out+'/coverage.tsv',lines.map(l=>l.join('\t')).join('\n')+'\n');
const loose=[...new Bun.Glob('**/*.{webp,mp3}').scanSync('assets')].filter(f=>!/^(ref|maps\/(stamps|kingdom))\//.test(f)&&!packed.has(resolve('assets',f)));
const info=Object.fromEntries(['畫單','特寫','閱讀','合併去重'].map(tag=>{
  const all=lines.slice(1).filter(r=>tag==='合併去重'||r[3]?.includes(tag));
  const count=(s:string)=>all.filter(r=>r[4]===s).length;
  return [tag,{目標:all.length,已接:count('已接'),共用:count('共用'),待畫:count('待畫')}];
}));
const summary={...info,圖檔:index.size,顯示位置:nodes.filter(n=>n[7]).length,同檔:same,無正文圖篇數:table(out+'/books.tsv').filter(r=>r[4]==='0').length,試玩頁檔案估算:loose.length+Object.keys(packs).length+Object.keys(packsOf()).length,網頁已核:web};
writeFileSync(out+'/coverage.json',JSON.stringify(summary,null,2)+'\n');
console.log(summary);
