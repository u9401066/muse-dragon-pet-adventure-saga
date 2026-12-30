// 搭驛馬：從大道上叫、從城裡叫，到了長明城再出城，都要站在長明城外。大道上另外走一趟，把回報位置的時機固定在換場那一刻。GAME=<網址> node ride.cjs
const {chromium} = require('playwright'), fs = require('fs'), path = require('path'), {trial, pin, pinned} = require('./pin.cjs');
const R = path.resolve(__dirname, '../..'), J = f => JSON.parse(fs.readFileSync(path.join(R, f)));
const K = J('src/content/maps/kingdom.json'), CITY = 'everlight', PORT = 'three-lamps-harbor';
const port = J(`src/content/maps/${PORT}.json`);
const places = K.regions.flatMap(r => r.stops);
const pier = places.find(p => p.name === port.name), town = [K.center.at[0], K.center.at[1] + 2.4];
(async () => {
  const b = await chromium.launch({executablePath: process.env.CHROMIUM, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']}); let bad = 0;
  const run = async (name, mapPos, due = false) => {
    const c = await b.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}), p = await c.newPage(); p.setDefaultTimeout(20000);
    p.on('pageerror', e => { bad++; console.log(name, 'ERR', e.message.slice(0, 160)); });
    const d = J('dev-saves/newbie.json'); d.player.mapPos = mapPos; (d.settings ??= {}).encounters = false; d.progress.explored ??= {};
    d.dragon.lastTick = d.sync.updatedAt = new Date().toISOString();
    d.progress.flags.push('tip-walk'); const g0 = J('src/content/story/ch-g0-last-line.json'), end = Object.values(g0.nodes).find(n => n.type === 'ending');
    d.progress.story['ch-g0-last-line'] = {beat: 0, at: null, ending: end.endingId, turns: []}; for (const z of [CITY, PORT]) d.progress.explored[z] ??= [[1, 1]];
    const where = async () => p.evaluate(() => JSON.parse(localStorage.getItem('dragon-book-1')).player.mapPos);
    try {
      await p.goto(due ? trial(process.env.GAME) : process.env.GAME); await p.evaluate(s => localStorage.setItem('dragon-book-1', JSON.stringify(s)), d); await p.reload();
      const menu = p.locator('.bar button, nav button, button').filter({hasText: /^地圖$/}).first();
      await p.locator('.book .go').first().click(); const go = p.getByRole('button', {name: '接著走'});
      await go.or(menu).first().waitFor({timeout: 30000}); await p.waitForTimeout(600); if (await go.count()) await go.first().tap();
      await menu.waitFor(); await p.waitForTimeout(1200); if (due) await pin(p); await menu.tap(); await p.waitForTimeout(600);
      const all = p.getByRole('button', {name: '全圖', exact: true}).or(p.getByRole('tab', {name: '全圖', exact: true})); if (await all.count()) await all.first().tap();
      await p.locator('.sheet.map').waitFor(); await p.waitForTimeout(500);
      await p.locator('.sheet.map .stop[aria-label="長明城"]').evaluate(e => e.click()); await p.waitForTimeout(500);
      await p.getByRole('button', {name: '搭驛馬'}).tap();
      await p.getByText('驛馬把你們送到了').waitFor({timeout: 40000}); await p.waitForTimeout(1500); await p.screenshot({path: `ride-${name}-1.png`});
      if (due && !await pinned(p)) throw Error('畫面沒有停住過，這一趟沒有測到');
      await p.getByRole('button', {name: '離開', exact: true}).tap();
      let at; for (let i = 0; i < 40; i++) { at = await where(); if (at?.zone === 'kingdom' && i > 14) break; await p.waitForTimeout(700); }
      await p.screenshot({path: `ride-${name}-2.png`});
      const ok = at?.zone === 'kingdom' && Math.hypot(at.at[0] - town[0], at.at[1] - town[1]) < 6; if (!ok) bad++;
      console.log(ok ? '✓' : '✗', name, '出城站在', JSON.stringify(at), '長明城外', town, '三燈港', pier.at);
    } catch (e) { bad++; console.log('✗', name, e.message.slice(0, 260)); await p.screenshot({path: `ride-${name}-x.png`}).catch(() => {}); }
    await c.close();
  };
  const road = {zone: 'kingdom', at: [pier.at[0], pier.at[1] + 1.6]};
  await run('大道上，正好要回報位置', road, true);
  await Promise.all([run('大道上', road), run('城裡', {zone: PORT, at: [(port.spawn[0] + .5) * 48, (port.spawn[1] + .5) * 48]})]);
  await b.close(); console.log(bad ? `✗ ${bad} 個問題` : '✓ 出城都站對地方'); process.exit(bad ? 1 : 0);
})();
