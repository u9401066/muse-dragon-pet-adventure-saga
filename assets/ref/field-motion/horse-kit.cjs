// 離線裁切。每個視角的框皆為原稿內的可見範圍，正背面來自同一張轉面稿。
// 以原稿的像素標記關節才方便校對。套用前才換算成畫布的千分座標。
function cutter([x, y, w, h]) {
  const points = list => list.map((v, i) => i % 2 ? 1000 * (v - y) / h : 1000 * (v - x) / w)
  return (name, pivot, poly, motion) => ({ name, pivot: points(pivot), poly: points(poly), ...motion })
}

const mirror = axis => list => list.map((v, i) => i % 2 ? v : 2 * axis - v)
const wave = t => Math.sin(2 * Math.PI * t)

// 四拍步。膝、飛節異向彎曲，遠側腿排在身體下。端視只有部分腳露出時省略趾骨。
// 每段以轉軸 x、y 開頭，後接輪廓。小段先取得像素，旋轉則繼承上節。
function limb(cut, t, view, beat, strength, upper, lower, foot) {
  const name = ['左前', '右後', '右前', '左後'][beat]
  const side = view === 'side', rear = beat % 2 === 1
  const left = beat === 0 || beat === 3
  const z = (side ? left : rear === (view === 'back')) ? 2 : -2
  const phase = 2 * Math.PI * (t - (beat + 0.5) / 4)
  const reach = strength * Math.sin(phase + 0.22 * Math.sin(phase))
  const lift = strength * Math.max(0, (Math.cos(phase) - 0.32) / 0.68) ** 1.6
  const bend = (rear ? -1 : 1) * lift
  const lean = left === (view === 'front') ? -1 : 1
  const segment = (suffix, points, move) => cut(name + suffix, points.slice(0, 2), points.slice(2), move)
  const pieces = []
  if (foot) pieces.push(segment('足', foot, {
    z: z + 0.2, parent: name + '下肢',
    angle: side ? 2 * reach - 8 * lift : lean * 3 * lift,
    dy: -4 * lift,
  }))
  pieces.push(
    segment('下肢', lower, {
      z: z + 0.1, parent: name + '上肢',
      angle: side ? -19 * bend : -lean * 1.3 * lift,
      dy: (side ? -17 : -24) * lift,
    }),
    segment('上肢', upper, {
      z, angle: side ? 10 * reach + 10 * bend : lean * (1.1 * reach + 1.5 * lift),
      dy: side ? -8 * lift : -11 * lift - 4 * reach,
    }),
  )
  return pieces
}
module.exports = { cutter, mirror, wave, limb }
