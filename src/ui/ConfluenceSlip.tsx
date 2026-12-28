import type { ReactNode } from 'react';

// 手札和地理誌共用。只畫匯流關係，實際測線由水文圖提供。
export function ConfluenceSlip({children}:{children?:ReactNode}){
  return <details style={{marginBlock:12}}>
    <summary style={{paddingBlock:10,cursor:'pointer'}}>讀圖小註　兩條溪靠得這麼近，在哪裡會合？</summary>
    <p>把兩根手指放在旗山溪和荖濃溪上，順著水往下走。中間隔著山，兩條溪有一段幾乎並排著流。到了嶺口，兩根手指碰在一起了。從這裡往下游，就叫高屏溪。</p>
    <svg role="img" aria-label="左邊的旗山溪和右邊的荖濃溪隔山南流，在嶺口匯成高屏溪" viewBox="0 0 300 189" style={{display:'block',width:'100%',maxWidth:420,margin:'auto'}}>
      <rect width="300" height="189" rx="12" fill="#ede2c1"/>
      <path fill="#a2ac77" d="M108 5Q126 29 118 51T139 106Q149 82 162 58L185 5Z"/>
      <g fill="none" stroke="#707a49" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M122 44l14-19 11 15 8-10 7 8M128 70l12-18 10 14"/>
        <path strokeDasharray="3 4" d="M146 9l-9 15 7 25-7 34"/>
      </g>
      <g fill="none" stroke="#246d7d" strokeWidth="5" strokeLinecap="round">
        <path d="M86 7C76 37 108 43 97 70S122 100 132 123M215 7C205 30 186 35 188 54S168 81 168 96Q164 108 132 123"/>
        <path strokeWidth="8" d="M132 123Q117 136 121 147T98 181"/>
      </g>
      <circle cx="132" cy="123" r="5" fill="#9a3821" stroke="#fff2cd" strokeWidth="2"/>
      <g fill="#432f1b" fontSize="17"><text x="18" y="57">旗山溪</text><text x="212" y="57">荖濃溪</text>
        <text x="151" y="135">嶺口</text><text x="136" y="169">高屏溪</text></g>
    </svg>
    <small>上方是北。圖中只畫出這兩條溪怎麼會合，距離沒有按比例縮小。</small>
    <p>再看看王國。風切河和風切山溪都流進王城河，兩個匯流處相隔約 1 公里。沿著王城河往下游走，會先經過哪一處？</p>
    {children}
    <small>資料出自高屏溪流域管理委員會《高屏溪流域整體經理綱要計畫》核定本，第 1-4 頁。</small>
  </details>;
}
