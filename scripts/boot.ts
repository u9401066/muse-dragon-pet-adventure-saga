/**
 * 首頁的 <body>：遊戲程式還沒到之前，先看得到一句話；太慢、抓不到或跑不動，都說得出來（docs/packs.md「一打開」）。
 * START 要讓很舊的瀏覽器也跑得動：只用最早就有的寫法，不用 =>、let、const 和樣板字串。
 */
import { patience } from '../assets/runtime/steady.ts';
import { SLOTS } from '../src/ui/storage.ts';

/** 幾毫秒後說「還在下載」；再等這麼久還沒好，就多給一顆「再試一次」 */
export const SLOW = 10_000, LONG = patience.long;
export const SAY = {
  open: '翻開書頁……',
  slow: '還在下載，網路比較慢。請再等一下。',
  long: '還在下載，網路很慢。可以再等一下，也可以再試一次。',
  lost: '書頁沒有送到。可能是網路斷了，或書剛換了新的一版。再試一次看看。',
  old: '這個瀏覽器太舊了，打不開這本書。請更新它，或換一個瀏覽器。',
  /** 書存在這個瀏覽器裡，換一個就看不到了 */
  oldKept: '這個瀏覽器太舊了，打不開這本書。書存在這個瀏覽器裡，請先更新它，不要換。',
  broke: '打開的時候出了一點問題。再試一次看看；還是不行，就把這一頁拍下來，拿給大人看。',
  kept: '你的書還在。',
  retry: '再試一次',
} as const;

/** 遊戲程式裡最新的幾種寫法（打包時不會改成舊的） */
export const NEWEST = 'var a = {}; a.b ??= 1; a.b ||= 1; a?.b; try {} catch {} class C { d = 1 }';

const START = `(function () {
  var say = ${JSON.stringify(SAY)}, done = false;
  function el(id) { return document.getElementById(id); }
  function kept() {
    try { for (var i = 1; i <= ${SLOTS}; i++) if (localStorage.getItem('dragon-book-' + i)) return true; } catch (e) { /* 不能讀就不說 */ }
    return false;
  }
  function show(text, button, why) {
    if (!el('boot')) return;
    el('boot-say').innerHTML = '';
    el('boot-say').appendChild(document.createTextNode(text));
    el('boot-kept').style.display = kept() ? 'block' : 'none';
    el('boot-again').style.display = button ? 'inline-block' : 'none';
    if (why) { el('boot-why').innerHTML = ''; el('boot-why').appendChild(document.createTextNode(why)); }
  }
  // 遊戲用到的新寫法。看不懂才是真的太舊；只是出錯或只收到一半，不可以叫人換瀏覽器
  function old() { try { new Function(${JSON.stringify(NEWEST)}); return false; } catch (e) { return !!e && e.name === 'SyntaxError'; } }
  function stop(text, why) { if (done) return; done = true; show(text, true, why); }
  el('boot-again').onclick = function () { location.reload(); };
  // 樣式沒來、程式來了，會畫出一個沒有樣子的遊戲。把 #root 改名，遊戲就不會開始，讓人重新打開
  window.bootLost = function () { if (el('root')) el('root').id = 'root-lost'; stop(say.lost, ''); };
  window.bootOld = function (why) { stop(kept() ? say.oldKept : say.old, why || ''); };
  window.addEventListener('error', function (e) {
    if (e.filename && /\\/(game|part)-[^\\/]*\\.js/.test(e.filename)) { var why = String(e.message || '').slice(0, 120); if (old()) window.bootOld(why); else stop(say.broke, why); }
  });
  setTimeout(function () { if (!done) show(say.slow, false, ''); }, ${SLOW});
  setTimeout(function () { if (!done) show(say.long, true, ''); }, ${LONG});
})();`;

/** 樣式表放在這句話後面：樣式還在路上時，瀏覽器會先把前面的畫出來。遊戲一畫好，#root 裡的東西就會整個換掉 */
export const bootBody = ({ css, js, stamp }: { css: string; js: string; stamp: string }): string => `<div id="root"><div id="boot" style="position:fixed;top:0;right:0;bottom:0;left:0;padding:36vh 28px 0;background:#2a1d12;color:#ecdcb4;font:18px/1.8 serif;text-align:center">
<p id="boot-say" role="status">${SAY.open}</p><p id="boot-kept" style="display:none">${SAY.kept}</p>
<button id="boot-again" type="button" style="display:none;min-height:48px;padding:8px 28px;font:700 18px serif;color:#3a2817;background:#ecdcb4;border:0;border-radius:6px">${SAY.retry}</button>
<p id="boot-why" style="font-size:13px;opacity:.7"></p><p style="font-size:13px;opacity:.7">${stamp}</p></div></div>
<script>${START}</script>
<link rel="stylesheet" href="${css}" onerror="bootLost()">
<script nomodule>bootOld()</script>
<script type="module" src="${js}" onerror="bootLost()"></script>`;
