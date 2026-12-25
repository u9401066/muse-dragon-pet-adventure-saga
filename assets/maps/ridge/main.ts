import { Backdrop } from './pan.ts';
import { travel, mapKm, stageMetres } from './scale.ts';
import { PER_METER } from '../../map/scale.ts';
import { route, fullScale } from './route.ts';
import { art } from './art.ts';
import { Stage, viewpoint } from './scene.ts';
import { materials, terrain, type Images, type Surface } from './surface.ts';
import { flat } from './flat.ts';

const el = (id: string) => document.getElementById(id)!;
const button = (id: string) => el(id) as HTMLButtonElement;
const path = el('path') as HTMLInputElement, stats = el('stats'), loading = el('loading');
const canvas = (id: string) => el(id) as HTMLCanvasElement;

async function boot() {
  const distance = el('distance') as HTMLSelectElement;
  const params = new URLSearchParams(location.search);
  const choice = params.get('scale');
  if (choice && ['base', '1', '10', '30'].includes(choice)) distance.value = choice;
  const factor = () => distance.value === 'base' ? 1 : fullScale / Number(distance.value);
  route.expand(factor());
  const images: Images = {};
  await Promise.all(Object.entries({ ...materials, ...art }).map(async ([name, url]) => {
    const img = new Image(); img.src = url;
    await img.decode(); images[name] = img;
  }));
  const forest = canvas('forest'), stage = new Stage(forest.getContext('2d')!, images);
  let land = canvas('land'), surface: Surface, backdrop: Backdrop;
  let low = ((navigator as {deviceMemory?: number}).deviceMemory ?? 8) <= 4;
  let s = 0, dir = 1, walking = false, overhead = false, speed = 1, useFlat = false;
  let w = 0, h = 0, ratio = 1, last = 0, count = 0, since = 0, fps = 0, pending = 0;
  let report = { draws: 0, triangles: 0, images: 0 };
  function resize() {
    w = Math.max(1, forest.clientWidth); h = Math.max(1, forest.clientHeight);
    ratio = Math.min(low ? 1 : 1.6, devicePixelRatio, Math.sqrt((low ? 600000 : 1500000) / (w * h)));
    forest.width = Math.max(1, Math.round(w * ratio));
    forest.height = Math.max(1, Math.round(h * ratio));
    backdrop = new Backdrop(land, surface, low ? .88 : ratio);
    button('quality').textContent = low ? '省電' : '精細';
    request();
  }
  function fallback() {
    const next = document.createElement('canvas');
    next.id = 'land'; land.replaceWith(next); land = next;
    surface = flat(land, images);
    useFlat = true; overhead = false;
    button('angle').disabled = true; button('angle').textContent = '平面';
    resize();
  }
  const force = new URLSearchParams(location.search).get('canvas') === '1';
  try {
    const gl = !force && land.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) fallback();
    else {
      surface = terrain(gl, images);
      land.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        if (useFlat) return;
        surface.dispose(); fallback();
      }, { once: true });
    }
  } catch (error) { console.warn('改以平面顯示', error); fallback(); }

  const rate = travel.rate;
  const status = () => ({ s, total: route.length, kilometres: travel.roadKm, metres: travel.roadM, scale: fullScale / route.expansion, mode: surface.mode, ...report, redraws: backdrop.redraws, fps, ratio, walking, dir, speed, overhead });
  Object.assign(window, { ridge: status });
  function request() {
    if (!pending && !document.hidden) pending = requestAnimationFrame(frame);
  }
  function frame(now: number) {
    pending = 0;
    if (document.hidden) return;
    if (walking && low && last && now - last < 31) { request(); return; }
    if (walking) {
      s = Math.max(0, Math.min(route.length, s + dir * speed * rate * (last ? Math.min(150, now - last) / 1000 : 0)));
      if ((s === 0 && dir < 0) || (s === route.length && dir > 0)) { walking = false; dir *= -1; }
      if (!since) since = now;
      if (++count > 1 && now - since >= 800) {
        fps = Math.round((count - 1) * 1000 / (now - since)); since = now; count = 1;
      }
    }
    last = walking ? now : 0;
    const view = viewpoint(s, w, h, overhead, useFlat);
    report = { ...backdrop.move(view), images: stage.draw(view, s, dir, walking, low) };
    const p = route.at(s);
    const pct = s / route.length * 1000;
    const m = stageMetres(s), progress = m < 1000 ? m.toFixed(1) + ' 公尺' : (m / 1000).toFixed(2) + ' 公里';
    if (el('metres').textContent !== progress) el('metres').textContent = progress;
    path.setAttribute('aria-valuetext', progress);
    path.value = String(pct); path.style.setProperty('--done', pct / 10 + '%');
    const name = s < 620 ? '長明城' : route.length - s < 520 ? '石磨鎮' : dir > 0 ? '往石磨鎮' : '往長明城';
    if (el('place').textContent !== name) el('place').textContent = name;
    el('needle').setAttribute('transform', 'rotate(' + Math.atan2(dir * p.dx, -dir * p.dy) * 180 / Math.PI + ')');
    const endpoint = s === 0 || s === route.length;
    button('back').disabled = endpoint && !walking;
    const action = walking ? '暫停' : !s || s === route.length ? (dir === 1 ? '出發' : '回程') : '繼續走';
    if (button('walk').textContent !== action) button('walk').textContent = action;
    const seconds = Math.round(route.length / rate / speed);
    if (!stats.hidden) stats.textContent = [
      (useFlat ? '平面後備' : '立體地形') + ' · ' + surface.mode + '　' + (walking && fps ? fps + ' FPS' : walking ? '取樣中' : '已暫停'),
      '全程約 ' + (seconds >= 3600 ? Math.floor(seconds / 3600) + ' 小時 ' : '') + Math.floor(seconds / 60 % 60) + ' 分 ' + seconds % 60 + ' 秒',
      '全圖含海域　' + travel.widthKm + ' × ' + travel.heightKm + ' 公里',
      '王國里程　' + mapKm(s).toFixed(2) + ' / ' + travel.roadKm.toFixed(2) + ' 公里',
      '模型距離　' + stageMetres(s).toFixed(1) + ' / ' + travel.roadM.toFixed(1) + ' 公尺',
      ...(useFlat ? [] : ['相對城門高差　' + (view.z / PER_METER).toFixed(1) + ' 公尺']),
      '每公尺 ' + PER_METER + ' 世界像素　' + '鏡頭 ' + view.zoom.toFixed(2) + '×',
      '地表 ' + report.draws + ' 塊　' + report.triangles.toLocaleString() + ' 個三角形',
      '可見立牌 ' + report.images + '　繪圖倍率 ' + ratio.toFixed(2) + '×',
      '拖曳下方路線，或點兩端地名跳至城鎮。'
    ].join('\n');
    loading.hidden = true;
    if (walking) request();
  }
  function seek(to: number) {
    s = to; walking = false; last = since = fps = count = 0;
    if (s === 0) dir = 1;
    if (s === route.length) dir = -1;
    request();
  }
  distance.onchange = () => {
    const pct = s / route.length;
    route.expand(factor());
    backdrop = new Backdrop(land, surface, low ? .88 : ratio);
    seek(pct * route.length);
  };
  path.oninput = () => seek(Number(path.value) / 1000 * route.length);
  button('start').onclick = () => seek(0);
  button('end').onclick = () => seek(route.length);
  button('walk').onclick = () => {
    if (!walking) { if (s === 0) dir = 1; if (s === route.length) dir = -1; }
    walking = !walking; last = since = fps = count = 0; request();
  };
  button('back').onclick = () => { dir *= -1; request(); };
  button('speed').onclick = () => {
    speed = speed === 1 ? 2 : speed === 2 ? 4 : 1;
    button('speed').textContent = speed + '×'; request();
  };
  button('quality').onclick = () => { low = !low; resize(); };
  button('angle').onclick = () => { overhead = !overhead; button('angle').textContent = overhead ? '斜視' : '俯視'; request(); };
  button('info').onclick = () => { stats.hidden = !stats.hidden; button('info').setAttribute('aria-expanded', String(!stats.hidden)); request(); };
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (pending) cancelAnimationFrame(pending);
    pending = last = count = since = fps = 0; request();
  });
  resize();
}
boot().catch(error => { loading.textContent = '試走無法載入，請重新開啟。'; console.error(error); });
