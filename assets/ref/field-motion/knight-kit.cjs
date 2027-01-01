/** 製作端用繪製原稿的座標標記部位，裁切後才轉成千分比。 */
function motion(id, boxes, draw, anchorX = {}) {
  function rig(view, t) {
    const [x, y, w, h] = boxes[view];
    const local = a => a.map((n, i) => i % 2 ? (n-y) * 1000/h : (n-x) * 1000/w);
    const parts = [];
    const phase = 2 * Math.PI * t;
    const s = Math.sin(phase), c = Math.cos(phase), drift = Math.sin(phase * 2);
    const side = view === 'side', back = view === 'back', face = back ? -1 : 1;
    const put = (name, pivot, poly, angle, options = {}) => {
      if (poly.length === 4) {
        const [l, top, r, bottom] = poly;
        poly = [l,top, r,top, r,bottom, l,bottom];
      }
      parts.push({name, poly:local(poly), pivot:local(pivot), angle, ...options});
    };
    // 左右以角色自己的方向判斷。前擺時先收膝，腳掌以踝為軸反轉，落地回平。
    function walk(legs, arc, depth, stance = 0) {
      legs.forEach(([knee, ankle, shin, foot], index) => {
        const sign = (index ? -1 : 1) * face;
        const leg = sign > 0 ? '右腿' : '左腿';
        const advance = sign * s;
        const raise = Math.max(0, sign * (c - .32*s)) * Math.min(1, (1-c)*3.5);
        const angle = side ? arc * (advance - .4*raise) - stance*sign : (index ? 1 : -1) * (3.7*raise + 1.7*advance);
        put(leg+'掌', ankle, foot, -angle - (side ? 8 : sign*5) * raise, {parent:leg, z:.7});
        put(leg, knee, shin, angle, {z:.5, dy:depth * ((side ? 0 : face*advance*.41) - raise)});
      });
    }
    draw({view, side, back, s, c, drift, face, put, walk});
    return parts;
  }
  return {id, rig, anchorX, includes:['knight-kit.cjs']};
}

module.exports = {motion};
