/** 與角色圖走同一條載入路徑，單檔版才能內嵌，分包版只取一次。 */
import sheet from './travel-kit.webp';

if (typeof document !== 'undefined') {
  document.documentElement.style.setProperty('--travel-kit', 'url("' + sheet + '")');
}
