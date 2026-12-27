import assert from 'node:assert/strict';
import { forceRewardCategory, verifyDirectSpin } from './verify-spin.mjs';

export async function verifyMachine(page) {
  await page.evaluate(() => {
    const s = Game.state;
    Object.assign(s, { enemies: [], drops: [], spawnIn: 999, coins: 40 });
    s.player.hp = 1;
  });
  // Drive every category from B; the price follows sevens rather than the draw counter.
  for (const [sevens, kind] of [[0,'heal'], [0,'xp'], [1,'heal'], [2,'buff'], [3,'heal'], [3,'xp'], [3,'weapon']]) {
    await page.evaluate(n => { Game.state.story.sevens = n; }, sevens);
    await forceRewardCategory(page, kind);
    const before = await page.evaluate(() => {
      const s = Game.state;
      return { coins: s.coins, spins: s.spins, level: s.level, xp: s.xp, need: s.need,
        health: s.player.hp + s.player.tempHp, power: s.player.power };
    });
    await page.keyboard.press('b');
    const after = await page.evaluate(() => {
      const s = Game.state;
      return { result: s.lastSpin, phase: s.phase, coins: s.coins, spins: s.spins, level: s.level, xp: s.xp,
        health: s.player.hp + s.player.tempHp, power: s.player.power, buff: RewardStrategy.bonus(s, 'power') };
    });
    const lines = [[0], [0,2], [0,2,1], [0,2,1]][sevens], price = 1 + sevens;
    assert.deepEqual([after.phase, after.coins, after.spins, after.result.cost], ['playing', before.coins - price, before.spins + 1, price]);
    assert.deepEqual(after.result.activeLines, lines);
    assert.deepEqual(after.result.rewards.map(r => r.kind), lines.map(() => kind));
    const icon = { heal: 'heart', xp: 'xpTicket', weapon: 'chest', buff: 'buff:power' }[kind];
    for (const line of lines) assert.deepEqual(after.result.board.slice(line * 3, line * 3 + 3), [icon, icon, icon]);
    if (kind === 'xp') {
      const amount = lines.length * (sevens === 3 ? 3 : 2);
      let xp = before.xp + amount, level = before.level, need = before.need;
      while (xp >= need) { xp -= need; level++; need = 4 + level * 2; }
      assert.deepEqual([after.result.xp, after.xp, after.level], [amount, xp, level]);
    } else if (kind === 'heal') {
      assert.equal(after.health - before.health, lines.length * (sevens === 3 ? 45 : 30));
    } else if (kind === 'buff') {
      assert.equal(after.power, before.power);
      assert.ok(Math.abs(after.buff - .3) < 1e-8);
    }
    const motion = await page.evaluate(() => {
      const canvas = document.querySelector('#story-board'), stops = new Set(), lit = new Set();
      for (let frame = 0; frame < 130; frame++) {
        advance(1, 20);
        stops.add(Number(canvas.dataset.stopped));
        lit.add(Number(canvas.dataset.litLines));
      }
      return { stops: [...stops], lit: [...lit] };
    });
    assert.deepEqual(motion.stops, [0, 1, 2, 3]);
    assert.deepEqual(motion.lit, Array.from({ length: lines.length + 1 }, (_, i) => i));
    if (kind === 'weapon') {
      await page.keyboard.press('b');
      const paused = await page.evaluate(() => {
        const s = Game.state, at = s.time;
        advance(12);
        return [s.pauseKind, s.time === at, s.coins];
      });
      assert.deepEqual(paused, ['reward-choice', true, after.coins]);
      for (const expected of [2,3,4]) {
        const card = page.locator('#reward-choice [data-choice="cards"]');
        assert.equal(await card.count(), 1);
        await card.click();
        assert.equal(await page.evaluate(() => Game.state.weapons.cards), expected);
      }
      assert.deepEqual(await page.evaluate(() => {
        const s = Game.state;
        return [s.rewardStrategy.primary, s.rewardStrategy.weaponMultipliers.cards, s.rewardStrategy.weaponTimers.cards ?? null, s.phase];
      }), ['cards', 1.5, null, 'playing']);
    }
  }
  await verifyDirectSpin(page, 4);
  await page.evaluate(() => RewardOdds.save('story', RewardOdds.defaults()));
  console.log('Live machine: tier prices, horizontal line payouts, timed buffs and sequential weapon chests.');
}

export async function verifyTemporaryHealth(page) {
  await page.evaluate(() => {
    const s = Game.state;
    window.contactEnemy = s.enemies.find(e => !e.boss);
    Object.assign(s, { coins: 21, enemies: [], drops: [], weapons: {}, spawnIn: 999 });
  });
  const health = () => page.evaluate(() => {
    const p = Game.state.player;
    return [p.hp, p.maxHp, p.tempHp];
  });
  const heart = async () => {
    await forceRewardCategory(page, 'heal');
    await page.keyboard.press('b');
    await page.evaluate(() => advance(32));
  };
  assert.deepEqual(await health(), [100,100,0]);
  for (let n = 1; n <= 4; n++) {
    await heart();
    const temporary = n * 30, layer = Math.ceil(temporary / 100);
    assert.deepEqual(await health(), [100,100,temporary]);
    assert.ok(await page.locator('#temp-hp-track').isVisible());
    const label = await page.locator('#temp-hp-label').innerText();
    assert.match(label, new RegExp('临时.*' + temporary + '.*' + layer + '\\s*层'));
    assert.equal(await page.locator('#temp-hp-fill').evaluate(el => parseFloat(el.style.width)),
      temporary - (layer - 1) * 100);
  }
  const contact = damage => page.evaluate(damage => {
    const s = Game.state, p = s.player, e = window.contactEnemy;
    Object.assign(e, { x: p.x, y: p.y, damage, speed: 0, stun: 0, atk: 0 });
    s.enemies = [e];
    advance(2);
    s.enemies = [];
  }, damage);
  await contact(45);
  assert.deepEqual(await health(), [100,100,75], 'Hit through the second temporary layer');
  await contact(90);
  assert.deepEqual(await health(), [100,100,75], 'Invulnerability protected both bars');
  await page.evaluate(() => advance(15));
  await contact(90);
  assert.deepEqual(await health(), [85,100,0], 'Hit overflow into base HP');
  await page.evaluate(() => advance(15));
  await heart();
  assert.deepEqual(await health(), [100,100,15], 'Heal base HP before applying overflow');
  await page.evaluate(() => { Game.state.time = 1799.9; advance(4); });
  await page.getByRole('button', { name: '再来一局' }).click();
  assert.deepEqual(await health(), [100,100,0]);
  assert.ok(await page.locator('#temp-hp-track').isHidden());
  console.log('Lucky 7: full-health hearts, 120 temporary HP on 100 base HP, layered HUD, shield-first damage, immunity, overflow healing and restart.');
}
