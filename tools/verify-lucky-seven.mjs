import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { installGameClock } from './verify-clock.mjs';
import { verifyOddsEditor } from './verify-odds-editor.mjs';
import { verifyMachine, verifyTemporaryHealth } from './verify-story-machine.mjs';

const venues = ['film', 'popcorn', 'puppet', 'duck', 'roulette'];

async function admit(page, url, touch = false) {
  const activate = target => touch ? target.tap() : target.click();
  await page.goto(url);
  assert.ok(await page.locator('#title-screen').isVisible(), 'Missing title screen at ' + url);
  await activate(page.locator('#choose-stage'));
  const choices = await page.locator('[name="stage"]').evaluateAll(inputs => inputs.map(input => input.value));
  for (const id of ['lucky7', 'midway', 'roulette']) assert.ok(choices.includes(id), 'Missing course ' + id);
  await activate(page.locator('.stage-ticket').filter({ hasText: /幸运\s*7\s*巡游/ }));
  await activate(page.locator('#enter-stage'));
  const start = await page.evaluate(() => {
    const { stageId, story, phase } = Game.state;
    return [stageId, story?.area, story?.sevens, phase, Game.mode.duration];
  });
  assert.deepEqual(start, ['lucky7', 'plaza', 0, 'playing', 1800], 'Official course admission');
}

async function interact(page, point, expectedArea, touch = false) {
  const before = await page.evaluate(({ point, touch }) => {
    Object.assign(Game.state.player, point);
    if (touch) advance(4); // Refresh the real touch control after positioning.
    return { prompt: Game.storyPrompt(), time: Game.state.time };
  }, { point, touch });
  assert.ok(before.prompt, 'Missing action near ' + JSON.stringify(point));
  if (touch) await page.locator('#story-action').tap();
  else await page.keyboard.press('e');
  const after = await page.evaluate(() => [Game.state.story.area, Game.state.time]);
  assert.equal(after[0], expectedArea, before.prompt);
  assert.equal(after[1], before.time, 'Door reset or advanced the clock');
}

async function clearVenue(page, id) {
  const battle = await page.evaluate(id => {
    const s = Game.state, venue = s.story.venues[id], actorIds = new Set();
    const batches = [], forms = new Set(), skins = new Set();
    let firstForm;
    // Fast-forward combat with a powerful real chain weapon. The game owns spawning,
    // damage, kill processing, room advancement, and every drop/pickup throughout.
    s.weapons = { chime: 6 };
    const power = s.player.power;
    s.player.power = 10000;
    for (let frame = 0; frame < 360 && venue.status !== 'pending'; frame++) {
      const enemies = s.enemies.filter(e => !e.dead);
      const target = enemies[0];
      for (const e of enemies) {
        if (e.venueId !== id) throw Error('Foreign actor in ' + id);
        if (e.grade === 'boss') {
          forms.add(e.id);
          firstForm = { speed: e.speed, hp: e.maxHp, type: e.type };
        } else if (!actorIds.has(e.id)) {
          actorIds.add(e.id);
          skins.add(e.skin);
          batches[e.batch] = (batches[e.batch] || 0) + 1;
        }
      }
      if (target) Object.assign(s.player, { x: target.x + 105, y: target.y });
      s.cooldowns.chime = target ? 0 : 999;
      advance(1, 1000 / 60);
    }
    s.weapons = {};
    s.player.power = power;
    const drops = s.drops.filter(d => ['seven', 'chest'].includes(d.type));
    return { batches, skins: [...skins].sort(), expectedSkins: StoryPark.venues[id].mobs.map(m => m.skin).sort(),
      forms: forms.size, firstForm, status: venue.status, drops: drops.map(d => ({ type: d.type, x: d.x, y: d.y })) };
  }, id);
  assert.equal(battle.status, 'pending', 'Unfinished venue ' + id);
  assert.deepEqual(battle.batches, [18, 24, 30], id + ' batch sizes');
  assert.deepEqual(battle.skins, battle.expectedSkins, id + ' theme');
  assert.equal(battle.forms, 1, id + ' first forms');
  assert.equal(battle.firstForm.type, id);
  assert.equal(battle.drops.length, 1, id + ' route drops');
  return battle;
}

