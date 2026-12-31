import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export type Mark = {
  file: string; sha: string; context: string;
  /** 本張的驗收依賴正文外緣效果。 */
  paperEdge?: true;
  status: 'pass' | 'review' | 'screened'; note: string; reviewer: string;
};
type Evidence = Pick<Mark,'file'|'sha'|'context'> & {state: string};

export function verify(input: string, reviewer: string, entries: Evidence[], motion: boolean, reopen: boolean): Mark[] {
  const current = new Map(entries.map(e => [e.file,e]));
  const marks: Mark[] = JSON.parse(input);
  if (!reviewer.trim() || !Array.isArray(marks) || !marks.length) throw Error('請指定 --reviewer 並提供非空審查清單');
  const seen = new Set<string>();
  return marks.map(({file,sha,context,status,note}) => {
    const entry = current.get(file);
    if (!entry || entry.sha!==sha || entry.context!==context || seen.has(file) ||
        !['pass','review','screened'].includes(status) || typeof note!=='string' || !note.trim())
      throw Error('缺圖、版本變更、未填判斷或重複 '+file);
    if (motion && (status==='pass' && !['落腳','轉向','循環'].every(k=>note.includes(k))))
      throw Error('動態通過需分述落腳、轉向與循環 '+file);
    if (!reopen && (entry.state==='pass' || (status==='screened' && ['screened','review'].includes(entry.state))))
      throw Error('已有審查結果，請確認是否需要 --reopen '+file);
    seen.add(file);
    return {file,sha,context,status,note:note.trim(),reviewer:reviewer.trim()};
  }).sort((a,b)=>a.file.localeCompare(b.file));
}

export function section(file: string): string {
  if (file.startsWith('assets/maps/ways085/')) return 'ways085';
  if (file.startsWith('assets/scenes/')) return 'pages';
  if (/^assets\/(avatars\/|portraits\/|map\/npc-|ref\/cast070\/)/.test(file)) return 'cast';
  if (file.startsWith('assets/battle/worn/')) return 'worn';
  if (file.startsWith('assets/battle/')) return 'battle';
  if (file.startsWith('assets/items/')) return 'goods';
  if (file.startsWith('assets/map/streets/')) return 'streets';
  return file.startsWith('assets/map/')?'world':'other';
}

// 完整核對後才回填。沿用原分冊及列序，新圖附在末尾，避免改掉同事的紀錄。
export function apply(marks: Mark[], target: (file:string)=>string, snapshots: Map<string,string>) {
  const edits = new Map<string,Map<string,string>>();
  for (const mark of marks) {
    const path = target(mark.file), batch = edits.get(path) ?? new Map<string,string>();
    batch.set(mark.file,JSON.stringify(mark));
    edits.set(path,batch);
  }
  const writes=new Map<string,string>();
  for (const [path,batch] of edits) {
    const source=existsSync(path)?readFileSync(path,'utf8'):'';
    if(source!==(snapshots.get(path)??''))throw Error('審查紀錄已更新，請重跑 '+path);
    const lines=source.split('\n').filter(Boolean).map(line=>{
      const key=JSON.parse(line).file, update=batch.get(key);
      batch.delete(key);
      return update??line;
    });
    writes.set(path,[...lines,...batch.values()].join('\n')+'\n');
  }
  for (const [path,text] of writes) {
    mkdirSync(dirname(path),{recursive:true});
    const tmp=path+'.'+process.pid+'.tmp';
    writeFileSync(tmp,text,{flag:'wx'});
    renameSync(tmp,path);
  }
}
