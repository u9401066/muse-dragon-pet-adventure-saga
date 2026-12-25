/** 與角色圖走同一條載入路徑，單檔版才能內嵌，分包版只取一次。 */
import sheet from './travel-kit.webp';
import hall from '../items/pack/art/hall.webp';
import socket from '../items/pack/art/socket.webp';
import dock from './walk/dock-frame.webp';
import pal from './walk/pal-ring.webp';
import base from './walk/stick-base.webp';
import knob from './walk/stick-knob.webp';
import icons from './walk/icons.webp';
import tab from './walk/tab.webp';
import heed from './walk/heed.webp';

if (typeof document !== 'undefined') {
  // 系統鍵只畫齒輪，圖檔失效時補上看得見的按鈕名稱。
  const symbols = new Image();
  symbols.onerror = () => document.documentElement.style.setProperty('--cog-label', '"系統"');
  symbols.src = icons;
  const images = {
    armory: hall, socket, 'travel-kit': sheet,
    'dock-frame': dock, 'pal-ring': pal, 'stick-base': base, 'stick-knob': knob,
    'walk-icons': icons, 'walk-tab': tab, 'walk-heed': heed,
  };
  for (const [name, url] of Object.entries(images)) {
    document.documentElement.style.setProperty('--' + name, 'url("' + url + '")');
  }
}
