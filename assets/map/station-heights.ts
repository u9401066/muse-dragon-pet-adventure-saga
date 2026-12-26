/** 小站住民原畫站姿高度（公尺），鞋底至帽頂。立牌每公尺 128 像素，腳底在第 722 像素。 */
const original = {
  'st-thousand-steps': 1.67, // 千階田・插秧的老農
  'st-switchback': 1.71, // 之字坡・礦車駕車人
  'st-smoking-vale': 1.77, // 冒煙谷・採硫礦工
  'st-swaying-bridge': 1.43, // 搖橋村・過橋計步的孩子
  'st-seashell-pass': 1.75, // 貝殼山口・貝殼石匠
  'st-cloud-sea-hut': 1.69, // 雲海小屋・山屋看守人
  'st-flower-carts': 1.72, // 花車營地・養蜂人
  'st-jelly-well': 1.51, // 涼凍井・搓籽的老婆婆
  'st-green-bamboo': 1.74, // 青竹渡・竹編匠
  'st-oldest-tree': 1.81, // 杉王驛・守林人
  'st-covered-walk': 1.64, // 雨廊街・信差
  'st-persimmon-racks': 1.72, // 晒柿場・晒柿人家
  'st-walled-garden': 1.68, // 牆裡的菜園・種菜人
  'st-gold-lily-slope': 1.61, // 金針坡・採金針花的姊妹
  'st-marble-gorge': 1.78, // 白紋峽・刻字匠
  'st-lights-out-hill': 1.69, // 熄燈坡・守夜人
  'st-banyan-market': 1.64, // 大榕集市・下棋老人
  'st-hundred-ponds': 1.83, // 百塘田・閘長
  'st-melon-sandbar': 1.72, // 沙洲瓜田・瓜農
  'st-ox-sugar-mill': 1.65, // 牛磨糖坊・熬糖師傅
  'st-moon-gullies': 1.58, // 月牙荒地・牧羊人
  'st-long-net-beach': 1.81, // 長繩灘・拉網人家
  'st-oyster-racks': 1.55, // 蚵棚村・剝蚵的婆婆
  'st-hanging-pencils': 1.69, // 懸筆林・看灘人
  'st-dark-beach': 1.62, // 不點燈的沙灘・守灘人
  'st-spoonbill-marsh': 1.67, // 湯匙鳥澤・數鳥人
  'st-turtle-back-isle': 1.77, // 龜背島・渡船人
  'st-seven-storey-light': 1.76, // 七層石塔・添油人
  'st-free-tea': 1.63, // 奉茶亭・燒水人
  'st-lantern-market': 1.67, // 提燈夜市・夜市攤主
} as const;

export default original;

/** 按人物設定換算顯示高度，不改小站座標。 */
const heights: Record<keyof typeof original, number> = {
  'st-thousand-steps': 1.62,
  'st-switchback': 1.78,
  'st-smoking-vale': 1.74,
  'st-swaying-bridge': 1.28,
  'st-seashell-pass': 1.66,
  'st-cloud-sea-hut': 1.86,
  'st-flower-carts': 1.74,
  'st-jelly-well': 1.50,
  'st-green-bamboo': 1.58,
  'st-oldest-tree': 1.70,
  'st-covered-walk': 1.78,
  'st-persimmon-racks': 1.52,
  'st-walled-garden': 1.68,
  'st-gold-lily-slope': 1.34,
  'st-marble-gorge': 1.72,
  'st-lights-out-hill': 1.62,
  'st-banyan-market': 1.66,
  'st-hundred-ponds': 1.72,
  'st-melon-sandbar': 1.60,
  'st-ox-sugar-mill': 1.66,
  'st-moon-gullies': 1.70,
  'st-long-net-beach': 1.76,
  'st-oyster-racks': 1.52,
  'st-hanging-pencils': 1.69,
  'st-dark-beach': 1.68,
  'st-spoonbill-marsh': 1.74,
  'st-turtle-back-isle': 1.73,
  'st-seven-storey-light': 1.74,
  'st-free-tea': 1.78,
  'st-lantern-market': 1.58,
};
export const stationScale: Readonly<Record<string, number>> = Object.fromEntries(
  (Object.keys(original) as (keyof typeof original)[]).map(k => ['npc-'+k, heights[k]/original[k]]),
);
