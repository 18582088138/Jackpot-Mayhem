import assert from 'node:assert/strict';
import { verifyDirectSpin } from './verify-spin.mjs';

async function forceCategory(page, kind) {
  await page.evaluate(kind => {
    const config = SlotOdds.defaults();
    for (const key of Object.keys(config.rates)) config.rates[key] = key === kind ? 100 : 0;
    for (const key of Object.keys(config.weapons)) config.weapons[key] = Number(key === 'cards');
    for (const key of Object.keys(config.buffs)) config.buffs[key] = Number(key === 'power');
    SlotOdds.save('story', config);
  }, kind);
}

async function verifyStacking(page) {
  const checked = await page.evaluate(() => {
    const source = Game.state;
    const fresh = () => ({
      ...source, story: { ...source.story, sevens: 3 }, weapons: { cards: 4 }, cooldowns: {},
      player: { ...source.player, bonus: { ...source.player.bonus } }, coins: 1, spins: 0,
    });
    const config = SlotOdds.defaults();
    config.rates = { weapon: 0, buff: 100, heal: 0, miss: 0 };
    const stat = (player, id) => ({
      power: player.power, haste: player.haste, range: player.attackRange, speed: player.speed, armor: player.bonus.armor,
    })[id];
    const increases = {};
    for (const id of Object.keys(config.buffs)) {
      for (const key of Object.keys(config.buffs)) config.buffs[key] = Number(key === id);
      SlotOdds.save('story', config);
      const state = fresh(), before = stat(state.player, id);
      const spin = StoryJackpot.draw(state);
      if (spin.rewards.some(r => r.icon !== 'buff:' + id)) throw Error('Wrong buff icon for ' + id);
      increases[id] = Number((stat(state.player, id) - before).toFixed(2));
    }
    config.rates = { weapon: 100, buff: 0, heal: 0, miss: 0 };
    for (const key of Object.keys(config.weapons)) config.weapons[key] = Number(key === 'cards');
    SlotOdds.save('story', config);
    const state = fresh();
    const spin = StoryJackpot.draw(state);
    return { increases, level: state.weapons.cards, overflowing: spin.rewards.filter(r => r.convertedFrom === 'cards').length };
  });
  assert.deepEqual(checked, { increases: { haste: .5, range: 60, speed: 60, power: 1, armor: 5 }, level: 6, overflowing: 3 });
}

export async function verifyMachine(page) {
  await page.evaluate(() => {
    const s = Game.state;
    Object.assign(s, { enemies: [], drops: [], spawnIn: 999, coins: 21 });
    s.player.hp = 1;
  });
  const snapshot = () => page.evaluate(() => {
    const s = Game.state;
    return { phase: s.phase, modal: document.querySelector('dialog').open, result: s.lastSpin,
      spins: s.spins, coins: s.coins, hp: s.player.hp, tempHp: s.player.tempHp, level: s.level,
      xp: s.xp, need: s.need, totalCoins: s.totalCoins, cards: s.weapons.cards, power: s.player.power };
  });
  // All four categories at the opening, followed by two extreme five-line boards.
  const categories = ['heal', 'weapon', 'buff', 'miss', 'heal', 'miss'];
  for (const [i, category] of categories.entries()) {
    const price = i + 1, sevens = i >= 4 ? 3 : 0, count = sevens ? 5 : 1;
    await page.evaluate(n => { Game.state.story.sevens = n; }, sevens);
    await forceCategory(page, category);
    const before = await snapshot();
    await page.keyboard.press('b');
    const after = await snapshot();
    assert.deepEqual([after.phase, after.modal, after.spins, after.coins, after.result.cost],
      ['playing', false, price, before.coins - price, price]);
    assert.equal(after.result.winningLines.length, category === 'miss' ? 0 : count);
    assert.equal(after.totalCoins, before.totalCoins);
    if (category === 'miss') {
      assert.equal(after.result.xp, price * count);
      let xp = before.xp + price * count, need = before.need, level = before.level;
      while (xp >= need) { xp -= need; level++; need = 4 + level * 2; }
      assert.deepEqual([after.level, after.xp], [level, xp]);
    } else {
      assert.equal(after.result.rewards.length, count);
      assert.equal(after.xp, before.xp);
      assert.equal(after.level, before.level);
      assert.equal(after.cards - before.cards, category === 'weapon' ? count : 0);
      assert.equal(after.hp + after.tempHp - before.hp - before.tempHp, category === 'heal' ? 30 * count : 0);
      assert.equal(after.power, before.power + (category === 'buff' ? .2 : 0));
    }
    const motion = await page.evaluate(() => {
      const canvas = document.querySelector('#story-board'), stops = new Set(), lit = new Set();
      for (let frame = 0; frame < 130; frame++) {
        advance(1, 20);
        stops.add(Number(canvas.dataset.stopped));
        lit.add(Number(canvas.dataset.litLines));
      }
      return { stops: [...stops], lit: [...lit], label: canvas.getAttribute('aria-label') };
    });
    assert.deepEqual(motion.stops, [0, 1, 2, 3], 'Live reels stop one at a time');
    assert.deepEqual(motion.lit, Array.from({ length: after.result.winningLines.length + 1 }, (_, n) => n));
    if (category === 'miss') assert.match(motion.label, new RegExp('经验 \\+' + price * count));
    if (category === 'heal') assert.match(motion.label, /红心、红心、红心/);
  }
  // Multi-line wins for the same weapon must advance one level for each match.
  await forceCategory(page, 'weapon');
  const levels = await page.evaluate(() => {
    const s = Game.state;
    s.weapons = { cards: 1 };
    s.coins = 7;
    const result = Game.spin();
    advance(40);
    return [s.weapons.cards, result.winningLines.length, s.coins];
  });
  assert.deepEqual(levels, [6, 5, 0]);
  await verifyStacking(page);
  await page.evaluate(() => { SlotOdds.save('story', SlotOdds.defaults()); });
  await verifyDirectSpin(page, 8, 9);
  console.log('Live machine: opening rewards, 5-line payout and XP, ordered reel stops and payline reveals.');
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
    await forceCategory(page, 'heal');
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
