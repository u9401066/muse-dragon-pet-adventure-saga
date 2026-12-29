import slate from './slate.webp';
import limestone from './limestone.webp';
import cobble from './cobble.webp';
import basalt from './basalt.webp';
import sandstone from './sandstone.webp';
import granite from './granite.webp';
import banks from './banks.webp';

// 上格 256×64 是近側涵口，下格 256×40 是俯視壓頂。石板只取下格。
export const drainFiles: Readonly<Record<string, string>> = {
  'drain-slate': slate, 'drain-limestone': limestone, 'drain-cobble': cobble,
  'drain-basalt': basalt, 'drain-sandstone': sandstone, 'drain-granite': granite, 'drain-banks': banks,
};

// 涵洞正面從左孔外緣量到右孔外緣，包含中墩。近側草石擺在一端，遠側在另一端。
export const mouths = {
  granite: { aperture:.5, near:0, far:5, side:-1 }, // C02 疊石片和芒草
  sandstone: { aperture:.49, near:10, far:7, side:1 }, // C03 紫花藤和香蒲
};
type Stone = keyof typeof mouths | 'slate' | 'limestone' | 'cobble' | 'basalt';

// 鍵是原表的 C 編號，從 1 起算。林地原有的木樑改鋪石板，海岸留黑岩，山地用板岩。
export const drains: Readonly<Partial<Record<number, Stone>>> = {
  2:'granite', 3:'sandstone', 4:'granite', 5:'sandstone', 7:'basalt', 8:'granite', 9:'sandstone',
  11:'slate', 12:'slate', 13:'slate', 14:'granite', 15:'slate', 20:'limestone', 21:'slate',
  24:'cobble', 25:'slate', 29:'limestone', 30:'limestone', 32:'limestone', 34:'slate',
  35:'limestone', 36:'limestone', 38:'slate', 40:'slate', 41:'cobble', 42:'slate', 45:'slate',
  48:'slate', 51:'limestone', 52:'slate', 53:'limestone', 56:'cobble', 58:'cobble', 59:'slate',
  60:'limestone', 61:'basalt', 62:'limestone', 63:'cobble', 64:'cobble', 66:'limestone',
  67:'cobble', 68:'slate', 71:'cobble',
};
