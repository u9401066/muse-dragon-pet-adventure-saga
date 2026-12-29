/** 風鈴不響的月份表。圈、三角和問號全讀自該頁，正文和插圖只有一份資料。 */
export function months(passage?: string) {
  const [legend, table] = passage?.split('\n\n') ?? [];
  if (!legend || !table) return;
  const rows = table.split('\n').map(row => row.split('｜'));
  const notes = legend.split('\n');
  // 改稿超出紙頁時先留原文，巡檢會提示重排。
  if (notes.length !== 2 || rows.length !== 9 || rows.some((row,i) => row.length !== (i === 6 ? 1 : 6))) return;
  const lines = [0, 162, 282, 388, 494, 600, 706];
  return {
    alt: '桌上的月份表共有六欄，紙的右下角留著一個沾了茶的腳印。' + legend + '\n' + table,
    ink: <g transform="translate(58 48)" style={{fontFamily:'var(--kai), var(--sans)'}} fontWeight="bold" fill="#452817">
      <g fill="none" stroke="#6a401f" strokeWidth="2.1" opacity=".81">
        {Array.from({length:10},(_,i) => <path key={i} d={`M0 ${i*47} h706`} />)}
        {lines.map(x => <path key={x} d={x === 0 || x === 706 ? `M${x} 0v423` : `M${x} 0v282 m0 47v94`}/>)}
      </g>
      {rows.map((row,i) => <g transform={`translate(0 ${i*47})`} key={i} textAnchor="middle">
        {row.map((cell,j) => {
          const mid = row.length === 1 ? 353 : (lines[j]! + lines[j+1]!)/2;
          if (cell === '○') return <circle key={j} cx={mid} cy="23" r="14" stroke="#503220" strokeWidth="4.5" fill="none"/>;
          if (cell === '△') return <path key={j} d={`M${mid} 9 l-16 28 h32 Z`} stroke="#8a391d" strokeWidth="4.5" strokeLinejoin="round" fill="none"/>;
          return <text key={j} x={mid} y={row.length === 1 ? 33 : 36} fontSize={row.length === 1 ? 26 : 35}>{cell}</text>;
        })}
      </g>)}
      {notes.map((note,i) => <text key={i} fontSize="33" x="8" y={486+61*i}>{note}</text>)}
    </g>,
  };
}
