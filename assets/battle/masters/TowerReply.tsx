import { gentle } from '../../gentle/mode.ts';
/** 五位塔主以對證交鋒。只讀已證實的句數，不推測答案，不接管按鈕。 */
import { useId } from 'react';
import './tower.css';

const colours = {
  glenn: ['#512a15', '#a86934'],
  elaine: ['#132340', '#305785'],
  cyrus: ['#411718', '#984128'],
  maree: ['#113239', '#22646c'],
  rhodes: ['#253021', '#73632d'],
} as const;

export function TowerReply({ speaker, solved, total }: { speaker: string; solved: number; total: number }) {
  const key = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!Object.hasOwn(colours, speaker) || total <= 0) return null;
  const [shade, light] = colours[speaker as keyof typeof colours];
  const p = Math.min(1, Math.max(0, solved / total));
  const ink = '#190f0e', gold = '#f7d48b', ivory = '#fff3c4';
  const brass = 'url(#' + key + '-brass)';
  const tilt = p * 12;
  return <svg viewBox="0 0 360 78" className="tower-reply" data-still={gentle() || undefined} aria-hidden="true" fill="none" stroke={gold} strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <radialGradient id={key + '-hall'} cx=".5" cy=".6" r=".58">
        <stop stopColor={light}/><stop offset=".73" stopColor={shade}/><stop offset="1" stopColor={ink}/>
      </radialGradient>
      <linearGradient id={key + '-brass'} x2=".2" y2="1">
        <stop stopColor="#9b571e"/><stop offset=".34" stopColor={ivory}/><stop offset=".58" stopColor="#d09342"/><stop offset=".88" stopColor="#71421e"/><stop offset="1" stopColor={gold}/>
      </linearGradient>
      <radialGradient id={key + '-glow'}>
        <stop stopColor="#fffbc9"/><stop offset=".25" stopColor="#ffd55c" stopOpacity=".8"/><stop offset="1" stopColor="#ffa634" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <rect x="1" y="1" width="358" height="76" rx="8" fill={'url(#'+key+'-hall)'} stroke="#3d2014" strokeWidth="2"/>
    <rect x="5" y="5" width="350" height="68" rx="5" stroke={brass}/>
    {[0, 1].map(i => <g key={i} transform={i ? 'translate(360 0) scale(-1 1)' : ''}>
      <path d="M6 23Q30 22 32 6M6 55Q30 56 32 72M12 39Q37 41 43 26Q55 44 68 39Q55 34 43 52Q37 37 12 39Z" stroke={brass}/>
      <path d="M8 39L17 34 26 39 17 44Z" fill={brass}/>
      <path d="M32 39Q59 17 92 19T148 9M32 39Q59 61 92 59T148 69" opacity=".36"/>
    </g>)}
    {speaker === 'glenn' && <>
      <path d="M180 9V65M159 67H201M168 63H192" stroke={brass} strokeWidth="4"/>
      <g style={{ transformOrigin: '180px 32px', transform: 'rotate('+tilt+'deg)' }}>
        <path d="M111 32L149 28 180 32 211 28 249 32" stroke={brass} strokeWidth="4"/>
        {[-65,65].map(dx => <g key={dx} style={{ transformOrigin: (180+dx)+'px 32px', transform: 'rotate('+(-tilt)+'deg)' }}>
          <g transform={'translate('+(180+dx)+' 32)'}>
            <path d="M-22 17L0 0 22 17M0 0V17"/><path d="M-23 17H23Q0 34-23 17Z" fill={brass}/>
            {dx > 0 && <g opacity={p}><path d="M-15 16V6H15V16Z" fill="#7e1f12"/><path d="M-12 11H12" stroke={ivory} strokeWidth="3"/></g>}
          </g>
        </g>)}
      </g>
      <circle cx="180" cy="32" r="5" fill={brass}/>
    </>}
    {speaker === 'elaine' && <>
      {[16,27,32].map(r => <ellipse key={r} cx="180" cy="39" rx="97" ry={r} strokeDasharray="2 4" opacity=".43"/>)}
      <path d="M75 48L106 33 133 49 157 18 191 37 202 60 228 30 256 41 286 23" pathLength="1" strokeDasharray="1" strokeDashoffset={1-p} stroke={ivory} strokeWidth="2"/>
      {[[75,48],[106,33],[133,49],[157,18],[191,37],[202,60],[228,30],[256,41],[286,23]].map(([x,y],i) =>
        <g key={x} transform={'translate('+x+' '+y+')'} opacity={i/8 <= p ? 1 : .32}>
          <circle r="11" fill={'url(#'+key+'-glow)'} stroke="none"/><path d="M0-6L1-1 5 0 1 1 0 6-1 1-5 0-1-1Z" fill={ivory}/>
        </g>)}
    </>}
    {speaker === 'cyrus' && <>
      <path d="M125 21Q154 15 180 28Q206 15 235 21V61Q209 55 180 67Q151 55 125 61Z" fill={brass}/>
      <path d="M127 17Q154 12 180 24Q206 12 233 17V56Q207 50 180 62Q153 50 127 56Z" fill="#eed8a0" stroke={ivory}/>
      <path d="M180 24V62" stroke="#734423" strokeWidth="2"/>
      {[0,1,2,3,4].map(i => <path key={i} transform={'translate(0 '+i*6+')'} d="M136 25Q151 22 170 29M190 29Q209 22 224 25" stroke="#754724" strokeWidth="1.6"/>)}
      <path d="M193 41L218 37" stroke="#8f2418" strokeWidth="4" pathLength="1" strokeDasharray="1" strokeDashoffset={1-p}/>
      {[-1,1].map(i => <g key={i} opacity={p} style={{transform: 'translate('+i*p*53+'px, -'+(p*16)+'px)'}}>
        <path d="M145 42L170 36 176 58 151 65Z" transform={i===1?'translate(360 0) scale(-1 1)':''} fill={ivory}/>
      </g>)}
    </>}
    {speaker === 'maree' && <>
      {[0,1,2].map(i=><path key={i} transform={'translate(0 '+i*6+')'} d="M64 48Q87 41 112 48T161 48M199 48Q223 41 247 48T296 48" opacity=".5"/>)}
      <g opacity={.12+.88*p} stroke="none">
        <path d="M175 37L50 14V58Z M185 37L310 14V58Z" fill="#ffeaba" opacity=".23"/>
        <ellipse cx="180" cy="38" rx="85" ry="37" fill={'url(#'+key+'-glow)'}/>
        <circle cx="91" cy="39" r="9" fill={'url(#'+key+'-glow)'}/>
      </g>
      <path d="M174 17a6 6 0 1 1 12 0M154 27L180 15 206 27ZM160 58H200L204 65H156Z" fill={brass}/>
      <path d="M161 27L165 58H195L199 27Z" strokeWidth="3" fill="#241707" fillOpacity={.83-.68*p}/>
      <path d="M180 55Q163 51 181 30Q179 39 188 43Q194 53 180 55" opacity={p} fill={ivory}/>
    </>}
    {speaker === 'rhodes' && <>
      <path d="M74 18L148 10 211 20 286 11V60L211 69 148 58 74 66Z" fill="#d8ba76" stroke={ivory}/>
      <path d="M148 10V58M211 20V69M81 58L98 42 113 56M94 52L115 31 136 50M218 40L242 21 261 45 270 35 282 49" stroke="#795936"/>
      <path d="M80 28C140 10 179 67 276 27" stroke="#824227" strokeDasharray="4 3" strokeWidth="2"/>
      <path d="M80 28C116 17 157 62 209 42S250 55 276 27" stroke="#244e60" strokeWidth="5" pathLength="1" strokeDasharray="1" strokeDashoffset={1-p}/>
      <path d="M80 28C116 17 157 62 209 42S250 55 276 27" stroke="#93e0da" strokeWidth="1.5" pathLength="1" strokeDasharray="1" strokeDashoffset={1-p}/>
    </>}
  </svg>;
}
