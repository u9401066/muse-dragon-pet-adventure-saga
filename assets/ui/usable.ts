/** 行動瀏覽器打開鍵盤後，100dvh 有時仍包含鍵盤。放大閱讀時保持原版面。 */
export function visibleBox(height: number, view: Pick<VisualViewport, 'height' | 'offsetTop' | 'scale'>) {
  if (view.scale !== 1 || view.height <= 0 || height - view.height < 2) return null;
  const h = Math.floor(view.height);
  return { h, y: Math.max(0, Math.min(height - h, Math.round(view.offsetTop))) };
}

/** 只在可見區變動時排一次版。不查詢遊戲圖層，不掛遊戲更新迴圈。 */
export function trackViewport(win: Window) {
  const view = win.visualViewport;
  if (!view) return;
  const doc = win.document, style = doc.documentElement.style;
  let frame = 0;
  const update = () => {
    frame = 0;
    const box = visibleBox(win.innerHeight, view);
    if (!box) {
      style.removeProperty('--usable-h');
      style.removeProperty('--usable-top');
      return;
    }
    style.setProperty('--usable-h', box.h + 'px');
    style.setProperty('--usable-top', box.y + 'px');
    const el = doc.activeElement;
    if (el?.matches('.phone :is(input,textarea,select)')) el.scrollIntoView({block: 'nearest'});
  };
  const queue = () => { if (!frame) frame = win.requestAnimationFrame(update); };
  view.addEventListener('resize', queue);
  view.addEventListener('scroll', queue);
  win.addEventListener('resize', queue);
  update();
}
