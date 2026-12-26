import { gentle } from '../../gentle/mode.ts';
/** 五塔對證。圖案只落在新證實的證詞旁，人物不受擊。 */
const seals = {
  glenn: <>
    <path d="M32 12V51M20 52H44M26 48H38" />
    <g className="tilt"><path d="M10 22H54M15 22L7 38H23L15 22M49 22L41 38H57L49 22"/>
      <path fill="currentColor" d="M7 38Q15 49 23 38M41 38Q49 49 57 38"/></g>
    <circle cx="32" cy="22" r="3" fill="#fff1ae"/>
  </>,
  elaine: <>
    <ellipse cx="32" cy="32" rx="24" ry="12" transform="rotate(-34 32 32)" opacity=".6"/>
    <path className="trace" d="M11 36L20 21 33 35 43 22 52 25M33 35L32 48"/>
    {[[11,36],[20,21],[33,35],[43,22],[52,25],[32,48]].map(([x,y]) =>
      <circle key={x} cx={x} cy={y} r="2.6" fill="#fff6c9"/>)}
  </>,
  cyrus: <>
    <path d="M8 20V46Q21 44 32 50Q43 44 56 46V20M32 50V31"/>
    <g className="page"><path d="M32 42Q24 35 12 36V15Q24 15 32 22Q40 15 52 15V36Q40 35 32 42ZM32 22V42"/>
      <path d="M17 23L26 26M17 29L26 32M38 26L47 23M38 32L47 29"/></g>
  </>,
  maree: <>
    <path d="M28 16a5 5 0 1 1 8 0M16 24L32 14 48 24ZM20 24L23 46H41L44 24M18 50H46"/>
    <path className="light" fill="#fff8b2" d="M31 43Q22 38 32 27Q32 33 37 35Q40 43 31 43M11 30H16M48 30H53M13 41L17 38M47 38L51 41"/>
  </>,
  rhodes: <>
    <path d="M10 18L25 13 39 19 54 14V46L39 51 25 45 10 50ZM25 13V45M39 19V51"/>
    <path opacity=".5" d="M12 41Q31 10 51 36"/>
    <path className="trace" stroke="#fffac3" strokeWidth="3" d="M12 41C31 10 39 63 51 23"/>
  </>,
};

export function ProofSeal({ speaker }: { speaker: string }) {
  if (!Object.hasOwn(seals, speaker)) return null;
  return <svg className="proof-seal" data-still={gentle() || undefined} aria-hidden="true" viewBox="0 0 64 64" width="52" height="52"
    fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="32" cy="32" r="31" fill="#422313" stroke="#643d1a"/>
    <circle cx="32" cy="32" r="29" fill={speaker === 'glenn' || speaker === 'cyrus' ? '#7a2e1d' : '#203944'}/>
    <circle cx="32" cy="32" r="26" strokeDasharray="1 4" opacity=".55"/>
    {seals[speaker as keyof typeof seals]}
  </svg>;
}
