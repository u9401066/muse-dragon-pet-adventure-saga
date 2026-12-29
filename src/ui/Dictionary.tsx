import senses from '../content/words-senses.json';
import { useState } from 'react';
import { keyOf, references, type Term } from '../engine/lexicon.ts';
import { gentleText } from '../../assets/gentle/display.ts';
import { WordArt } from './WordArt.tsx';
import { References } from './truth/doors.tsx';
import index from '../content/words-index.json';
const checked: Record<string, { book: string; sense: string; no: string }> = senses;


const entries: Record<string, string> = index;
const words = Object.keys(entries);
/** 查詢只找本機清冊。只在按下來源、確認開站後，才讓瀏覽器帶著詞頭另開分頁。 */
export default function Dictionary({ term }: { term: Term }) {
  const [text, set] = useState(term.word), [limit, more] = useState(20);
  const key = keyOf(text), word = key === 'pairs' ? 'pair' : key;
  const known = Object.hasOwn(entries, word), books = known ? entries[word]! : '';
  const sense = Object.hasOwn(checked, word) ? checked[word] : undefined;
  const valid = /^[\p{Script=Han}]+$/u.test(word) || /^[a-z]+(?:[ ’'-]+[a-z]+)*$/i.test(word);
  const found = words.filter(w => w !== word && w.includes(word) && gentleText(w) === w);
  const change = (s: string) => { set(s); more(20); };
  return <>
    <input className="word-input" aria-label="查字詞" autoComplete="off" maxLength={48} placeholder="輸入一個字或詞" value={text} onChange={e => change(e.target.value)} />
    <div className="scroll" key={key}>
      {word && <div className="definition">
        <h3>{word}</h3>
        <WordArt word={word} />
        {term.meaning && word === keyOf(term.word) && <p><b>這篇裡的意思</b>{term.meaning}</p>}
        {sense && <p><b>常見的意思</b>{sense.sense}<small>參考教育部《{sense.book === '簡' ? '國語辭典簡編本' : '重編國語辭典修訂本'}》改寫</small></p>}
        {valid ? <References list={references(word, books)} lead={books && books !== '英' ? '點下面的書名，查讀音和完整解釋。' : '試著查查這個詞。書裡不一定有收，可以換個較短的詞。'} /> :
          <p>請輸入中文字詞或英文單字、片語。</p>}
      </div>}
      {found.length > 0 && <><h3>{word ? '還有這些詞' : '文章裡的詞'}</h3>
        <div className="headwords">{found.slice(0, limit).map(w => <button type="button" className="quiet small" key={w} onClick={() => change(w)}>{w}</button>)}</div>
        {limit < found.length && <button type="button" className="quiet small" onClick={() => more(limit + 20)}>再看一些</button>}</>}
    </div>
  </>;
}
