/** 家人共用的裝置偏好。不要跟故事存檔一起回溯。 */
const key = 'muse-rpg-gentle-v1';
function read() {
  try { return localStorage.getItem(key) === '1'; } catch { return false; }
}
let enabled = read();
const listeners = new Set<() => void>();
export function gentle() { return enabled; }
export function onGentle(fn: () => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
export function setGentle(on: boolean) {
  const changed = enabled !== on;
  enabled = on;
  if (changed) for (const fn of [...listeners]) fn();
  try {
    localStorage.setItem(key, on ? '1' : '0');
    return true;
  } catch { return false; }
}
