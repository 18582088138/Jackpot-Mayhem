import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export async function verifyBosses(page) {
  const source = JSON.parse(await readFile(new URL('../godot/catalog.json', import.meta.url), 'utf8'));
  const pools = source.modes.survival.bosses.map((slot) => slot.pool);
  const ids = pools.flat();
  assert.equal(new Set(ids).size, 23);
  assert.equal(new Set(ids.map((id) => source.enemies[id].relic)).size, ids.length);
  assert.deepEqual(await page.evaluate(() => Game.mode.bosses.map((b) => b.pool)), pools);
  for (const id of ids) {
    const result = await page.evaluate((id) => {
      const s = Game.reset(), p = s.player;
      const dummy = s.enemies[0];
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
      const warned = s.hazards.some((h) => h.age < 0) || e.wind > 0;
      const safeDuringWarning = p.hp === originalHp;
      let active = false, summoned = 0, charges = 0, charging = false, slowed = false, opening = false;
      for (let frame = 0; frame < 42; frame++) {
        advance();
        if (e.charge > 0 && !charging) charges++;
        charging = e.charge > 0;
        active ||= s.hazards.some((h) => h.age >= 0);
        slowed ||= p.slow;
        opening ||= BossAttacks.exposed(e);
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
      const reward = Catalog.enemies[id].reward || {
        roulette: { power: .30 }, bossSlot: { haste: .22 }, bossTent: { health: 35, heal: 60 },
      }[id];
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
      // Exercise the collected pin through normal combat, coins, dashing and contact damage.
      // Durable targets around the trigger point let moving and delayed effects land.
      s.weapons = {};
      s.shots = []; s.hazards = []; s.fx = []; s.drops = [];
      p.bonus.orbit = 0;
      s.bossIndex = s.encounters.length; s.spawnIn = 999;
      s.enemies = [[82,0],[104,-25],[104,25],[131,0],[78,-44],[78,44]].map(([x,y],i) =>
        ({ ...dummy, id: -i-1, hp: 9000, maxHp: 9000, speed: 0, x: p.x+x, y: p.y+y }));
      const durable = s.enemies.slice();
      const triggers = {
        hit: ['roulette','hammer','bossSlot','organ','tarot'], kill: ['popcorn','balloon','bossTent','puppet'],
        coin: ['claw','conductor','train'], dash: ['duck','kite','film'], hurt: ['floss','bumper'],
      };
      if (triggers.hit.includes(id) || triggers.kill.includes(id)) {
        s.weapons = { cards: 1 }; p.haste = 8;
        if (triggers.kill.includes(id)) for (let i = 0; i < 6; i++)
          s.enemies.push({ ...dummy, id: -20-i, x: p.x+55, y:p.y+i*2-5, hp: 1, speed: 0 });
      } else if (triggers.coin.includes(id)) {
        for (let i = 0; i < 5; i++) s.drops.push({ type:'coin', x:p.x, y:p.y, age:0, phase:0, pull:0 });
      } else if (triggers.dash.includes(id)) {
        Game.held.y = -1; Game.dash(); Game.held.y = 0;
      } else if (triggers.hurt.includes(id)) {
        p.invul = 0;
        s.enemies.push({ ...dummy, x:p.x, y:p.y, hp:9000, id:-31, speed:0 });
      }
      let alliedOwner;
      for (let i = 0; i < 110 && !alliedOwner; i++) {
        advance();
        alliedOwner = s.hazards.find(h => h.owner.friendly)?.owner;
      }
      if (!alliedOwner || alliedOwner.type !== id) throw Error('Relic trigger: ' + id);
      s.weapons = {}; s.shots = []; s.enemies = durable; p.dash = 0;
      const priorHp = p.hp;
      // Separate the hero from existing contact damage; let the pin finish its own cast.
      p.x -= 185;
      const health = durable.map(m => m.hp);
      let pinContact = false;
      for (let i = 0; i < 42; i++) {
        advance();
        pinContact ||= s.fx.some(f => f.kind === 'contact' && f.style === 'relic');
      }
      const echoHit = durable.some((m,i) => m.hp < health[i]);
      if (!echoHit || !pinContact || p.hp !== priorHp) throw Error('Friendly strike or ownership: ' + id);
      return { warned, safeDuringWarning, opening, active, charges, summoned, slowed, coins,
        kills: s.bossCount, relics: s.relics, effectApplied, desc: BossLoot.describe(Catalog.enemies[id]) };
    }, id);
    const expected = source.enemies[id];
    assert.ok(result.warned && result.safeDuringWarning, 'Warning timing: ' + id);
    assert.ok(result.opening, 'Recovery window: ' + id);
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
  console.log('Passed all 23 encounters, recovery windows, unique player relic attacks and the field guide.');
}
