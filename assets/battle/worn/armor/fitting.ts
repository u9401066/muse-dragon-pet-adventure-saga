/** 單件修正量。戰鬥以 720 寬畫布為準，走路用 256 寬，同朝向所有步態共用。 */
export const limits = { x: [-32,32], y: [-32,32], width: [65,140], length: [65,140], drift: [-32,32], slope: [-30,30] } as const;
export type Adjustment = { [K in keyof typeof limits]: number };
export type Fittings = Record<string, Partial<Record<string,Adjustment>>>;
export const neutral: Adjustment = {x:0,y:0,width:100,length:100,drift:0,slope:0};
export const poses = ['idle','windup','attack','guard','hurt'] as const;
export const directions = ['front','side','back'] as const;
export const cuts = [...poses,...poses.map(p=>'helm-'+p),...directions];

function record(value:unknown):value is Record<string,unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

/** 編輯器與匯入指令共用。拒絕未知裝備、姿勢和欄位，避免誤套其他版本。 */
export function validate(value:unknown, ids:string[]): asserts value is Fittings {
  if (!record(value)) throw Error('格式不符，請選擇試衣間匯出的校正檔');
  for (const [id,parts] of Object.entries(value)) {
    if (!ids.includes(id) || !record(parts)) throw Error('找不到這件鎧甲「'+id+'」');
    for (const [part,entry] of Object.entries(parts)) {
      if (!cuts.includes(part) || !record(entry) || Object.keys(entry).length!==Object.keys(limits).length)
        throw Error('姿勢或欄位有誤「'+part+'」');
      for (const [k,[lo,hi]] of Object.entries(limits)) {
        const n=entry[k];
        if (typeof n!=='number' || !Number.isInteger(n) || n<lo || n>hi) throw Error(part+' 的 '+k+' 超出範圍');
      }
    }
  }
}
