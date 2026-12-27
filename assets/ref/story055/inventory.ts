/** 從專案根目錄執行 bun assets/ref/story055/inventory.ts [輸出目錄]。編輯用，含劇透。 */
import '../../../src/ui/packs-all.ts';
import { scripts, scriptOf } from '../../../src/ui/content.ts';
import { SCENE } from '../../../src/ui/art-list.ts';
import { taleArt } from '../../../src/ui/art.ts';
import { gentle, setGentle } from '../../gentle/mode.ts';
import { basename, join, relative } from 'node:path';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const dir = process.argv[2];
const wanted = new Set([...readFileSync('docs/scene-list.md','utf8').matchAll(/^\| `((?:ch|q|m|w|s[0-9]-)[a-z0-9-]+--[a-z0-9]+)`/gm)].map(m=>m[1]!));
const briefs = new Map(readFileSync('docs/scene-list.md','utf8').split('\n').map(line=>line.split('|').map(c=>c.trim())).filter(c=>c[1]?.includes('--')).map(c=>[c[1]!.split(String.fromCharCode(96))[1],c.slice(2,-1).join(' ／ ')]));
const images = readdirSync('assets/scenes').filter(f=>f.endsWith('.webp')).map(f=>basename(f,'.webp'));
const files = ['story','quests','roads'].flatMap(folder=>readdirSync('src/content/'+folder).filter(f=>f.endsWith('.json')).map(f=>'src/content/'+folder+'/'+f));
const ids = scripts.map(s=>'chapterId' in s?s.chapterId:'questId' in s?s.questId:s.taleId);
assert.deepEqual(files.map(f=>basename(f,'.json')).sort(),[...ids].sort(),'檔案與載入劇本不一致');
const rows: string[][] = [];
const books: string[][] = [];
const source = (id:string) => id.startsWith('ch-')?'地區主線':id.startsWith('m')?'跨區主線':id.startsWith('q')?'支線':id.startsWith('s')?'小站':'路邊';
const used = new Set<string>();
const originalMode = gentle();
function resolve(safe:boolean) {
  setGentle(safe);
  const result = new Map<string,string>();
  for (const id of ids) for (const [k,n] of Object.entries(scriptOf(id).nodes)) {
    if (!['narration','line','tale','passage','close'].includes(n.type)) continue;
    const art=taleArt(id,n.type==='close'?n.page??k:k);
    if (art) {
      assert(existsSync(art),art);
      result.set(id+'--'+k,relative('.',art));
    }
  }
  return result;
}
const normal=resolve(false), safe=resolve(true);
setGentle(originalMode);
for (const id of [...ids].sort()) {
  const {nodes,title}=scriptOf(id);
  const start=rows.length;
  for(const [k,n] of Object.entries(nodes)){
    const key=id+'--'+k;
    const text=['title','text','prompt','entry'].map(field=>Reflect.get(n,field)).filter(v=>typeof v==='string').join(' ').replace(/\s+/g,' ');
    const art=normal.get(key), alt=safe.get(key);
    if(art) used.add(basename(art,'.webp'));
    const channel=['narration','line','tale','passage','close'].includes(n.type);
    const plan=wanted.has(key);
    const state=art?(basename(art,'.webp')===key?'本段圖':'共用圖'):!channel?'其他介面':plan?'清單待補':n.type==='passage'?'閱讀頁待選':n.type==='tale'?'章回頁待選':/紙條|信封|封口|火漆|帳簿|名冊|拓片|手印|腳印|刻痕|凹痕|裂縫|灰泥|補丁|針腳|繩結|缺角|缺口|水痕|墨跡|蠟痕|筆跡|指印|木牌|木斗|地圖|羽毛/.test(text)?'物證初篩':'一般文字';
    rows.push([source(id),id,title,k,n.type,state,plan?'有':'',art??'',alt??'',!art?'':alt===art?'原圖':alt?'遠景':'文字',text.slice(0,85)]);
  }
  const group=rows.slice(start);
  books.push([source(id),id,title,String(group.length),String(group.filter(r=>r[7]).length),...['清單待補','閱讀頁待選','物證初篩'].map(t=>String(group.filter(r=>r[5]===t).length))]);
}
const keys=new Set(rows.map(r=>r[1]+'--'+r[3]));
assert.equal(keys.size,rows.length);
const difference=(a:Iterable<string>,b:Set<string>)=>[...a].filter(k=>!b.has(k));
const count=(rs:string[][],i:number)=>Object.fromEntries([...new Set(rs.map(r=>r[i]).filter(Boolean))].sort().map(k=>[k,rs.filter(r=>r[i]===k).length]));
const planned = rows.filter(r=>r[6]).map(r=>{
  const key=r[1]+'--'+r[3];
  const status=!SCENE[key]?'未交圖':used.has(key)?'已可選圖':'已交待接';
  return [...r.slice(0,5),status,briefs.get(key)??'',r[10]!];
});
const reading=rows.filter(r=>r[4]==='passage').map(r=>{
  const page=scriptOf(r[1]!).nodes[r[3]!]!;
  assert(page.type==='passage');
  const kind=r[7]?'已有圖':/地圖|路線|方位|星圖|行軍圖|平面圖/.test(page.title)?'位置與方向':/簿|帳|表|清單|名冊|統計|價錢|記錄|紀錄/.test(page.title)?'簿冊與數量':/信|紙條|便條|命令|派遣單|告示|日記|字條/.test(page.title)?'信件與文書':/拓片|痕|印子|背面|裂|缺口|擦掉|泥漬|摺痕/.test(page.text)?'檢查痕跡':'其他閱讀';
  return [...r.slice(0,4),page.title,kind,r[10]!];
});
const summary={
  篇數:books.length,節點:rows.length,圖檔:images.length,登記:Object.keys(SCENE).length,實用圖檔:used.size,未登記:difference(images,new Set(Object.keys(SCENE))),未引用:difference(images,used),
  清單:wanted.size,清單無對應:difference(wanted,keys),清單圖檔:count(planned,5),閱讀頁:count(reading,5),
  頁型:count(rows,4),有圖頁型:count(rows.filter(r=>r[7]),4),選圖:count(rows,5),安心:count(rows,9),
  分組:[...new Set(books.map(r=>r[0]))].map(g=>{
    const part=rows.filter(r=>r[0]===g);
    return [g,books.filter(r=>r[0]===g).length,books.filter(r=>r[0]===g&&r[4]==='0').length,part.length,part.filter(r=>r[7]).length,count(part,5)];
  })
};
console.log(JSON.stringify(summary,null,2));
if (dir) {
  mkdirSync(dir,{recursive:true});
  function table(name:string,cols:string,data:string[][]){
    const lines=data.map(r=>r.map(cell=>cell.replace(/[\t\r\n]+/g,' ')).join('\t'));
    writeFileSync(join(dir,name+'.tsv'),[cols.split(' ').join('\t'),...lines,''].join('\n'));
  }
  table('plan','來源 篇號 篇名 節點 類型 畫稿 既有需求 原文摘錄',planned);
  table('reading','來源 篇號 篇名 節點 頁名 取景初篩 原文摘錄',reading);
  table('nodes','來源 篇號 篇名 節點 類型 盤點 既有清單 一般選圖 安心選圖 安心處理 摘錄',rows);
  table('books','來源 篇號 篇名 節點 有圖 清單待補 閱讀頁待選 物證初篩',books);
  writeFileSync(join(dir,'counts.json'),JSON.stringify(summary,null,2)+'\n');
}
