import assert from 'node:assert/strict';
import { installGameClock } from './verify-clock.mjs';

async function verifyFullPoolLab(page) {
  const lab = id => page.locator('#lab-' + id);
  const branch = name => lab('branches').locator('[data-branch="' + name + '"]');
  const keys = ['natural', 'buff', 'heal', 'weapon'];
  const values = () => Promise.all(keys.map(key => branch(key).inputValue()));
  assert.equal(await lab('model').inputValue(), 'full');
  assert.equal(await lab('sevens').inputValue(), '3');
  assert.deepEqual(await values(), ['70', '10', '10', '10']);
  assert.ok(await lab('apply').isHidden());
  const savedBefore = await page.evaluate(() => JSON.stringify(SlotOdds.load('story')));
  await branch('natural').fill('65');
  assert.ok(await lab('spin').isDisabled());
  await lab('natural-only').click();
  assert.deepEqual(await values(), ['100', '0', '0', '0']);
  const walletBeforeSample = await lab('wallet').inputValue();
  await lab('full-simulate').click();
  await page.waitForFunction(() => Number(document.querySelector('#lab-full-sim-result').dataset.total) === 10000);
  const tally = await lab('full-sim-result').evaluate(el => ({ ...el.dataset }));
  assert.equal(Number(tally.natural), 10000);
  assert.equal(Number(tally.targeted), 0);
  assert.equal(Number(tally.naturalWins), Number(tally.winningSpins));
  assert.equal(Number(tally.naturalCheckedLines), 50000);
  assert.ok(Number(tally.naturalWinningLines) >= Number(tally.naturalWins));
  assert.match(await lab('full-sim-result').innerText(), /自然单线命中/);
  assert.ok(Number(tally.naturalWins) < 120);
  assert.equal(await lab('wallet').inputValue(), walletBeforeSample);
  await lab('wallet').fill('100');
  await lab('cost').fill('6');
  await page.keyboard.press('b');
  await page.keyboard.press('b');
  assert.equal(await lab('wallet').inputValue(), '94');
  const stops = await page.evaluate(() => {
    const seen = new Set();
    for (let i = 0; i < 120; i++) {
      advance(1, 20);
      seen.add(Number(document.querySelector('#lab-board').dataset.stopped));
    }
    return [...seen];
  });
  assert.deepEqual(stops, [0, 1, 2, 3]);
  assert.match(await lab('summary').innerText(), /自然/);

  // A guarantee in the one-line layout must produce an actual matching triple on the visible row.
  await lab('sevens').selectOption('0');
  for (const [key, category] of [['buff', /增益|加成|Buff/i], ['heal', /红心|治疗|回血/], ['weapon', /武器/]]) {
    for (const name of keys) await branch(name).fill(name === key ? '100' : '0');
    await lab('spin').click();
    await page.evaluate(() => advance(120, 20));
    assert.match(await lab('summary').innerText(), category);
    assert.equal(await lab('board').getAttribute('data-lit-lines'), '1');
    const label = await lab('board').getAttribute('aria-label');
    const top = label.match(/上横线：([^。]+)/)[1].split('、');
    assert.ok(top.length === 3 && top.every(id => id === top[0]));
    if (key === 'heal') assert.equal(top[0], '红心');
    if (key === 'weapon') {
      const weaponNames = await page.evaluate(() => Object.values(Catalog.weapons).map(w => w.name));
      assert.ok(weaponNames.includes(top[0]));
    }
    assert.equal(await lab('results').locator('li').count(), 1);
  }
  await lab('branch-default').click();
  assert.deepEqual(await values(), ['70', '10', '10', '10']);
  const trialBalance = await lab('wallet').inputValue();
  await lab('model').selectOption('live');
  assert.equal(await lab('wallet').inputValue(), '100');
  await lab('model').selectOption('full');
  assert.equal(await lab('wallet').inputValue(), trialBalance);
  assert.equal(await page.evaluate(() => JSON.stringify(SlotOdds.load('story'))), savedBefore);
  await lab('model').selectOption('live');
}

export async function verifySlotLab(browser, url, mobile = false) {
  const context = await browser.newContext(mobile
    ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
    : { viewport: { width: 1366, height: 768 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(installGameClock);
  try {
    await page.goto(url);
    const lab = id => page.locator('#lab-' + id);
    const rate = id => lab('rates').locator('[data-rate="' + id + '"]');
    assert.equal(await page.evaluate(() => typeof window.Game), 'undefined', 'Lab loaded the combat runtime');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await verifyFullPoolLab(page);
    await lab('sevens').selectOption('3');
    await lab('wallet').fill('30');
    await lab('cost').fill('6');
    await rate('weapon').fill('0');
    assert.ok(await lab('spin').isDisabled());
    await rate('buff').fill('0');
    await rate('heal').fill('0');
    await rate('miss').fill('100');
    await page.keyboard.press('b');
    await page.keyboard.press('b');
    assert.equal(await lab('wallet').inputValue(), '24', 'One spin should charge once');
    assert.equal(await lab('cost').inputValue(), '7');
    await page.evaluate(() => advance(120, 20));
    assert.match(await lab('summary').innerText(), /经验\s*\+30/);
    assert.deepEqual(await lab('xp').evaluate(bar => [bar.value, bar.max]), [7, 12]);
    assert.equal(await lab('board').getAttribute('data-lit-lines'), '0');
    assert.equal(await page.evaluate(() => SlotOdds.load('story').rates.miss), 10, 'Trial modified saved odds');

    await rate('miss').fill('0');
    await rate('heal').fill('100');
    await lab('wallet').fill('100');
    for (let tier = 1; tier <= 5; tier++) {
      await lab('tier').selectOption(String(tier));
      if (mobile) await lab('spin').tap();
      else await lab('spin').click();
      const timeline = await page.evaluate(() => {
        const board = document.getElementById('lab-board');
        const stops = new Set(), lights = new Set();
        for (let i = 0; i < 120; i++) {
          advance(1, 20);
          stops.add(Number(board.dataset.stopped));
          lights.add(Number(board.dataset.litLines));
        }
        return [[...stops], [...lights]];
      });
      assert.deepEqual(timeline[0], [0, 1, 2, 3]);
      assert.deepEqual(timeline[1], Array.from({ length: tier + 1 }, (_, n) => n));
      assert.match(await lab('summary').innerText(), /指定预览/);
      assert.equal(await lab('results').getByText(/红心补给/).count(), tier);
    }
    await lab('apply').click();
    assert.equal(await page.evaluate(() => SlotOdds.load('story').rates.heal), 100);
    await lab('wallet').fill('0');
    assert.ok(await lab('spin').isDisabled());
    await lab('mode').selectOption('test');
    assert.equal(await lab('cost').inputValue(), '5');
    assert.equal(await lab('sevens').inputValue(), '0');
    assert.equal(await rate('heal').inputValue(), '20');
    await lab('mode').selectOption('story');
    assert.equal(await lab('wallet').inputValue(), '0');
    await lab('reset').click();
    assert.equal(await lab('cost').inputValue(), '1');
    assert.match(await lab('level').innerText(), /Lv\.1/);
    assert.deepEqual(errors, []);
    console.log('Isolated slot lab: full-pool branches, physical stops, 10,000-spin report, wallet, live odds and reveal tiers.');
  } finally {
    await context.close();
  }
}
