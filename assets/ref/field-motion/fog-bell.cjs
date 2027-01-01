const { creature, piece } = require('./griffin-kit.cjs');

// 橫樑為固定參考點。鐘身以吊環為軸來回盪，鐘口海藻隨慣性晚半拍，兩段繩尾各自晃動。
const fittings = {
  side: { hanger:[525,209], ropes:[214,852], kelp:[112,628], rim:695 },
  front:{ hanger:[532,212], ropes:[213,860], kelp:[172,699], rim:741 },
  back: { hanger:[453,212], ropes:[142,804], kelp:[235,779], rim:842 },
};

module.exports = creature('fog-bell', (view, { swing, lag, trail }) => {
  const { hanger, ropes:[l,r], kelp:[a,b], rim } = fittings[view];
  const rear = view === 'back';
  const left = rear ? [101,822,364,841,357,1005,102,1005] : [5,778,a-20,769,a+17,813,a+81,1006,5,1006];
  const right = rear ? [711,844,793,806,990,793,1004,1005,670,1005] : [b-58,rim,b+66,rim+8,b+92,1006,b-100,1006];
  return [
    piece('左繩頭', [l,222], [l-64,212,l+12,164,l+32,410,l-62,449], 9*lag, 2),
    piece('右繩頭', [r,222], [r-30,201,r+39,166,r+64,487,r-40,487], -8*lag, 2),
    piece('左藻穗', [a,rear?844:795], left, -7*trail, 4, {parent:'銅鐘'}),
    piece('右藻穗', [b,rim+25], right, -9*trail, 4, {parent:'銅鐘'}),
    piece('銅鐘', hanger, [-4,511,190,450,260,330,hanger[0]-116,194,hanger[0]+110,194,689,261,790,334,821,431,1005,488,1005,1006,-4,1006], 5*swing, 1),
  ];
});
