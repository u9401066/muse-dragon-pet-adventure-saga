// 長明城東的老樟實景高 356、附近的樟樹高 261，單位是縮放前的地圖像素。
// 一般成樹留在這個尺度以下。地標另有手繪尺寸，城外的遠山、匍匐圓柏維持原比例。
export const FIELD_TREE_HEIGHT = 356;
export type TreeSetting = 'field' | 'street' | 'outskirts' | 'distant';

// 依樹種給定近景尺度上緣和增幅。林線冷杉依海拔漸矮，樹蕨仍屬林下層。
// 以連續曲線保留同種樹的高低順序，接近上緣時漸漸回到原倍率。
const profiles: Readonly<Partial<Record<string, readonly [number,number]>>> = {
  banyan: [298, .94],
  camphor: [332, .97],
  'rain-tree': [302, .88],
  'fern-tree': [228, .66],
  cypress: [340, .96],
  'red-cypress': [350, .98],
  taiwania: [FIELD_TREE_HEIGHT, 1],
  fir: [318, .65],
  juniper: [0, 0],
};

/** 在樹根位置換算顯示尺寸，只套一次。避讓、原圖解析度和地面投影由各場景按實際樹形處理。 */
export function treeScale(key:string, height:number, kind:TreeSetting):number {
  if (kind==='distant' || !(height>0) || !Number.isFinite(height)) return 1;
  const form=profiles[key];
  if (!form || !(height<form[0])) return 1;
  const street=kind==='street';
  const limit=street ? Math.min(235, form[0]) : form[0];
  const strength=street ? .8 : 1;
  return 1 + Math.max(0,1-height/limit)*form[1]*strength;
}
