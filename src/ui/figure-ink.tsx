/** 題目裡能直接數、能拼合的線索，和插圖共用 1080 × 720 的座標。 */
function chalkBucket(x: number, filled: number) {
  const width = 139;
  return <g transform={`translate(${x} 498) skewX(-4)`} fill="none" stroke="#ffefc8" strokeLinecap="round">
    <path d="M-12 2 Q68 -54 151 2" strokeWidth="4" opacity=".78" />
    {Array.from({ length: 8 }, (_, row) => <g key={row} transform={`translate(0 ${21 * row})`}>
      {8 - row <= filled && <g stroke="#ffebbb" opacity=".79">
        <path d="M3 4 H135 V17 H3 Z" fill="#ffe2a5" stroke="none" opacity=".29" />
        {Array.from({ length: 17 }, (_, i) =>
          <path key={i} d={`M${i * 7.65 + 3} 16 l11 -11`} strokeWidth={4.4 + i % 3 * .55} />)}
      </g>}
      <path d={`M0 0 Q65 ${row % 2 ? 1 : -1} ${width} 0`} opacity=".91" strokeWidth="4" />
    </g>)}
    <path d="M-1 -1 L0 168 L139 169 L139 0 M-9 0 L149 0" strokeWidth="6" opacity=".94" />
    <path d="M-3 1 L-2 166 L137 167 L141 1" strokeWidth="1.7" opacity=".71" />
  </g>;
}

export function clues(src: string) {
  if (src === 'q4-rain-barrel--t01.webp') return {
    alt: '桌面上有兩個各分成八等格的桶子。左桶塗滿八格，右桶只塗了最下面一格。',
    ink: <g transform="rotate(.5 540 575)">{chalkBucket(334, 8)}{chalkBucket(611, 1)}</g>,
  };
  if (src === 'q4-who-wastes-more--d24.webp') {
    // 兩個梯形共用斜邊，第二塊轉半圈。翼尾的兩個直角三角形可完全疊合。
    const patches = [
      '716,94 754,94 782,145 716,145',
      '754,94 820,94 820,145 782,145',
      '836,94 895,94 880,145 821,145',
      '909,94 944,94 909,136',
      '956,94 991,94 956,136',
    ];
    return { alt: '紙飛龍平穩飛過紙坊。翅膀上兩塊梯形對合，接著是一塊平行四邊形，翼尖還有兩塊一樣大的三角形。', ink:
      <g transform="rotate(-13 718 126) translate(-10 14)" strokeLinejoin="round">
        {patches.map((points, i) => <polygon key={points} points={points} fill={i % 2 ? '#ffefc5' : '#fff9df'} fillOpacity=".87" stroke="#905729" strokeOpacity=".74" strokeWidth="2.6" />)}
      </g> };
  }
}