async function spinAfterPickup(page, sevens, price) {
  const balance = await page.evaluate(price => {
    const s = Game.state;
    s.coins = Math.max(s.coins, price);
    return s.coins;
  }, price);
  await page.keyboard.press('b');
  assert.deepEqual(await page.evaluate(() => [Game.state.phase, Game.state.spins, Game.state.coins,
    document.querySelector('dialog').open]), ['playing', price, balance - price, false]);
  await page.evaluate(() => advance(38));
  const board = await page.locator('#story-board').getAttribute('aria-label');
  const { spin, names } = await page.evaluate(() => {
    const spin = Game.state.lastSpin;
    const names = spin.board.map(id => id === 'heart' ? '红心' : id.startsWith('buff:') ?
      SlotOdds.buffs[id.slice(5)].name : Catalog.weapons[id].name);
    return { spin, names };
  });
  const lines = [[0,1,2], [3,4,5], [6,7,8], [0,4,8], [6,4,2]];
  const active = [[0], [0,2], [0,1,2], [0,1,2,3,4]][sevens];
  for (const [row, label] of ['上横线：', '中横线：', '下横线：'].entries()) {
    assert.equal(board.includes(label), active.includes(row));
    if (active.includes(row)) assert.ok(board.includes(label + names.slice(3*row, 3*row+3).join('、')));
  }
  const wins = active.filter(id => {
    const [a,b,c] = lines[id];
    return spin.board[a] === spin.board[b] && spin.board[b] === spin.board[c];
  });
  assert.deepEqual(new Set(spin.winningLines), new Set(wins));
  assert.equal(spin.cost, price);
}

