/** 繁中共讀清單。從儲存庫根目錄執行，參數依次為本次、前次已審的版本。只讀取提交。 */
import { execFileSync } from 'node:child_process';
import ts from 'typescript';
import { suspects } from '../../../scripts/check-lines.ts';

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
const resolve = (s: string) => git('rev-parse', '--verify', '--end-of-options', s+'^{commit}').trim();
const head = resolve(Bun.argv[2] ?? 'origin/main');
const base = Bun.argv[3] ? resolve(Bun.argv[3]) : '';
const include = (p: string) => /^(src\/content|data\/(questions|knowledge))\/.*\.json$|^docs\/novel\/.*\.md$/.test(p)
  || (/^(src|assets|daemon)\/.*\.tsx?$/.test(p) && !/\.smoke\.ts$|^assets\/ref\//.test(p));
const list = (ref: string) => git('ls-tree','-rz','--name-only',ref).split('\0').filter(include);
const changed = base ? new Set(git('diff','--no-renames','--name-only','-z',base,head).split('\0')) : undefined;
const wanted = (p: string) => !changed || changed.has(p);
const paths = list(head).filter(wanted), oldPaths = base ? list(base).filter(wanted) : [];
type Item = { key:string; text:string; role:string; flags:string[] };
const stats = new Map<string, number>();
function extract(file: string, body: string) {
  const out = new Map<string,Item>();
  const copies = new Map<string,number>();
  function put(key: string, text: string, role = '', kind = '') {
    if (!/\p{Script=Han}/u.test(text)) return;
    const flags = ['line','narration'].includes(kind) ? suspects(text,kind === 'line') : [];
    if (/嗓子|腦袋|老半天|跟前(?!面|[一二三四五六七八九十幾])|頭疼|肚子疼|立馬|趕緊|曉得|默認|信息|加載|登錄|屏幕|反饋|視頻|台灣|濕|污|裏|爲/.test(text)) flags.push('臺灣用語或字形');
    if (role === 'dragon' && (kind === 'line' || key.endsWith('.dragon') || key.includes('.lines[')) && /您/.test(text)) flags.push('幼龍的稱呼');
    if (/你(?:忽然|終於|這才)(?:懂|明白|知道)|你一點也沒有辦法|這讓你明白|你學會了|真正的[^。，]{1,10}不是/.test(text)) flags.push('旁白是否代答');
    // 程式和小說常插入一行就讓後面所有行號改變，依同檔原文與出現次數排除位移。
    let id = key;
    if (!file.endsWith('.json')) {
      const n = (copies.get(text) ?? 0) + 1;
      copies.set(text,n);
      id = n+'-'+text;
    }
    out.set(id,{key,text,role,flags});
  }
  function read(v: unknown, path:string, role = '') {
    if (typeof v === 'string') return put(path,v,role);
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) {
      const used = new Set<string>();
      v.forEach((a,i) => {
        const key = String(a?.id ?? a?.object ?? i);
        let tag = key;
        while(used.has(tag)) tag += '#' + i;
        used.add(tag);
        read(a,path+'['+tag+']',role);
      });
      return;
    }
    const obj = v as Record<string,unknown>;
    const who = String(obj.speaker ?? obj.who ?? obj.object ?? role);
    for (const [k,child] of Object.entries(obj)) {
      if (/^(sources?|url|en)$/.test(k)) continue;
      const id = path ? path+'.'+k : k;
      if (k === 'text' && typeof child === 'string') put(id,child,who,String(obj.type));
      else read(child,id,k === 'dragon' ? k : who);
    }
  }
  if (file.endsWith('.json')) read(JSON.parse(body),'');
  else if (file.endsWith('.md')) body.split('\n').forEach((s,i)=>put('行'+(i+1),s));
  else if (/\p{Script=Han}/u.test(body)) {
    const f = ts.createSourceFile(file,body,ts.ScriptTarget.Latest);
    function visit(n:ts.Node) {
      if (ts.isStringLiteralLike(n) || ts.isJsxText(n) || ts.isTemplateMiddle(n) || ts.isTemplateHead(n) || ts.isTemplateTail(n)) {
        const pos = f.getLineAndCharacterOfPosition(n.getStart(f));
        put('行'+(pos.line+1)+'欄'+(pos.character+1),n.text);
      }
      ts.forEachChild(n,visit);
    }
    visit(f);
  }
  return out;
}
// 依 Git 回報的位元組長度切出 UTF-8 原文，避免逐一啟動 Git。
function snapshot(ref:string, files:string[]) {
  const rows = new Map<string,ReturnType<typeof extract>>();
  if (!files.length) return rows;
  const raw = execFileSync('git',['cat-file','--batch'],{ input:files.map(p=>ref+':'+p+'\n').join(''), maxBuffer:128*1024*1024 });
  let start=0;
  for(const file of files) {
    const e=raw.indexOf(10,start), len=Number(raw.toString('utf8',start,e).split(' ')[2]);
    if(!Number.isSafeInteger(len)) throw Error('無法讀取 '+file);
    rows.set(file,extract(file, raw.toString('utf8',e+1,e+1+len)));
    start=e+len+2;
  }
  return rows;
}
const prev=snapshot(base,oldPaths), now=snapshot(head,paths);
const row = (...cells:string[]) => console.log(cells.map(s=>s.replace(/[\t\r\n]+/g,' ')).join('\t'));
row('比對','檔案','段落','說話者或物件','待核對','前版原文','本版原文');
for(const file of new Set([...paths,...oldPaths])) {
  const a=prev.get(file), b=now.get(file);
  for (const key of new Set([...(b?.keys()??[]),...(a?.keys()??[])])) {
    const old=a?.get(key), next=b?.get(key);
    if (old?.text===next?.text && old?.role===next?.role) continue;
    const state = !base ? '基準' : !old ? '新增' : !next ? '移除' : '修改';
    stats.set(state,(stats.get(state)??0)+1);
    if (next?.flags.length) stats.set('有提示',(stats.get('有提示')??0)+1);
    if (base || next?.flags.length) row(state,file,next?.key??old!.key,next?.role??old?.role??'',next?.flags.join('、')??'',old?.text??'',next?.text??'');
  }
}
console.error({本版:head,前版:base,檔案:new Set([...paths,...oldPaths]).size,...Object.fromEntries(stats)});
