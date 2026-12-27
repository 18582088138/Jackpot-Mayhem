import assert from 'node:assert/strict';
import { verifyOddsEditor } from './verify-odds-editor.mjs';

export async function verifyWeapons(page) {
  const tested = await page.evaluate(() => {
    const newWeapons = Object.entries(Catalog.weapons).filter(([, w]) => w.number > 4);
    const icons = new Set();
    for (const [id, w] of newWeapons) {
      const s = Game.reset(),
        p = s.player;
      RewardOdds.save('test', RewardOdds.defaults());
      Game.pause('bag');
      const previews = [...document.querySelectorAll('.prize-pool [data-prize]')].map(
        (el) => el.dataset.prize,
      );
      if (previews.length !== Object.keys(Catalog.weapons).length || !previews.includes(id) || !previews.includes('cards'))
        throw Error('First-spin preview failed for ' + id);
      Game.resume();
      Game.begin();
      const target = s.enemies[0];
      s.enemies = [];
      s.drops = [];
      s.spawnIn = 99;
      s.coins = RewardStrategy.cost(s);
      const config = RewardOdds.defaults();
      config.rates = { weapon: 100, buff: 0, heal: 0, xp: 0 };
      for (const key of Object.keys(config.weapons)) config.weapons[key] = Number(key === id);
      RewardOdds.save('test', config);
      if (Game.spin()?.icon !== 'chest' || RewardStrategy.offer(s)?.choices[0] !== id || s.coins !== 0)
        throw Error('Chest pool failed for ' + id);
      advance(30);
      if (s.phase === 'playing') Game.openRewardChest();
      if (!Game.chooseReward(id) || s.weapons[id] !== 1 || s.rewardStrategy.weaponTimers[id] !== 30)
        throw Error('Weapon choice failed for ' + id);
      const tile = document.createElement('canvas');
      tile.width = tile.height = 64;
      Art.symbol(tile.getContext('2d'), id, 32, 32);
      if (!Art.symbols[id]) throw Error('Missing symbol for ' + id);
      icons.add(tile.toDataURL());
      // Isolate the new prize from the starter card and keep a stationary target in its path.
      s.weapons = { [id]: 1 };
      Object.assign(target, {
        x: p.x + (w.style === 'orbit' ? w.radius : 72),
        y: p.y,
        hp: 10000,
        maxHp: 10000,
        speed: 0,
      });
      s.enemies = [target];
      s.drops = [];
      s.spawnIn = 99;
      for (let i = 0; i < 24 && target.hp === 10000; i++) advance();
      if (!(target.hp < 10000)) throw Error('No combat hit for ' + id);
      if (['chain', 'nova'].includes(w.style) && !s.fx.some((fx) => fx.kind === 'cast' && fx.weapon === id))
        throw Error('Missing cast illustration for ' + id);
    }
    RewardOdds.save('test', RewardOdds.defaults());
    const s = Game.reset();
    s.weapons = Object.fromEntries(Object.keys(Catalog.weapons).slice(0, 9).map(id => [id, 6]));
    const held = Object.keys(s.weapons);
    s.weapons[held[1]] = 3;
    Game.pause('bag');
    const eligible = [...document.querySelectorAll('.prize-pool [data-prize]')].map((el) => el.dataset.prize);
    if (eligible.length !== Object.keys(Catalog.weapons).length - 8 || !eligible.includes(held[1]) || eligible.includes(held[0]))
      throw Error('The nine-slot backpack should keep replacement options and exclude max-level weapons');
    Game.resume();
    return { weapons: newWeapons.length, distinctIcons: icons.size };
  });
  assert.deepEqual(tested, { weapons: 30, distinctIcons: 30 });
  console.log('Passed all 30 new prize draws, distinct illustrations and combat hits.');
}

