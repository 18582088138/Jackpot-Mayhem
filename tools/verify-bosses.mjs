import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export async function verifyBosses(page) {
  const source = JSON.parse(await readFile(new URL('../godot/catalog.json', import.meta.url), 'utf8'));
  const pools = source.modes.survival.bosses.map((slot) => slot.pool);
  const ids = pools.flat();
  assert.equal(new Set(ids).size, 23);
  assert.equal(new Set(ids.map((id) => source.enemies[id].relic)).size, ids.length);
  assert.deepEqual(await page.evaluate(() => Game.mode.bosses.map((b) => b.pool)), pools);
  const latest = ids.filter((id) => source.enemies[id].reward);
  assert.equal(latest.length, 20);
  for (const id of latest) {
    const result = await page.evaluate((id) => {
      const s = Game.reset(), p = s.player;
      const tier = Game.mode.bosses.findIndex((slot) => slot.pool.includes(id));
      s.encounters[tier].type = id;
      s.bossIndex = tier;
      s.time = s.encounters[tier].at - 0.01;
      s.spawnIn = 99;
      s.enemies = [];
      s.weapons = {};
      s.drops = [];
      Game.begin();
      const portrait = document.getElementById('ride-portrait');
      if (portrait.hidden || portrait.dataset.boss !== id ||
          !document.getElementById('ride-loot').textContent.includes(Catalog.enemies[id].relic))
        throw Error('Encounter forecast failed: ' + id);
      advance(2);
      const e = s.enemies.find((enemy) => enemy.boss);
      if (e?.type !== id) throw Error('Encounter failed: ' + id);
      e.x = p.x - 120;
      e.y = p.y;
      e.speed = 0;
      e.special = 0;
      const originalHp = p.hp;
      advance(2);
      if (document.getElementById('ride-status').textContent !== '正在迎战' || portrait.dataset.boss !== id)
        throw Error('Active encounter portrait failed: ' + id);
      const warned = s.hazards.some((h) => h.age < 0) || (id === 'bumper' && e.wind > 0);
      const safeDuringWarning = p.hp === originalHp;
      let active = false, summoned = 0, charges = 0, charging = false, slowed = false;
      for (let frame = 0; frame < 42; frame++) {
        advance();
        if (e.charge > 0 && !charging) charges++;
        charging = e.charge > 0;
        active ||= s.hazards.some((h) => h.age >= 0);
        slowed ||= p.slow;
        summoned = Math.max(summoned, s.enemies.filter((n) => n.type === 'domino' && !n.boss).length);
      }
      // Finish the encounter with the normal projectile hit, then walk onto the pin.
      e.x = p.x + 90;
      e.y = p.y;
      e.hp = 1;
      e.special = 99;
      s.enemies = [e];
      s.weapons = { cards: 1 };
      for (let i = 0; i < 30 && !e.dead; i++) advance();
      const relic = s.drops.find((d) => d.type === 'relic');
      if (!relic) throw Error('Missing relic: ' + id);
      const coins = s.drops.filter((d) => d.type === 'coin').length;
      // Isolate the relic from the surrounding coin/level-up rewards.
      s.drops = [relic];
      p.x = relic.x;
      p.y = relic.y;
      p.hp = 10;
      const before = { ...p, bonus: { ...p.bonus }, wallet: s.coins };
      advance(2);
      const reward = Catalog.enemies[id].reward;
      if (!document.querySelector('#weapons .relic-pin canvas[data-relic="' + id + '"]'))
        throw Error('Missing collected pin: ' + id);
      const effectApplied = Object.entries(reward).every(([key, value]) => {
        if (key === 'heal') return p.hp === Math.min(p.maxHp, before.hp + 20 + value);
        if (key === 'health') return p.maxHp === before.maxHp + value;
        if (key === 'wallet') return s.coins === before.wallet + value;
        if (key === 'haste') return p.haste === before.haste * (1 + value);
        if (key in p.bonus) return p.bonus[key] === before.bonus[key] + value;
        return p[key] === before[key] + value;
      });
      return { warned, safeDuringWarning, active, charges, summoned, slowed, coins,
        kills: s.bossCount, relics: s.relics, effectApplied, desc: BossLoot.describe(Catalog.enemies[id]) };
    }, id);
    const expected = source.enemies[id];
    assert.ok(result.warned && result.safeDuringWarning, 'Warning timing: ' + id);
    if (id === 'bumper') assert.equal(result.charges, 2, id);
    else if (id === 'puppet') assert.equal(result.summoned, 3, id);
    else assert.ok(result.active, 'Active attack: ' + id);
    if (id === 'floss') assert.ok(result.slowed, id);
    assert.equal(result.kills, 1, id);
    assert.equal(result.coins, 5, id);
    assert.deepEqual(result.relics, [expected.relic], id);
    assert.ok(result.effectApplied && result.desc.length > 0, 'Relic effect: ' + id);
  }
  await page.evaluate(() => Game.reset());
  await page.getByRole('button', { name: '玩法指南' }).click();
  await page.getByRole('button', { name: '查看设施图鉴' }).click();
  for (let tier = 0; tier < pools.length; tier++) {
    await page.locator('.roster-tabs button').nth(tier).click();
    assert.deepEqual(await page.locator('.boss-roster h3').allTextContents(),
      pools[tier].map((id) => source.enemies[id].name));
  }
  await page.getByRole('button', { name: '返回游园手册' }).click();
  await page.getByRole('button', { name: '返回广场' }).click();
  console.log('Passed all 20 new encounters, relic effects and the 23-entry field guide.');
}
