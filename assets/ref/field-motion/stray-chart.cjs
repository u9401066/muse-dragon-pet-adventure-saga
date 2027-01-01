const { creature, mirror, piece } = require('./griffin-kit.cjs');

// 海圖以紙面為中心。捲軸受風先後移動，破角從紙纖維根部翻起。
module.exports = creature('stray-chart', (view, { swing, lag, trail }) => {
  const back = view === 'back', side = view === 'side';
  const xy = p => back ? mirror(p) : p;
  const dir = back ? -1 : 1;
  const left = side ? [-5,112,187,153,156,293,62,538,48,672,117,867,109,1003,-5,1006]
    : [-5,120,210,106,182,247,85,555,93,740,151,898,100,1006,-5,1006];
  const right = side ? [898,160,1008,160,1008,1007,914,955,843,916,861,650]
    : [854,94,1008,76,1008,1007,917,970,847,905,863,671];
  const corner = side ? [535,9,912,-8,878,256,787,225,689,192,584,221]
    : [512,-8,938,-8,870,239,783,198,690,222,591,224];
  return [
    piece('海側紙軸', xy([81,585]), xy(left), 2.7*dir*swing, 2, {dy:8*lag}),
    piece('陸側紙軸', xy([914,559]), xy(right), -2.4*dir*lag, 2, {dy:-8*swing}),
    piece('破角', xy([747,202]), xy(corner), 8*dir*trail, -1),
  ];
});