export async function verifyProgression(page) {
  const checked = await page.evaluate(() => {
    const mode = Game.mode,
      canvas = document.createElement('canvas');
    const c = canvas.getContext('2d', { willReadFrequently: true });
    function checkSilhouette(id, rank, pixels, previous) {
      if (!previous) return;
      let changed = 0, occupied = 0;
      for (let i = 3; i < pixels.length; i += 4) {
        const here = pixels[i] > 80, before = previous[i] > 80;
        if (here || before) occupied++;
        if (here !== before) changed++;
      }
      if (!occupied || changed / occupied < .09) throw Error('Indistinct silhouettes ' + id + ' Lv.' + rank);
    }
    for (const [id, base] of Object.entries(Catalog.weapons)) {
      const art = new Set();
      let previous;
      let previousPixels;
      for (let level = 1; level <= Progression.maxLevel; level++) {
        const w = Progression.weapon(id, level);
        if (previous && !(w.damage > previous.damage && w.cooldown < previous.cooldown))
          throw Error('Weapon growth ' + id + ' Lv.' + level);
        const tile = Art.symbolTile(id, level);
        canvas.width = tile.width;
        canvas.height = tile.height;
        c.drawImage(tile, 0, 0);
        const { width, height } = canvas;
        const pixels = c.getImageData(0, 0, width, height).data;
        checkSilhouette(id,level,pixels,previousPixels);
        previousPixels = pixels;
        const opaque = (x, y) => pixels[4 * (y * width + x) + 3] > 64;
        for (let x = 0; x < width; x++)
          if (opaque(x, 0) || opaque(x, height - 1)) throw Error('Clipped weapon trim ' + id + ' Lv.' + level);
        for (let y = 0; y < height; y++)
          if (opaque(0, y) || opaque(width - 1, y)) throw Error('Clipped weapon trim ' + id + ' Lv.' + level);
        art.add(canvas.toDataURL());
        previous = w;
      }
      if (art.size !== 6) throw Error('Repeated weapon appearance ' + id);
      // Hold a single target still and measure damage from the equipped Lv.6 weapon.
      const s = Game.reset(),
        p = s.player,
        w = Progression.weapon(id, 6);
      s.weapons = { [id]: 6 };
      s.spawnIn = 99;
      s.drops = [];
      const target = s.enemies[0];
      Object.assign(target, {
        x: p.x + (base.style === 'orbit' ? w.radius : 68),
        y: p.y,
        hp: 10000,
        maxHp: 10000,
        speed: 0,
      });
      s.enemies = [target];
      Game.begin();
      for (let k = 0; k < 100 && target.hp === 10000; k++) advance(1, 1000 / 60);
      const hits = (10000 - target.hp) / w.damage;
      if (hits < 0.99 || Math.abs(hits - Math.round(hits)) > 0.001) throw Error('Lv.6 damage ' + id);
    }
    for (const [id, route] of Object.entries(Evolution.mobs)) {
      if (new Set(route.names).size !== Progression.maxLevel) throw Error('Missing mob form ' + id);
      canvas.width = canvas.height = 80;
      let previous;
      for (let level = 1; level <= Progression.maxLevel; level++) {
        c.clearRect(0, 0, 80, 80);
        Art.portrait(c,Evolution.skin(id,level),80,80);
        const pixels = c.getImageData(0,0,80,80).data;
        checkSilhouette(id,level,pixels,previous);
        previous = pixels;
      }
    }
    for (const difficulty of Object.keys(Catalog.difficulties)) {
      const s = Game.reset(difficulty);
      s.weapons = {};
      s.drops = [];
      s.bossIndex = mode.bosses.length;
      Game.begin();
      for (let wave = 1; wave <= mode.waves.length; wave++) {
        s.time = (wave - 1) * mode.waveSeconds + 0.01;
        s.spawnIn = 0;
        s.enemies = [];
        advance(2, 1000 / 60);
        const e = s.enemies[0];
        const expected = Progression.enemy(Catalog.enemies[e.type], wave, mode, s.difficulty);
        if (
          e.spawnWave !== wave ||
          e.skin !== Evolution.skin(Catalog.enemies[e.type].skin, wave) ||
          e.r !== expected.radius ||
          e.maxHp !== expected.hp ||
          e.damage !== expected.damage ||
          e.speed !== expected.speed
        )
          throw Error('Spawn growth ' + difficulty + ' wave ' + wave);
        if (wave < mode.waves.length) {
          e.hp -= 3;
          const hp = e.hp;
          s.time = wave * mode.waveSeconds - 0.005;
          advance(2, 1000 / 60);
          if (e.hp !== hp || e.spawnWave !== wave) throw Error('Live enemy changed at wave boundary');
        }
      }
      for (const [i, slot] of mode.bosses.entries()) {
        s.bossIndex = i;
        s.time = slot.at - 0.006;
        s.enemies = [];
        s.spawnIn = 99;
        advance(2, 1000 / 60);
        const boss = s.enemies.find((e) => e.boss);
        const stats = Progression.enemy(
          Catalog.enemies[boss.type],
          Progression.waveAt(mode, slot.at),
          mode,
          s.difficulty,
        );
        if (
          boss.hp !== stats.hp ||
          boss.skillInterval !== stats.skillInterval ||
          boss.skillDamage !== stats.skillDamage
        )
          throw Error('Boss growth ' + boss.type);
      }
    }
    Game.reset();
    return Object.keys(Catalog.weapons).length * Progression.maxLevel;
  });
  assert.equal(checked, 204);
  console.log(
    'Passed 204 weapon appearances and stat sets, max-level combat, and enemy growth on both difficulties.',
  );
}

