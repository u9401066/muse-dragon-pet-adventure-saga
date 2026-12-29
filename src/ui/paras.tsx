/** 故事裡的紙頁：空一行是一段，段裡照原來的行排；用空格推到右邊的署名真的靠右，不會推出紙外 */
import { Fragment } from 'react';
import { dotted, signer } from '../engine/typeset.ts';

export const paras = (text: string) => dotted(text).split('\n\n').map((p, i) => {
  const lines = p.split('\n'), names = lines.map(signer);
  return <p key={i} className={lines.length > 1 ? 'verse' : undefined}>{names.some(Boolean)
    ? lines.map((l, k) => <Fragment key={k}>{names[k] ? <span className="by">{names[k]}</span> : l}{k < lines.length - 1 && !names[k] && !names[k + 1] && '\n'}</Fragment>)
    : p}</p>;
});
