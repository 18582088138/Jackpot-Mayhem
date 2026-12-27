import assert from 'node:assert/strict';
import { forceRewardCategory } from './verify-spin.mjs';

export async function verifyCombat(page, browser) {
  await page.evaluate(() => Game.reset());
  await page.keyboard.press('j');
  assert.equal(await page.evaluate(() => Game.state.phase), 'ready');
  await page.evaluate(() => {
    window.tickUntil = (condition) => {
      for (let i = 0; i < 160 && !condition(); i++) advance(1, 1000 / 60);
      if (!condition()) throw Error('Combat condition timed out');
    };
  });
  for (const id of ['cards', 'crescent', 'chime', 'orbit', 'dice', 'nova']) {
    const result = await page.evaluate((id) => {
      const s = Game.reset(), p = s.player, stats = Progression.weapon(id, 1);
      const area = ['blast', 'nova'].includes(stats.style);
      s.weapons = { [id]: 1 };
      s.drops = [];
      s.spawnIn = 999;
      s.enemies = s.enemies.slice(0, area || stats.style === 'chain' ? 3 : 1);
      s.enemies.forEach((e, i) => Object.assign(e, {
        x: p.x + (id === 'orbit' ? stats.radius : 85) + i * 15,
        y: p.y + i * 11, hp: 500, maxHp: 500, speed: 0,
      }));
      const e = s.enemies[0], startX = p.x, startY = p.y;
      Game.begin();
      tickUntil(() => e.hp < 500);
      const mark = s.fx.find(f => f.kind === 'contact' && f.style === stats.style);
      const frames = s.stopFrames, time = s.time;
      const hits = s.enemies.filter(e => e.hp < 500).length;
      advance(frames, 1000 / 60);
      const frozen = s.time === time;
      let returnHit = false;
      if (stats.style === 'return') {
        tickUntil(() => s.fx.some(f => f.kind === 'contact' && f.style === 'recall'));
        returnHit = e.hp === 500 - 2 * stats.damage && e.hitX < 0;
      }
      return { style: mark?.style, expected: stats.style, frames, frozen, hits, returnHit,
        stationary: p.x === startX && p.y === startY };
    }, id);
    assert.equal(result.style, result.expected, id);
    assert.ok(result.stationary, id);
    if (['dice', 'nova'].includes(id)) {
      assert.equal(result.hits, 3);
      assert.ok(result.frames === 3 && result.frozen);
    } else assert.equal(result.frames, 0);
    if (id === 'crescent') assert.ok(result.returnHit);
    if (id === 'chime') assert.equal(result.hits, 3);
  }

  const loot = await page.evaluate(() => {
    const s = Game.reset(), p = s.player;
    s.weapons = {};
    s.enemies = [];
    s.drops = s.drops.slice(0, 3);
    for (const d of s.drops) Object.assign(d, { x: p.x + 52, y: p.y });
    Game.begin();
    advance(3, 1000 / 60);
    if (!s.drops.every((d) => d.pull > 0)) throw Error('Coins did not start flying');
    tickUntil(() => !s.drops.length);
    advance(10, 1000 / 60);
    return [s.coins, s.totalCoins, s.xp, s.coinRun, s.floaters.filter((f) => f.coin).length];
  });
  assert.deepEqual(loot, [3, 3, 3, 3, 1]);

  const mobile = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  try {
    await mobile.goto(new URL('../index.html?renderer=canvas', import.meta.url).href);
    await mobile.locator('#choose-stage').tap();
    await mobile.locator('.stage-ticket').filter({ hasText: '星灯轮盘场' }).tap();
    await mobile.getByText('高压', { exact: true }).tap();
    await mobile.locator('#enter-stage').tap();
    assert.deepEqual(await mobile.evaluate(() => [Game.state.stageId, Game.state.difficultyId,
      Game.state.encounters.map(e => e.type)]), ['roulette', 'expert', ['roulette', 'bossSlot', 'tarot']]);
    assert.ok(await mobile.getByRole('heading', { name: '星灯轮盘场' }).isVisible());
    await mobile.evaluate(() => {
      Object.assign(Game.state, { enemies: [], drops: [], coins: 10, spawnIn: 999 });
    });
    await forceRewardCategory(mobile, 'heal');
    await mobile.keyboard.press('b');
    assert.deepEqual(await mobile.evaluate(() => [Game.state.spins, Game.state.coins, Game.state.phase,
      document.querySelector('dialog').open]), [1, 9, 'playing', false]);
    await mobile.waitForFunction(() => Game.state.time > Game.state.spinUntil + 0.2);
    await mobile.locator('#touch-spin').tap();
    assert.deepEqual(await mobile.evaluate(() => [Game.state.spins, Game.state.coins, Game.state.phase,
      document.querySelector('dialog').open]), [2, 8, 'playing', false]);
    const field = mobile.locator('#viewport');
    assert.ok(await mobile.locator('#story-action').isHidden());
    const dash = mobile.getByRole('button', { name: '冲刺', exact: true });
    await field.scrollIntoViewIfNeeded();
    const area = await field.boundingBox(), button = await dash.boundingBox();
    assert.ok(button && await dash.isVisible());
    await mobile.evaluate(() => { Game.state.enemies = []; Game.state.drops = []; });
    const touch = await mobile.context().newCDPSession(mobile);
    const move = { x: area.x + 40, y: area.y + 70, id: 1 };
    const dashTouch = { x: button.x + button.width / 2, y: button.y + button.height / 2, id: 2 };
    const send = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });
    await send('touchStart', [move]);
    move.x += 34;
    await send('touchMove', [move]);
    await send('touchStart', [move, dashTouch]);
    await mobile.waitForFunction(() => Game.held.x > 0.8 && Game.state.player.dashCd > 0);
    await send('touchEnd', []);
    await mobile.locator('#pause').tap();
    await mobile.getByRole('button', { name: '重新选关' }).tap();
    await mobile.locator('#booking-back').tap();
    assert.ok(await mobile.getByRole('button', { name: '继续游园' }).isVisible());
    await mobile.getByRole('button', { name: '返回主菜单' }).tap();
    await mobile.getByRole('button', { name: '结束本局并返回主菜单' }).tap();
    assert.ok(await mobile.locator('#title-screen').isVisible());
  } finally {
    await mobile.close();
  }
  console.log('Passed six automatic weapon impacts, return pass, shared hit-stop, coin collection and touch movement with dash.');
}
