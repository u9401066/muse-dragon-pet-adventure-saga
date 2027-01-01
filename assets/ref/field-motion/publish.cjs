// node assets/ref/field-motion/publish.cjs [只更新的 id ...]。逐種在不同程序產圖，釋放暫存畫布。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const {roamers}=require('../../../src/content/haunts.json');
const pilot={'straw-guard':'knight','lost-courier-horse':'horse','windless-griffin':'griffin'};
const target=path.resolve(__dirname,'../../map/field-motion');
const book=path.join(__dirname,'motion-index.ndjson');
const old=fs.existsSync(book)?fs.readFileSync(book,'utf8').trim().split('\n').map(s=>JSON.parse(s)):[];
const rows=[],imports=[],lines=[];
const ids=process.argv.slice(2);
fs.mkdirSync(target,{recursive:true});
for(const {id} of roamers){
  const name=pilot[id]??id, recipe=path.join(__dirname,name+'.cjs');
  const last=old.find(r=>r.id===id);
  if(!fs.existsSync(recipe)&&!last&&!ids.includes(id))continue;
  if(ids.length&&!ids.includes(id)&&!last)continue;
  const src=require(recipe);
  assert.equal(src.id,id);
  const asset='walk-'+id+'.webp';
  const hash=createHash('sha256');
  for(const f of ['bake.cjs',name+'.cjs','views/'+id+'.webp','../../foes/'+id+'-blank.webp',...(src.includes??[])])
    hash.update(fs.readFileSync(path.resolve(__dirname,f)));
  const source=hash.digest('hex');
  let meta=last;
  if(!ids.length||ids.includes(id)){
    meta=JSON.parse(execFileSync(process.execPath,[path.join(__dirname,'bake.cjs'),name],{encoding:'utf8'}));
    meta.source=source;
    meta.sha256=createHash('sha256').update(fs.readFileSync(path.join(target,asset))).digest('hex');
    console.log(id,meta.bytes,meta.w,meta.h);
  }
  assert.equal(meta.source,source,id+' 請重算');
  const {w,h,tall}=meta, key='s'+rows.length;
  imports.push("import "+key+" from './"+asset+"';");
  lines.push("  ['"+id+"', { url: "+key+", w: "+w+", h: "+h+", tall: "+tall+", right: "+!!src.right+" }],");
  rows.push(meta);
}
for(const id of ids)assert(rows.some(r=>r.id===id),id);
fs.writeFileSync(book,rows.map(c=>JSON.stringify(c)).join('\n')+'\n');
fs.writeFileSync(path.join(target,'sheet.ts'),['/** 由 assets/ref/field-motion/publish.cjs 產生，依側、正、背各八格。 */',...imports,'','export const motionSheets = new Map<string, { url: string; w: number; h: number; tall: number; right: boolean }>([',...lines,']);',''].join('\n'));
