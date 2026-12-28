import { lookedAt, pageAt } from '../realm.ts';

// 旅人在王國看過的景物，可以和臺灣圖版對讀。讀過地景不等於看過物種。
const pairs: readonly [species:string, page:string, prompt:string][] = [
  ['tree-fern','cleft-inside','岩縫邊的小蕨，葉子幾乎貼著地。筆筒樹的葉子呢？把手指放在圖裡最高的那片葉子上，順著葉柄往下找，看看它從哪裡長出來。'],
  ['sika','cleft-pen','石牆圍成一圈，老羊從木門進出。要是果園也圍起來了，梅花鹿從樹林走到溪邊，半路會在哪裡碰壁？試著畫一條牠能走的路。'],
  ['swallow','school-north','守哨的騎士說，石像鬼下雨時會噴水。要是家燕來借屋簷築巢，你會替牠挑哪一邊？拿手指沿著屋瓦比一比，雨水會往哪裡流？'],
  ['aquatic-firefly','pond-board','水門底下的水衝得快，到田裡就慢了。你想找黃緣螢的幼蟲，會先看哪一頭？站在田埂上看就好，別踩進水裡。'],
  ['tea-leafhopper','tea-bowls','小龍湊到茶碗邊。「沒放蜂蜜，怎麼聞起來甜甜的？」要弄清楚蜜香從哪裡來，除了問泡茶的人，還可以去問誰？'],
  ['nightjar','border-heron','草地上的黑冠麻鷺站得直挺挺的，像根木樁。換你當畫師，想把夜鷹藏進河床裡，會挑哪幾種顏色來畫石頭？'],
  ['anemones','border-flag','潮水退了，海角的岩石有些曬得發白，有些凹洞裡還盛著海水。你想畫海葵住的潮池，會選哪一處？'],
];

export function comparisons(flags: readonly string[]) {
  const seen = new Set(flags);
  return new Map(pairs.flatMap(([species,id,prompt]) => {
    const place=pageAt.get(id);
    return place && seen.has(lookedAt(id)) ? [[species,{place,prompt}] as const] : [];
  }));
}
