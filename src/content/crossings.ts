/** 橋的名字與詩句。橋面怎麼走在 assets/map/crossings070/bridges.ts */
export interface Crossing { id: string; name: string; verse: string; material: 'stone' | 'wood' }
const gate = (id: string, name: string, verse: string, stone = false): Crossing =>
  ({ id, name, verse, material: stone ? 'stone' : 'wood' });
/** 以固定代號存檔，河流順序和畫面尺寸都不影響已喚回的名字。 */
export const sites: [number, number, Crossing][] = [
  [343,691,gate('paper','抄紙橋','竹簾撈起一張紙')],
  [191,851,gate('rain','聽雨橋','雨敲橋板人過溪')],
  [679,753,gate('tea','奉茶橋','涼茶留給趕路人')],
  [800,669,gate('persimmon','柿風橋','山風吹乾竹篩上的柿子')],
  [689,811,gate('arch','石弓橋','水裡也有半輪月',true)],
  [865,945,gate('ferry','舊渡橋','渡船歇在樟樹下')],
  [874,1027,gate('bell','繫鐘橋','過橋先聽一聲鐘')],
  [669,861,gate('study','習字橋','橋頭石上學寫字')],
];
export const towns: Partial<Record<string, Crossing>> = {
  millstone: gate('mill','石磨橋','水車轉動石磨響',true),
  'parchment-mill': gate('pulp','漉紙橋','日頭曬暖一院紙'),
  'star-tower': gate('frost','霜星橋','橋上結霜慢慢走'),
};
export const flagOf = (b: Crossing) => 'bridge:'+b.id;
export const bridgeFlags = new Set([...sites.map(s=>flagOf(s[2])),...Object.values(towns).map(b=>flagOf(b!))]);
