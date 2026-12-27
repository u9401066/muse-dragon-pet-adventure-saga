type Kind = 'bridge' | 'stream' | 'pond' | 'shore' | 'dry' | 'sea';

// 與 Realm.spots 一樣從 0 起算。只列需要接水或鋪沙岸的地標，逐點對照見 tales.md。
// 麥田裡的碼頭已離水，老石橋正在清圳，船夫告狀在路口。井、染桶和紙槽只留器物內的水。
const waters: readonly Readonly<Partial<Record<number, Kind>>>[] = [
  { 0:'stream', 1:'bridge' },
  {},
  { 3:'pond', 6:'stream' },
  { 0:'stream', 2:'stream', 4:'pond', 5:'stream' },
  { 0:'shore', 1:'sea', 3:'shore', 4:'shore', 5:'sea', 6:'shore', 7:'shore', 8:'shore', 9:'sea' },
];

export function kind(region: number, fork: number): Kind {
  return waters[region]?.[fork] ?? 'dry';
}
