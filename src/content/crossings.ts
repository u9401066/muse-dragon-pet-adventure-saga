import laid from './maps/kingdom-laid.json';
/** 橋的名字與詩句。橋面怎麼走在 engine/bridges.ts */
export interface Crossing { id: string; name: string; verse: string; material: 'stone' | 'wood' }
const gate = (id: string, name: string, verse: string, stone = false): Crossing =>
  ({ id, name, verse, material: stone ? 'stone' : 'wood' });
/** 以固定代號存檔，河流順序和畫面尺寸都不影響已喚回的名字。 */
// 橋址取現役道路與河心的交會點，座標僅用來選定附近的道路，橋頭依水面重算。
// 匯流橋和奉茶橋只隔一小段河灘，不能用同一個查找半徑猜名字。
export const feederSites: [number, number, Crossing][] = [
  [575.01,706.05,gate('grain-cart','糧車橋','兩道車轍一深一淺')],
  [578.02,638.77,gate('wheel','聽磨橋','隔著溪水聽磨聲')],
  [675.54,754.52,gate('confluence','匯流橋','兩溪的水在這裡碰頭')],
  [575.57,652.45,gate('rice-husk','穀殼橋','風吹穀殼落溪面',true)],
  [591.34,908.16,gate('reed','蘆花橋','蘆花沾了半船白')],
  [538.82,881.35,gate('south-inn','歸店橋','過了橋就聞到飯香')],
  [355.75,1053.70,gate('ridge-ford','山腳橋','山腳下的溪水流進湖')],
];
export const sites: [number, number, Crossing][] = [
  [343,691,gate('paper','抄紙橋','竹簾撈起一張紙')],
  [191,851,gate('rain','聽雨橋','雨敲橋板人過溪')],
  [679,753,gate('tea','奉茶橋','涼茶留給趕路人')],
  [800,669,gate('persimmon','柿風橋','山風吹乾竹篩上的柿子')],
  [689,811,gate('arch','石弓橋','水裡也有半輪月',true)],
  [865,945,gate('ferry','舊渡橋','渡船歇在樟樹下')],
  [874,1027,gate('bell','繫鐘橋','過橋先聽一聲鐘')],
  [669,861,gate('study','習字橋','橋頭石上學寫字')],
  ...feederSites,
];
export const towns: Partial<Record<string, Crossing>> = {
  millstone: gate('mill','石磨橋','水車轉動石磨響',true),
  'parchment-mill': gate('pulp','漉紙橋','日頭晒暖一院紙'),
  'star-tower': gate('frost','霜星橋','橋上結霜慢慢走'),
};
/** 只在新路網使用。三處踏石沒有橋牌，走過去不問名字。 */
export const newGates = new Map([
  gate('pear-gate','關下橋','白花落在馬車上',true),
  gate('gale-span','風切橋','風吹草低見橋頭'),
  gate('upper-royal','上河橋','溪水一夜長三尺'),
  gate('fifth-long','斷石橋','等到水退再過河',true),
  gate('bay-mouth','河口橋','潮來船到橋頭',true),
  gate('second-arch','雙月橋','水裡一輪天上一輪',true),
].map(b=>[b.id,b]));
export const flagOf = (b: Crossing) => 'bridge:'+b.id;
export const bridgeFlags = new Set([...sites.map(s=>flagOf(s[2])),...Object.values(towns).map(b=>flagOf(b!))]);

// 存檔只認現役過水點，避免舊版手札多出尚未鋪設的橋。
for (const {id} of (laid as {bridges?:{id:string}[]}).bridges ?? []) {
  const b = newGates.get(id);
  if (b) bridgeFlags.add(flagOf(b));
}
