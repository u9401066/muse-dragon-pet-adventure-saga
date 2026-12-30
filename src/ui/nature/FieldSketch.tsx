/** 手札裡的放大圖。木紋要繞過枝節，鹿角的敲痕則與碎石上連續的白紋相對。 */
export function FieldSketch({wood}:{wood:boolean}) {
  return <svg viewBox="0 0 300 125" role="img"
    aria-label={wood?'斷面有同心紋，側面的細紋繞過一個枝節':'岩面上是點點敲痕刻出的鹿頭，旁邊的碎石上有一道連續的白紋'}
    style={{display:'block',margin:'0 auto 8px',width:'100%',maxWidth:300}}>
    <g stroke="#573c26" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round">
      {wood?<g transform="rotate(-6 150 65)">
        <path fill="#83523a" d="M61 24 214 15 231 18 249 15 263 29 260 53 267 76 248 95 66 102Z"/>
        <path fill="#c48650" d="M68 31 213 22 237 24 243 33 228 44 252 71 239 86 84 95Z"/>
        <g fill="none">
          {[0,1,2,3,4,5,6].map(i=><path key={i} stroke={i%2?'#f2c681':'#613820'} strokeWidth={i%2?1.2:2}
            d={`M87 ${31+i*10} Q136 ${26+i*10} 155 ${32+i*8} T204 ${26+i*10} L${255-i%3*7} ${24+i*10}`}/>)}
        </g>
        <path fill="#bb7942" d="M123 58Q142 56 155 45Q173 30 194 50L217 59Q197 57 185 69Q168 83 150 67Z"/>
        <path fill="#dfaa6d" d="M143 57Q171 28 198 58Q174 86 143 57Z"/>
        <ellipse cx="170" cy="57" rx="12" ry="10" fill="#98603b"/>
        <ellipse cx="171" cy="56" rx="5" ry="6" fill="#5e3522"/>
        <path fill="#edbd80" strokeWidth="3" d="M39 28 63 21Q93 21 104 45L109 71 100 91 82 104 50 104Q23 95 24 64L30 41Z"/>
        {[1,2,3,4,5].map(i=><ellipse key={i} fill="none" stroke={i===3?'#bd7441':'#805130'} cx={63+i*.6} cy="64" rx={i*7.2} ry={i*6.9}/>)}
        <path fill="#5e3522" d="M64 61 92 30 75 53ZM55 103 59 81 59 104ZM251 16 242 40 245 19Z"/>
      </g>:<>
        <path fill="#91684a" d="M21 101 27 37 52 11 132 6 159 15 190 9 199 39 188 59 199 83 174 111 124 117 39 111Z"/>
        <path fill="#684a37" d="M31 97 35 39 53 19 129 13 166 23 186 16 190 38 178 61 187 83 166 102 125 110 46 104Z"/>
        <path fill="#a57c56" d="M211 90 228 49 265 41 286 80 258 103 225 109Z"/>
        <path fill="#76503c" d="M218 86 231 55 261 48 277 79 252 96 228 99Z"/>
        <g fill="none" stroke="#eed196">
          <path strokeWidth="3.7" strokeDasharray=".2 4.9 .6 5 .4 5" d="M81 99 96 74 78 56 99 62 112 60 134 46 127 64 153 77 141 82 119 79 113 103 M104 60 83 44 66 45 48 33 M83 44 71 25M111 58 129 37 156 35M129 37 130 22"/>
          <path strokeWidth="3" stroke="#f8e3b9" d="M225 72Q237 72 252 63L265 62"/>
        </g>
        <circle cx="119" cy="68" r="2.4" fill="#fadfa9"/>
        <path fill="none" d="M49 14 57 28 47 45 52 55 M194 80 172 72 167 52 176 44 M168 71 151 61 M253 103 251 88 259 82"/>
      </>}
    </g>
  </svg>;
}
