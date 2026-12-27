/** 在可分段的載入工作中讓出主執行緒。支援的手機瀏覽器不必等巢狀計時器的最低延遲。 */
export function paintPause(): Promise<void> {
  const scheduler = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  return scheduler?.yield?.() ?? new Promise<void>(resolve => setTimeout(resolve, 0));
}
