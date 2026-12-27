import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import { verifyBosses } from './verify-bosses.mjs';
import { verifyWeapons, verifyAtlas, verifyProgression } from './verify-atlas.mjs';
import { verifyAudio } from './verify-audio.mjs';
import { verifyCombat } from './verify-combat.mjs';
import { verifyLuckySeven } from './verify-lucky-seven.mjs';
import { installGameClock } from './verify-clock.mjs';
import { verifyDirectSpin } from './verify-spin.mjs';
import { verifySlotLab } from './verify-slot-lab.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const port = Number(process.env.TEST_PORT || 5187);
const server = spawn(process.execPath, ['tools/serve.mjs'], {
  cwd: root,
  env: { ...process.env, PORT: String(port) },
  windowsHide: true,
  stdio: ['ignore', 'pipe', 'pipe'],
});
const ready = Promise.race([
  once(server.stdout, 'data'),
  once(server, 'exit').then(() => {
    throw Error('Test server exited before listening');
  }),
]);
let browser;
try {
  await ready;
  const executablePath =
    process.env.CHROME_PATH ||
    (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
  browser = await chromium.launch({ headless: true, executablePath });
  if (!process.argv.includes('--story')) {
    await verifySlotLab(browser, 'http://127.0.0.1:' + port + '/slot-lab.html');
    await verifySlotLab(browser, new URL('../slot-lab.html', import.meta.url).href, true);
  }
  if (!process.argv.includes('--slot-lab')) {
    if (!process.argv.includes('--story')) await verifyTestCourses(browser);
    await verifyLuckySeven(browser, port);
  }
} finally {
  await browser?.close();
  server.kill();
}

async function verifyTestCourses(browser) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(installGameClock);
  await page.goto('http://127.0.0.1:' + port + '/?renderer=canvas');
  assert.ok(await page.getByRole('heading', { name: '头奖狂潮' }).isVisible());
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('b');
  assert.equal(await page.evaluate(() => Game.state), undefined);
  await page.getByRole('button', { name: '玩法指南' }).click();
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#title-screen').isVisible());
  await page.locator('#choose-stage').click();
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#title-screen').isVisible());
  await page.locator('#choose-stage').click();
  await page.locator('.stage-ticket').filter({ has: page.locator('[value="midway"]') }).click();
  await page.locator('#enter-stage').click();
  assert.equal(await page.evaluate(() => Game.state.stageId), 'midway');
  await page.keyboard.press('ArrowRight');
  await page.evaluate(() => advance(5));
  await page.keyboard.press('p');
  const pausedAt = await page.evaluate(() => Game.state.time);
  await page.evaluate(() => advance(20));
  assert.equal(await page.evaluate(() => Game.state.time), pausedAt);
  await page.keyboard.press('Escape');
  await verifyDirectSpin(page, 1);
  // A seeded player uses ordinary movement, dash and earned coins throughout the run.
  const outcome = await page.evaluate(() => {
    Game.reset();
    Game.begin();
    for (let tick = 0; tick < 2700 && !['over', 'won'].includes(Game.state.phase); tick++) {
      const s = Game.state,
        p = s.player;
      const offer = RewardStrategy.offer(s);
      if (offer && s.time >= s.spinUntil) {
        if (s.phase === 'playing') Game.openRewardChest();
        const id = offer.choices.find(id => s.weapons[id]) ?? offer.choices[0];
        const replace = Object.keys(s.weapons).find(held => held !== s.rewardStrategy.primary);
        if (!Game.chooseReward(id, replace)) throw Error('Could not claim the weapon chest');
      }
      const nearby = s.enemies
        .filter((e) => !e.dead)
        .map((e) => ({ e, d: Math.hypot(e.x - p.x, e.y - p.y) }))
        .sort((a, b) => a.d - b.d);
      const loot = s.drops
        .map((o) => ({ o, d: Math.hypot(o.x - p.x, o.y - p.y) }))
        .sort((a, b) => a.d - b.d + (a.o.type === 'relic' ? -140 : 0) - (b.o.type === 'relic' ? -140 : 0));
      let goal = loot[0]?.d < 315 ? loot[0].o : null;
      if (!goal) {
        const boss = nearby.find((v) => v.e.boss);
        if (boss && boss.d > 190) goal = boss.e;
        else if (nearby[0]?.d > 245) goal = nearby[0].e;
        else
          goal = { x: World.ox + Math.cos(s.time * 0.15) * 260, y: World.oy + Math.sin(s.time * 0.15) * 200 };
      }
      let best = -Infinity,
        dx = 0,
        dy = 0;
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12,
          x = p.x + Math.cos(a) * 60,
          y = p.y + Math.sin(a) * 60,
          probe = { x, y };
        World.confine(probe, 9);
        let score = -Math.hypot(goal.x - x, goal.y - y) * 0.74 - Math.hypot(probe.x - x, probe.y - y) * 14;
        for (const { e } of nearby.slice(0, 16)) {
          const gap = Math.hypot(e.x - x, e.y - y);
          if (gap < 76) score -= (76 - gap) * 2.2;
          if (gap < 34) score -= 180;
        }
        if (x < 90 || y < 90 || x > World.W - 90 || y > World.H - 90) score -= 100;
        if (score > best) {
          best = score;
          dx = Math.cos(a);
          dy = Math.sin(a);
        }
      }
      if (p.dashCd <= 0 && nearby[0]?.d < 74) {
        const { e, d } = nearby[0];
        Game.held.x = (e.x - p.x) / (d || 1);
        Game.held.y = (e.y - p.y) / (d || 1);
        Game.dash();
      }
      Game.held.x = dx;
      Game.held.y = dy;
      if (s.coins >= RewardStrategy.cost(s)) Game.spin();
      advance();
    }
    const s = Game.state;
    return {
      phase: s.phase,
      time: s.time,
      bosses: s.bossCount,
      relics: s.relics.length,
      spins: s.spins,
      level: s.level,
      kills: s.kills,
      coins: s.totalCoins,
    };
  });
  assert.equal(outcome.phase, 'won');
  assert.equal(outcome.bosses, 3);
  assert.equal(outcome.relics, 3);
  assert.ok(outcome.spins > 0 && outcome.level > 1);
  await page.getByRole('button', { name: '再来一局' }).click();
  assert.equal(await page.evaluate(() => Game.state.phase), 'playing');
  await page.evaluate(() => {
    Game.begin();
    for (let i = 0; i < 1600 && Game.state.phase === 'playing'; i++) advance();
  });
  assert.equal(await page.evaluate(() => Game.state.phase), 'over');
  assert.ok(await page.locator('dialog').isVisible());
  await page.keyboard.press('r');
  await verifyBosses(page);
  await verifyWeapons(page);
  await verifyProgression(page);
  await verifyCombat(page, browser);
  await page.evaluate(() => { Game.reset(); Game.begin(); Game.state.coins = 10; });
  await page.keyboard.press('v');
  await page.keyboard.press('t');
  assert.ok(await page.locator('.prize-pool').evaluate(el => el.open));
  await page.keyboard.press('b');
  assert.deepEqual(await page.evaluate(() => [Game.state.phase, Game.state.spins, Game.state.coins]), ['paused', 0, 10]);
  await page.keyboard.press('v');
  await page.keyboard.press('p');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  assert.ok(await page.getByRole('heading', { name: '游园手册' }).isVisible());
  await page.keyboard.press('Escape');
  await page.keyboard.press('l');
  assert.ok(await page.locator('#stage-screen').isVisible());
  await page.keyboard.press('Escape');
  await page.keyboard.press('p');
  assert.equal(await page.evaluate(() => Game.state.phase), 'playing');
  await verifyAtlas(browser, port);
  await verifyAudio(browser);
  assert.deepEqual(errors, []);
  console.log('Passed pause, coin balance, seeded victory, boss relics, restart and defeat.', outcome);
  await page.close();
}