async function verifyRoute(page) {
  const park = await page.evaluate(() => {
    Game.state.player.invul = 10000;
    Game.state.weapons = {};
    const order = Object.keys(Game.state.story.venues).sort((a, b) =>
      Number(Game.state.story.venues[b].reward === 'seven') - Number(Game.state.story.venues[a].reward === 'seven'));
    return { venues: StoryPark.venues, exit: StoryPark.exit, lever: StoryPark.lever, order };
  });
  assert.deepEqual([...park.order].sort(), [...venues].sort());
  await page.evaluate(lever => Object.assign(Game.state.player, lever), park.lever);
  await page.keyboard.press('e');
  assert.equal(await page.evaluate(() => Game.state.story.area), 'plaza', 'Premature final lever');
  const sevens = [], chests = [];
  let price = 1;
  const pursuers = () => page.evaluate(() => Game.state.story.pursuers.map(e => ({
    id: e.id, venue: e.venueId, x: e.x, y: e.y, hp: e.hp, waitingAt: e.waitingAt,
    active: Game.state.enemies.includes(e) && !e.dead,
  })));
  for (const id of park.order) {
    const door = park.venues[id].door;
    await interact(page, door, id);
    const waiting = await pursuers();
    assert.equal(waiting.length, sevens.length);
    for (const e of waiting) {
      assert.equal(e.waitingAt, id);
      assert.equal(e.active, false);
      assert.ok(Math.hypot(e.x - door.x, e.y - door.y) < 140, 'Pursuer waiting outside ' + id);
    }
    const saved = await page.evaluate(() => {
      const s = Game.state, e = s.enemies[0];
      e.hp -= 1;
      return { id: e.id, hp: e.hp, x: e.x, y: e.y, count: s.enemies.length };
    });
    await interact(page, park.exit, 'plaza');
    const resumed = await pursuers();
    assert.equal(resumed.length, waiting.length);
    for (const [i, e] of resumed.entries()) {
      assert.ok(e.active && !e.waitingAt);
      assert.deepEqual([e.id, e.x, e.y, e.hp], [waiting[i].id, waiting[i].x, waiting[i].y, waiting[i].hp]);
    }
    const otherId = park.order.find(other => other !== id);
    if (id === park.order[0]) {
      await interact(page, park.venues[otherId].door, otherId);
      assert.ok(await page.evaluate(id => Game.state.enemies.every(e => e.venueId === id), otherId));
      await interact(page, park.exit, 'plaza');
    }
    await interact(page, door, id);
    assert.deepEqual(await page.evaluate(saved => {
      const s = Game.state, e = s.enemies.find(e => e.id === saved.id);
      return e && { id: e.id, hp: e.hp, x: e.x, y: e.y, count: s.enemies.length };
    }, saved), saved, 'Wounded mob persisted in ' + id);

    const parked = await pursuers();
    const battle = await clearVenue(page, id);
    assert.deepEqual(await pursuers(), parked, 'Offscreen pursuers moved during the venue battle');
    const [drop] = battle.drops;
    assert.equal((await pursuers()).length, sevens.length, 'Second form before pickup');
    await interact(page, park.exit, 'plaza');
    assert.match(await page.locator('#story-route').innerText(), /待领取/);
    if (id === park.order[0]) {
      await interact(page, park.venues[otherId].door, otherId);
      assert.ok(await page.evaluate(() => Game.state.drops.every(d => d.type !== 'seven' && d.type !== 'chest')));
      await interact(page, park.exit, 'plaza');
    }
    await interact(page, door, id);
    const reentry = await page.evaluate(() => {
      const s = Game.state;
      return { drops: s.drops.filter(d => ['seven','chest'].includes(d.type)).map(d => ({ type: d.type, x: d.x, y: d.y })),
        coins: s.coins, looseCoins: s.drops.filter(d => d.type === 'coin').length,
        relics: s.relics.length, sevens: s.story.sevens };
    });
    assert.deepEqual(reentry.drops, [drop], 'Pending drop persisted in ' + id);
    assert.equal(reentry.sevens, sevens.length);
    const claimed = await page.evaluate(({ id, drop }) => {
      const s = Game.state;
      Object.assign(s.player, { x: drop.x, y: drop.y });
      for (let i = 0; i < 30 && !s.story.venues[id].claimed; i++) advance(1, 50);
      const e = s.story.pursuers.find(e => e.venueId === id);
      return { status: s.story.venues[id].status, sevens: s.story.sevens, coins: s.coins,
        looseCoins: s.drops.filter(d => d.type === 'coin').length,
        relics: [...s.relics], relicName: Catalog.enemies[id].relic, cost: StoryJackpot.cost(s),
        form: e && { skin: e.skin, speed: e.speed, hp: e.maxHp, x: e.x, y: e.y,
          active: s.enemies.includes(e) && e.area === id && !e.dead } };
    }, { id, drop });
    assert.equal(claimed.status, 'cleared', id + ' pickup');
    assert.equal(claimed.cost, price, 'Door or seven changed the next spin price');
    if (drop.type === 'seven') {
      sevens.push(id);
      assert.equal(claimed.form.skin, park.venues[id].pursuerSkin);
      assert.ok(claimed.form.active && claimed.form.hp > battle.firstForm.hp && claimed.form.speed > battle.firstForm.speed);
      assert.ok(Math.hypot(claimed.form.x - drop.x, claimed.form.y - drop.y) < 50, 'Transformation location');
      await spinAfterPickup(page, sevens.length, price++);
    } else {
      chests.push(id);
      assert.equal(claimed.form, undefined, 'Chest created a pursuer');
      assert.equal(claimed.coins + claimed.looseCoins - reentry.coins - reentry.looseCoins, 5, id + ' chest coins');
      assert.deepEqual(claimed.relics.slice(reentry.relics), [claimed.relicName]);
    }
    assert.equal(claimed.sevens, sevens.length);
    await interact(page, park.exit, 'plaza');
    const chasing = await pursuers();
    assert.equal(chasing.length, sevens.length);
    assert.ok(chasing.every(e => e.active && !e.waitingAt));
    await interact(page, door, id);
    assert.deepEqual(await page.evaluate(() => {
      const s = Game.state;
      advance(2);
      return [s.story.venues[s.story.area].status, s.enemies.filter(e => e.boss).length,
        s.drops.filter(d => ['seven','chest'].includes(d.type)).length, s.story.sevens];
    }), ['cleared', 0, 0, sevens.length], 'Cleared venue repeated a reward');
    await interact(page, park.exit, 'plaza');
  }
  assert.equal(sevens.length, 3);
  assert.equal(chests.length, 2);
  assert.equal(await page.evaluate(() => Game.state.story.area), 'plaza');
  await interact(page, park.lever, 'finale');
  const finale = await page.evaluate(() => {
    const s = Game.state, boss = s.enemies.find(e => e.grade === 'final');
    if (s.enemies.length !== 1 || boss?.skin !== 'encore') throw Error('Expected Encore alone on stage');
    if (!s.story.pursuers.every(e => e.waitingAt === 'finale')) throw Error('Missing escorts outside finale');
    s.weapons = { chime: 6 };
    s.player.power = 10000;
    Object.assign(s.player, { x: boss.x + 110, y: boss.y });
    const acts = new Set(), replays = new Set();
    for (let i = 0; i < 700 && s.phase === 'playing'; i++) {
      acts.add(boss.act);
      if (boss.showVenue) replays.add(boss.showVenue);
      advance();
    }
    return { acts: [...acts], replays: [...replays].sort(), phase: s.phase };
  });
  assert.deepEqual(finale, { acts: [1, 2, 3], replays: [...sevens].sort(), phase: 'won' });
  assert.ok(await page.getByRole('button', { name: '再来一局' }).isVisible());
  console.log('Lucky 7: five complete venues, 15 waves, 3 sevens, 2 chests, waiting/resuming escorts and all three Encore acts won via the manual lever.');
}

