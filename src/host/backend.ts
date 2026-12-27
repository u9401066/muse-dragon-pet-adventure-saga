/** Backend 組裝（M-2）：掛上 <App backend={makeBackend(actions)} />。write 不可用，一律走 send 結算。 */
import type { Backend } from '../save/book.ts';
import type { HostActions } from './actions.ts';

export const makeBackend = (a: HostActions): Backend => ({
  where: 'cloud',
  read: a.readSave,
  send: a.sendSave,
  remove: a.removeSave,
  aside: null, // 整份存檔由伺服器管，前端不會蓋過原文
  write: async () => { throw new Error('請用 send'); },
});
