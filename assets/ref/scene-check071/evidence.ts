import {digest} from './contract.ts';
export type Decision = {id:string,signature:string,reviewer:string,note:string,
  status:'pass'|'review',shots:string[],checks:string[]};
export const checks=['比例與接地','出入口與尋路','前後遮擋','光影與材質','手機辨識'];
/** 必須看過實機或引擎畫面。機器只驗證證據仍在，不替審查員評圖。 */
export function verify(s:{id:string,signature:string}, record:Decision|undefined, read:(file:string)=>Buffer|undefined) {
  if(!record)return '待實景複核';
  if(s.id!==record.id||record.signature!==s.signature)return '擺位或素材已變';
  if(!record.reviewer.trim()||!record.note.trim()||!record.shots.length)return '缺審查資料';
  for(const shot of record.shots){
    if(!/^[0-9a-f]{64}\.(jpg|webp|png)$/.test(shot))return '截圖檔名錯誤';
    const data=read(shot);
    if(!data||digest(data)!==shot.split('.')[0])return '缺圖或截圖已變';
  }
  if(record.status==='review')return '待修';
  return record.status==='pass'&&checks.every(c=>record.checks.includes(c))?'實景通過':'缺審查項目';
}