async function verifySchedule(page) {
  // Walk from the real spawn, earn the first spin, and pass through a venue gate using only player input.
  await page.keyboard.down('ArrowLeft');
  const arrival = await page.evaluate(() => {
    for (let frame = 0; frame < 70 && !Game.storyPrompt().includes(StoryPark.venues.film.name); frame++) advance();
    return [Game.storyPrompt(), Game.state.coins];
  });
  await page.keyboard.up('ArrowLeft');
  assert.match(arrival[0], /云顶留影馆/);
  assert.ok(arrival[1] >= 1, 'Opening coin was not collected');
  await page.keyboard.press('b');
  assert.deepEqual(await page.evaluate(() => [Game.state.spins, Game.state.coins, Game.state.phase]),
    [1, arrival[1] - 1, 'playing']);
  await page.keyboard.press('e');
  assert.equal(await page.evaluate(() => Game.state.story.area), 'film');
  await page.keyboard.press('e');
  assert.equal(await page.evaluate(() => Game.state.story.area), 'plaza');
  const { door, exit } = await page.evaluate(() => ({ door: StoryPark.venues.duck.door, exit: StoryPark.exit }));
  const types = ['conductor', 'hammer', 'bumper', 'bossSlot', 'bossTent'];
  const patrols = () => page.evaluate(types => Game.state.enemies.filter(e => e.boss && types.includes(e.type)).map(e => e.type), types);
  await page.evaluate(() => { Game.state.weapons = {}; Game.state.player.invul = 5000; });
  for (let i = 0; i < types.length; i++) {
    const at = (i + 1) * 300;
    await page.evaluate(at => { Game.state.time = at - 0.2; advance(1, 50); }, at);
    assert.deepEqual(await patrols(), types.slice(0, i), 'Early patrol before second ' + at);
    await interact(page, door, 'duck');
    await page.evaluate(() => advance(4));
    assert.deepEqual(await patrols(), [], 'Plaza patrol entered the venue');
    await interact(page, exit, 'plaza');
    assert.deepEqual(await patrols(), types.slice(0, i + 1), 'Missing or duplicated patrol at second ' + at);
  }
  await interact(page, door, 'duck');
  await page.evaluate(() => { Game.state.time = 1799.8; Game.state.coins = 5; advance(1, 50); });
  assert.equal(await page.evaluate(() => Game.state.phase), 'playing');
  await page.keyboard.press('b');
  assert.deepEqual(await page.evaluate(() => [Game.state.spins, Game.state.coins]), [2, 3]);
  await page.evaluate(() => advance(4));
  assert.deepEqual(await page.evaluate(() => [Game.state.time, Game.state.phase]), [1800, 'over']);
  await page.keyboard.press('b');
  assert.deepEqual(await page.evaluate(() => [Game.state.spins, Game.state.coins]), [2, 3], 'Result screen spent coins');
  assert.ok(await page.getByRole('button', { name: '再来一局' }).isVisible());
  await page.getByRole('button', { name: '再来一局' }).click();
  assert.deepEqual(await page.evaluate(() => {
    const s = Game.state;
    return [s.stageId, s.story.sevens, s.story.area, s.story.pursuers.length, s.time, StoryJackpot.cost(s), s.lastSpin, s.spinUntil];
  }), ['lucky7', 0, 'plaza', 0, 0, 1, null, 0]);
  await page.evaluate(() => { Game.state.coins = 1; });
  await page.keyboard.press('b');
  assert.deepEqual(await page.evaluate(() => [Game.state.spins, Game.state.coins, Game.state.lastSpin.cost]), [1, 0, 1]);
  // A contact hit must also settle a defeat well before closing time.
  await page.evaluate(() => {
    const s = Game.state, enemy = s.enemies.find(e => !e.boss);
    s.weapons = {};
    Object.assign(s.player, { hp: 1, tempHp: 0, invul: 0, x: enemy.x, y: enemy.y });
    advance(3);
  });
  assert.equal(await page.evaluate(() => Game.state.phase), 'over');
  console.log('Lucky 7: unassisted walk, pickup, spin and venue entry; five offscreen plaza patrol deadlines, exact 30-minute venue timeout, contact defeat and fresh restart.');
}