export async function verifyAtlas(browser, port) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    for (const url of [
      'http://127.0.0.1:' + port + '/atlas.html',
      new URL('../atlas.html', import.meta.url).href,
    ]) {
      await page.goto(url);
      await page.locator('.entry[data-key="weapon-apple"]').click();
      const plate = page.locator('.record-plate canvas');
      const before = await plate.evaluate((c) => c.toDataURL());
      await page.getByRole('button', { name: 'Lv.6', exact: true }).click();
      assert.notEqual(await plate.evaluate((c) => c.toDataURL()), before);
      assert.equal(await page.locator('.stat-list dd').first().innerText(), '112+19.44');
      assert.match(await page.locator('.record-finish').innerText(), /皇家晶冠果/);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('#record').open);
      await page.locator('.entry[data-key="mob-die"]').click();
      const startingDie = await plate.evaluate((c) => c.toDataURL());
      await page.getByRole('button', { name: '第 6 波', exact: true }).click();
      assert.notEqual(await plate.evaluate((c) => c.toDataURL()), startingDie);
      assert.match(await page.locator('.record-finish').innerText(), /骰塔巨像/);
      assert.equal(await page.locator('.stat-list dd').first().innerText(), '54+6');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('#record').open);
      const cards = page.locator('.entry');
      const count = await page.evaluate(() => Archive.entries.length);
      assert.equal(await cards.count(), count);
      const missing = await page.evaluate(() => {
        const keys = new Set(Archive.entries.map(e => e.key));
        const expected = ['mob-chipForeman'];
        for (const area of ['plaza', ...Object.keys(StoryPark.venues), 'finale']) {
          expected.push('prop-area-' + area);
          const layout = StoryScenery.create(area, StoryPark, ...Catalog.maps.midway.spawn);
          for (const p of layout.props) {
            if (!['portal', 'lever', 'marquee'].includes(p.type)) expected.push('prop-' + p.type);
          }
        }
        return expected.filter(key => !keys.has(key));
      });
      assert.deepEqual(missing, []);
      await page.locator('.entry[data-key="prop-area-duck"]').click();
      assert.match(await page.locator('#record-body').innerText(), /弯栈桥/);
      await page.locator('.related').click();
      assert.equal(await page.locator('#record-title').innerText(), '发条鸭船长');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('#record').open);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
      await page.locator('#show-new').click();
      assert.equal(await cards.count(), 30);
      await page.locator('#mechanic').selectOption('return');
      assert.equal(await cards.count(), 5);
      await cards.first().click();
      const first = await page.locator('#record-title').innerText();
      await page.locator('#next').click();
      assert.notEqual(await page.locator('#record-title').innerText(), first);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('#record').open);
      await page.locator('[data-group="boss"]').click();
      await page.locator('#query').fill('B-001');
      assert.equal(await cards.count(), 1);
      const header = await page.locator('.mast').elementHandle();
      const address = page.url().split('#')[0];
      const nav = page.getByRole('navigation', { name: '游园图鉴', exact: true });
      await cards.first().click();
      await page.waitForURL(address + '#bosses/venue-roulette');
      const waitForBoss = name => page.locator('#boss-name').filter({ hasText: name }).waitFor();
      await waitForBoss('旋风轮盘');
      assert.equal(await nav.locator('[aria-current="page"]').innerText(), 'Boss 图鉴');
      assert.ok(await page.locator('#collection').isHidden());
      assert.ok(await page.locator('#enter-game').isVisible());
      assert.match(await page.locator('#encounter').innerText(), /18、24、30/);
      await page.getByRole('link', { name: '追逐形态' }).click();
      await waitForBoss('脱轴飞轮');
      assert.equal(await page.locator('#boss-name').innerText(), '脱轴飞轮');
      assert.match(await page.locator('#reward').innerText(), /三秒/);
      await page.goBack();
      await waitForBoss('旋风轮盘');
      assert.equal(await page.locator('#boss-name').innerText(), '旋风轮盘');
      await page.locator('#sections [data-section="patrol"]').click();
      await waitForBoss('连号检票员');
      assert.match(await page.locator('#encounter').innerText(), /5:00/);
      await page.locator('#sections [data-section="finale"]').click();
      await waitForBoss('安可先生');
      assert.equal(await page.locator('#moves dt').count(), 3);
      await page.locator('#sections [data-section="test"]').click();
      await page.locator('#sections [data-section="test"][aria-current]').waitFor();
      assert.equal(await page.locator('#boss-picker option').count(), 23);
      await page.locator('#boss-picker').selectOption('test-bossSlot');
      await waitForBoss('金冠老虎机');
      assert.match(await page.locator('#encounter').innerText(), /星灯轮盘场在 1:45 固定登场/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
      assert.equal(await page.evaluate(() => [...BossGuide.pages.values()].every(p =>
        p.intro && p.encounter && p.reward && p.moves.every(([name, hint]) => name && hint))), true);
      await page.locator('#connections a').filter({ hasText: '发条手柄' }).click();
      assert.equal(await page.locator('#record-title').innerText(), '发条手柄');
      await page.keyboard.press('Escape');
      await page.locator('#record').waitFor({ state: 'hidden' });
      await page.waitForURL(address + '#bosses/test-bossSlot');
      await waitForBoss('金冠老虎机');
      await page.goForward();
      await page.locator('#record[open]').waitFor();
      assert.equal(await page.locator('#record-title').innerText(), '发条手柄');
      await page.goBack();
      await page.locator('#record').waitFor({ state: 'hidden' });
      await nav.getByText('摇奖赔率').click();
      await page.locator('#odds').waitFor();
      assert.ok(await page.locator('#bosses').isHidden());
      await page.goBack();
      await waitForBoss('金冠老虎机');
      await nav.getByText('馆藏目录').click();
      await cards.first().waitFor();
      assert.equal(await page.locator('#query').inputValue(), 'B-001');
      assert.equal(await page.locator('#tabs [aria-pressed="true"]').getAttribute('data-group'), 'boss');
      assert.equal(await cards.count(), 1);
      assert.equal(await header.evaluate(el => el === document.querySelector('.mast')), true);
      assert.equal(context.pages().length, 1);
      await nav.getByText('Boss 图鉴').click();
      await page.waitForURL(address + '#bosses');
      await waitForBoss('倒片放映师');
      await page.goBack();
      await cards.first().waitFor();
      // Bookmarks to the former standalone page retain the selected form and game return link.
      await page.goto(new URL('bosses.html?from=game#chase-film', url).href);
      await page.waitForURL(url + '?from=game#bosses/chase-film');
      await waitForBoss('追光放映车');
      assert.match(await page.locator('#enter-game').innerText(), /返回游戏/);
      // Existing bookmarks still open the record and its related item.
      await page.goto(url + '#boss-roulette');
      await page.locator('.related').click();
      assert.equal(await page.locator('#record-title').innerText(), '黄铜轴承');
      await page.locator('.related').click();
      assert.equal(await page.locator('#record-title').innerText(), '旋风轮盘');
      await page.locator('#close-record').click();
      await page.waitForFunction(() => !document.querySelector('#record').open);
      await page.locator('#query').fill('unmatched-input');
      await page.locator('#clear').click();
      assert.equal(await cards.count(), count);
      await page.goto(url + '#item-coin');
      assert.equal(await page.locator('#record-title').innerText(), '游园硬币');
      await page.locator('#close-record').click();
      await verifyOddsEditor(page, url);
      assert.deepEqual(errors, []);
    }
    console.log(
      'Passed HTTP and offline atlas browsing, search, filters, details, related drops and mobile layout.',
    );
  } finally {
    await context.close();
  }
}
