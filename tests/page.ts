/** 測試用的小小網頁：只夠讓 React 把畫面真的排出來、按得下去。要量大小、看樣子，還是得開瀏覽器 */
import { act, createElement, type ReactElement, type ReactNode } from 'react';
import { settle } from './kit/clock.ts';
import { useSteadyTaps } from '../src/ui/steady-tap.ts';

type Hear = (e: Ev) => void;
interface Ev { type: string; target: El; bubbles: boolean; cancelable: boolean; defaultPrevented: boolean; timeStamp: number; button: number; isTrusted: boolean; detail: number; clientX: number; clientY: number; stop?: boolean; stopPropagation(): void; preventDefault(): void }
class El {
  kids: El[] = []; parentNode: El | null = null; attrs = new Map<string, string>(); hears: [string, Hear, boolean][] = []; style: Record<string, unknown> = { setProperty() {} }; namespaceURI = 'http://www.w3.org/1999/xhtml'; data = '';
  constructor(readonly ownerDocument: Doc, readonly nodeType: number, readonly nodeName: string) {}
  get tagName() { return this.nodeName; }
  get childNodes() { return this.kids; }
  get children() { return this.kids.filter((k) => k.nodeType === 1); }
  get firstChild(): El | null { return this.kids[0] ?? null; }
  get lastChild(): El | null { return this.kids.at(-1) ?? null; }
  get nextSibling(): El | null { return this.parentNode?.kids[this.parentNode.kids.indexOf(this) + 1] ?? null; }
  get parentElement(): El | null { return this.parentNode?.nodeType === 1 ? this.parentNode : null; }
  /** 量不出版面：要用到位置的測試，自己蓋掉這三個 */
  scrollTop = 0; scrollLeft = 0;
  getBoundingClientRect() { return { left: 0, top: 0 }; }
  get isConnected(): boolean { return this.nodeType === 9 || !!this.parentNode?.isConnected; }
  get nodeValue() { return this.data; } set nodeValue(v: string) { this.data = v; }
  get textContent(): string { return this.nodeType === 3 ? this.data : this.kids.map((k) => k.textContent).join(''); }
  set textContent(v: string) { this.kids = []; if (v) this.appendChild(this.ownerDocument.createTextNode(v)); }
  get dataset() { return Object.fromEntries([...this.attrs].flatMap(([k, v]) => (k.startsWith('data-') ? [[k.slice(5), v]] : []))); }
  insertBefore(kid: El, next: El | null) { kid.parentNode?.removeChild(kid); this.kids.splice(next ? this.kids.indexOf(next) : this.kids.length, 0, kid); kid.parentNode = this; return kid; }
  appendChild(kid: El) { return this.insertBefore(kid, null); }
  append(...kids: El[]) { for (const kid of kids) this.appendChild(kid); }
  removeChild(kid: El) { this.kids = this.kids.filter((k) => k !== kid); kid.parentNode = null; return kid; }
  setAttribute(k: string, v: unknown) { this.attrs.set(k, String(v)); }
  getAttribute(k: string) { return this.attrs.get(k) ?? null; }
  hasAttribute(k: string) { return this.attrs.has(k); }
  removeAttribute(k: string) { this.attrs.delete(k); }
  addEventListener(type: string, f: Hear, how?: boolean | { capture?: boolean }) { this.hears.push([type, f, typeof how === 'object' ? !!how.capture : !!how]); }
  removeEventListener(type: string, f: Hear) { this.hears = this.hears.filter(([t, g]) => t !== type || g !== f); }
  contains(e: El | null): boolean { return !!e && (e === this || this.contains(e.parentNode)); }
  getRootNode(): El { return this.parentNode?.getRootNode() ?? this; }
  focus() { this.ownerDocument.activeElement = this; }
  scrollIntoView() {}
  scrollTo() {}
  scrollBy() {}
  /** 畫布：什麼都收下，什麼都不畫 */
  getContext(): unknown { const any: unknown = new Proxy(() => undefined, { get: (_, k) => (k === Symbol.toPrimitive ? () => 1 : any), apply: () => any, set: () => true }); return any; }
  /** 只認得標籤、.樣式、[屬性]、[屬性=值]，和用空白隔開的上下層；[inert] 這類照樣算 */
  matches(css: string): boolean { return css.split(',').some((one) => { const parts = one.trim().split(/\s+/), fits = (e: El, p: string) => [...p.replace(/:[\w-]+(\(.*\))?/g, '').matchAll(/\[([\w-]+)(?:="([^"]*)")?\]|\.([\w-]+)|([\w-]+)/g)].every(([, a, v, c, tag]) => (a ? e.attrs.has(a) && (v === undefined || e.attrs.get(a) === v) : c ? (e.attrs.get('class') ?? '').split(' ').includes(c) : e.nodeName.toLowerCase() === tag)); if (this.nodeType !== 1 || !fits(this, parts.pop()!)) return false; for (let e = this.parentNode; parts.length; e = e.parentNode) { if (!e || e.nodeType !== 1) return false; if (fits(e, parts.at(-1)!)) parts.pop(); } return true; }); }
  closest(css: string): El | null { return this.nodeType !== 1 ? null : this.matches(css) ? this : this.parentNode?.closest(css) ?? null; }
  querySelectorAll(css: string): El[] { return this.kids.flatMap((k) => [...(k.nodeType === 1 && k.matches(css) ? [k] : []), ...k.querySelectorAll(css)]); }
  querySelector(css: string): El | null { return this.querySelectorAll(css)[0] ?? null; }
  dispatchEvent(e: Ev) {
    const up: El[] = []; for (let n: El | null = this; n; n = n.parentNode) up.push(n);
    for (const [list, down] of [[[...up].reverse(), true], [up, false]] as const) for (const n of list) for (const [t, f, first] of [...n.hears]) if (!e.stop && t === e.type && first === down) f(e);
    return !e.defaultPrevented;
  }
  /** 送出一個事件；沒寫的都照手指點一下 */
  fire(more: object = {}) { this.dispatchEvent({ type: 'click', target: this, bubbles: true, cancelable: true, defaultPrevented: false, timeStamp: Date.now(), button: 0, isTrusted: true, detail: 1, clientX: 0, clientY: 0, stopPropagation() { this.stop = true; }, preventDefault() { this.defaultPrevented = true; }, ...more }); }
  click() { this.fire(); }
}
class Doc extends El {
  documentElement: El; head: El; body: El; activeElement: El; defaultView: object = {};
  constructor() { super(null as never, 9, '#document'); this.documentElement = this.appendChild(this.createElement('html')); this.head = this.documentElement.appendChild(this.createElement('head')); this.body = this.documentElement.appendChild(this.createElement('body')); this.activeElement = this.body; }
  /** 手指停著的地方現在是什麼：量不出位置，由測試自己說 */
  under: () => El | null = () => null;
  elementFromPoint() { return this.under(); }
  createElement(tag: string) { return new El(this, 1, tag.toUpperCase()); }
  createElementNS(_: string, tag: string) { return this.createElement(tag); }
  createTextNode(text: unknown) { const t = new El(this, 3, '#text'); t.data = String(text); return t; }
  createComment(text: string) { const t = new El(this, 8, '#comment'); t.data = text; return t; }
}

/** 排出 page，交給 walk 去按；做完把借用的名字都還回去 */
export async function onPage(page: ReactElement, walk: (doc: Document, step: (f: () => unknown) => Promise<void>) => Promise<void>): Promise<void> {
  const doc = new Doc(), names = ['window', 'document', 'HTMLIFrameElement', 'CSS', 'IS_REACT_ACT_ENVIRONMENT', 'ResizeObserver', 'Path2D', 'requestAnimationFrame', 'cancelAnimationFrame', 'getComputedStyle', 'Image'] as const, all = globalThis as unknown as Record<string, unknown>, was = names.map((n) => Object.getOwnPropertyDescriptor(globalThis, n));
  const win = { document: doc, addEventListener() {}, removeEventListener() {}, navigator, HTMLIFrameElement: class {}, getSelection: () => null, event: undefined, matchMedia: () => ({ matches: false }), innerHeight: 844 };
  doc.defaultView = win;
  for (const [n, v] of Object.entries({ window: win, document: doc, HTMLIFrameElement: win.HTMLIFrameElement, CSS: { escape: (s: string) => s }, IS_REACT_ACT_ENVIRONMENT: true, ResizeObserver: class { observe() {} disconnect() {} }, Path2D: class {}, requestAnimationFrame: (): number => 0, cancelAnimationFrame: (): void => undefined, getComputedStyle: () => ({}), Image: class {} })) Object.defineProperty(all, n, { value: v, configurable: true, writable: true });
  const { createRoot } = await import('react-dom/client'), root = createRoot(doc.body.appendChild(doc.createElement('main')) as never), step = async (f: () => unknown) => { await act(async () => { await f(); await settle(); }); };
  try { await step(() => root.render(page)); await walk(doc as unknown as Document, step); await step(() => root.unmount()); } finally { names.forEach((n, i) => { if (was[i]) Object.defineProperty(all, n, was[i]!); else delete all[n]; }); }
}

/** 遊戲的最外層：和 App 一樣接上防連點 */
export const Phone = ({ children }: { children?: ReactNode }) => createElement('div', useSteadyTaps(), children);
/** 說好手指底下是哪一顆：量不出版面，由測試指定 */
export const lay = (doc: Document, under: () => Element | null | undefined): void => { (doc as unknown as { under: () => unknown }).under = () => under() ?? null; };
/** 手指點一下以外的事：程式代按（isTrusted: false）、手指剛碰到（type: 'pointerdown'）、正在捲（type: 'scroll'）、手指拖著開始捲（type: 'pointercancel'） */
export const fire = (el: Element | null | undefined, more: object): void => (el as unknown as El).fire(more);
/** 用鍵盤按現在停著的那一顆；按 Enter 會連帶按下去 */
export const key = (doc: Document, name: string): void => { const on = doc.activeElement; fire(on, { type: 'keydown', key: name }); if (name === 'Enter') fire(on, { detail: 0 }); };