async function verifyTouch(context, url) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.stack || e.message));
  page.on('requestfailed', r => errors.push(r.url() + ' ' + r.failure()?.errorText));
  await page.addInitScript(installGameClock);
  await admit(page, url, true);
  const [door, exit] = await page.evaluate(() => [StoryPark.venues.film.door, StoryPark.exit]);
  await page.evaluate(door => {
    const s = Game.state;
    s.drops = [];
    s.weapons = {};
    s.coins = 3;
    Object.assign(s.player, door);
    advance(4);
  }, door);
  await page.locator('#touch-spin').tap();
  assert.deepEqual(await page.evaluate(() => [Game.state.spins, Game.state.coins, Game.state.phase,
    document.querySelector('dialog').open]), [1, 2, 'playing', false]);
  await page.locator('#story-action').tap();
  assert.equal(await page.evaluate(() => Game.state.story.area), 'film');
  // A gate crossed mid-spin must retain the wager and the lock.
  assert.deepEqual(await page.evaluate(() => [Game.spin(), Game.state.spins, Game.state.coins]), [null, 1, 2]);
  await page.evaluate(() => advance(16));
  await page.locator('#spin').tap();
  assert.deepEqual(await page.evaluate(() => [Game.state.spins, Game.state.coins, Game.state.lastSpin.cost]), [2, 0, 2]);
  await interact(page, exit, 'plaza', true);
  assert.deepEqual(errors, []);
}

const phone = { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } };

async function verifyOffline(browser) {
  const directory = await mkdtemp(join(tmpdir(), 'jackpot-release-'));
  const archive = fileURLToPath(new URL('../release/Jackpot-Mayhem-web.zip', import.meta.url));
  const context = await browser.newContext({ ...phone, offline: true });
  try {
    execFileSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'),
      ['-m', 'zipfile', '-e', archive, directory], { windowsHide: true });
    await verifyTouch(context, pathToFileURL(join(directory, 'index.html')).href);
    const atlas = await context.newPage();
    const atlasUrl = pathToFileURL(join(directory, 'atlas.html')).href;
    await atlas.goto(pathToFileURL(join(directory, 'bosses.html')).href);
    await atlas.waitForURL(atlasUrl + '#bosses');
    await atlas.locator('#forms').getByText('追逐形态').tap();
    await atlas.waitForURL(atlasUrl + '#bosses/chase-film');
    await atlas.getByRole('heading', { name: '追光放映车', exact: true, level: 2 }).waitFor();
    await verifyOddsEditor(atlas, atlasUrl);
    console.log('Lucky 7: extracted release ZIP, offline phone admission, machine, atlas simulation and live odds changes.');
  } finally {
    await context.close();
    await rm(directory, { recursive: true, force: true });
  }
}

export async function verifyLuckySeven(browser, port) {
  const url = 'http://127.0.0.1:' + port + '/';
  const failures = [];
  for (const verify of [verifyRoute, verifySchedule, verifyMachine, verifyTemporaryHealth, verifyOffline]) {
    let page;
    const errors = [];
    try {
      if (verify === verifyOffline) await verifyOffline(browser);
      else {
        page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
        page.on('pageerror', e => errors.push(e.stack || e.message));
        await page.addInitScript(installGameClock);
        await admit(page, verify === verifySchedule ? url : url + '?renderer=canvas');
        await verify(page);
        assert.deepEqual(errors, []);
      }
    } catch (error) {
      console.error(verify.name + ': ' + [error.message, ...errors].join('\n'));
      failures.push(error);
    } finally {
      await page?.close();
    }
  }
  const mobile = await browser.newContext(phone);
  try {
    await verifyTouch(mobile, url);
    console.log('Lucky 7: phone admission and two direct touch spins across a venue gate over HTTP.');
  } catch (error) {
    failures.push(error);
  } finally {
    await mobile.close();
  }
  if (failures.length) throw new AggregateError(failures, 'Lucky 7 acceptance failures');
}
