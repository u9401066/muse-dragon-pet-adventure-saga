/** 答完題目以後，覺得題目怪怪的可以記下來（src/ui/odd.ts） */
import { useState } from 'react';
import { taipeiDate } from '../save/actions.ts';
import { markOdd } from './odd.ts';

export function OddButton({ id }: { id: string }) {
  const [state, setState] = useState<'ask' | 'kept' | 'failed'>('ask');
  if (state !== 'ask') return <small className="odd" role="status">{state === 'kept' ? '記下來了，大人可以在「學習」那一頁看到。' : '這臺裝置沒辦法記下來，請直接告訴大人。'}</small>;
  return <button type="button" className="odd" onClick={() => setState(markOdd(id, taipeiDate(new Date())) ? 'kept' : 'failed')}>這題怪怪的</button>;
}
