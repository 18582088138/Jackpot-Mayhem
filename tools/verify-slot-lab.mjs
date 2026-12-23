import assert from 'node:assert/strict';
import { installGameClock } from './verify-clock.mjs';

async function verifyFullPoolLab(page) {
  const lab = id => page.locator('#lab-' + id);
  const branch = name => lab('branches').locator('[data-branch="' + name + '"]');
  const keys = ['weapon', 'buff', 'heal'];
  const values = () => Promise.all(keys.map(key => branch(key).inputValue()));
  const meter = key => lab('pity-status').locator('[data-pity="' + key + '"]');
  const point = i => lab('points').locator('[data-point="' + i + '"]');
  assert.equal(await lab('model').inputValue(), 'full');
  assert.equal(await lab('sevens').inputValue(), '0');
  assert.deepEqual(await values(), ['10', '10', '10']);
  assert.ok(await lab('apply').isHidden());
  const savedBefore = await page.evaluate(() => JSON.stringify(SlotOdds.load('story')));
  await branch('weapon').fill('101');
  assert.ok(await lab('spin').isDisabled());
  await branch('weapon').fill('1e-20');
  assert.ok(await lab('spin').isDisabled());
  await branch('weapon').fill('10');
  await page.evaluate(() => {
    // Use a real, blank stop on each reel to reach the shared deadline without an early natural hit.
    const draw = StoryJackpot.drawPity;
    StoryJackpot.drawPity = (state, rates, misses) => draw(state, rates, misses, () => 0);
  });
  for (let n = 1; n <= 9; n++) {
    await page.keyboard.press('b');
    await page.evaluate(() => advance(90, 40));
    assert.match(await lab('summary').innerText(), /经验/);
    for (const key of keys) assert.equal(await meter(key).getAttribute('data-misses'), String(n));
  }
  assert.equal(await lab('wallet').inputValue(), '55');
  const xpBefore = await lab('level').innerText();
  await page.keyboard.press('b');
  await page.keyboard.press('b');
  assert.equal(await lab('wallet').inputValue(), '45');
  assert.equal(await lab('cost').inputValue(), '11');
  assert.ok(await lab('spin').isDisabled());
  assert.ok(await lab('model').isDisabled());
  assert.match(await lab('chain').innerText(), /大保底-一键三联/);
  const { phases, awards } = await page.evaluate(() => {
    const chain = document.querySelector('#lab-chain'), board = document.querySelector('#lab-board');
    const awards = new Map();
    const stops = new Map();
    for (let frame = 0; frame < 600; frame++) {
      const stage = chain.dataset.index;
      if (!stops.has(stage)) stops.set(stage, new Set());
      stops.get(stage).add(Number(board.dataset.stopped));
      const payout = document.querySelector('#lab-chain-award').textContent;
      if (payout) awards.set(stage, payout);
      if (document.querySelector('#lab-spin').getAttribute('aria-busy') !== 'true') break;
      advance(1, 40);
    }
    return { phases: [...stops].map(([stage, seen]) => [stage, [...seen]]), awards: [...awards.values()] };
  });
  assert.deepEqual(phases, keys.map((_, i) => [String(i + 1), [0, 1, 2, 3]]));
  assert.equal(awards.length, 3);
  assert.match(awards[0], /Lv\.?\s*1/);
  assert.match(awards[1], /百分点/);
  assert.match(awards[2], /临时生命/);
  assert.ok(await lab('spin').isEnabled());
  const receipts = lab('results').locator(':scope > li[data-round]');
  assert.deepEqual(await receipts.evaluateAll(rows => rows.map(row => row.dataset.kind)), keys);
  assert.match(await receipts.nth(1).innerText(), /加成|提高|百分点/);
  assert.match(await receipts.nth(2).innerText(), /临时生命/);
  assert.equal(await lab('level').innerText(), xpBefore);
  for (const key of keys) assert.equal(await meter(key).getAttribute('data-misses'), '0');

  await lab('sevens').selectOption('3');
  for (let i = 0; i < 3; i++) await point(i).selectOption('weapon');
  assert.equal(await meter('weapon').getAttribute('data-rate'), '25');
  assert.equal(await meter('weapon').getAttribute('data-remaining'), '4');
  await point(1).selectOption('buff');
  assert.equal(await meter('buff').getAttribute('data-rate'), '15');
  assert.equal(await meter('buff').getAttribute('data-remaining'), '7');
  await lab('sevens').selectOption('1');
  assert.equal(await meter('weapon').getAttribute('data-rate'), '15');
  assert.equal(await meter('buff').getAttribute('data-rate'), '10');
  await lab('natural-only').click();
  assert.deepEqual(await values(), ['0', '0', '0']);
  for (const key of keys) assert.equal(await meter(key).getAttribute('data-rate'), '0');

  const walletBefore = await lab('wallet').inputValue();
  await lab('full-simulate').click();
  const report = await lab('full-sim-result').evaluate(el => ({ ...el.dataset }));
  assert.equal(Number(report.total), 10000);
  assert.equal(Number(report.natural), 10000);
  assert.equal(Number(report.naturalWins), Number(report.winningSpins));
  assert.equal(Number(report.naturalCheckedLines), 20000);
  assert.equal(Number(report.triples), 0);
  // Each paid pull now yields three physical boards. Totals are per pull, not per board.
  for (const key of keys) await branch(key).fill('100');
  await lab('full-simulate').click();
  const triples = await lab('full-sim-result').evaluate(el => ({ ...el.dataset }));
  assert.equal(Number(triples.triples), 10000);
  assert.equal(Number(triples.guaranteedRounds), 30000);
  assert.equal(Number(triples.winningSpins), 10000);
  assert.equal(Number(triples.doubles), 0);
  assert.equal(Number(triples.natural), 0);
  assert.equal(await lab('wallet').inputValue(), walletBefore);
  assert.equal(await lab('cost').inputValue(), '11');
  for (const key of keys) assert.equal(await meter(key).getAttribute('data-misses'), '0');
  await lab('branch-default').click();
  assert.deepEqual(await values(), ['10', '10', '10']);
  await lab('model').selectOption('live');
  assert.equal(await lab('wallet').inputValue(), '100');
  await lab('model').selectOption('full');
  assert.equal(await lab('wallet').inputValue(), walletBefore);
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
    console.log('Isolated slot lab: pity deadlines, triple reveal, luck allocation, physical stops, 10,000-spin report, wallet, live odds and reveal tiers.');
  } finally {
    await context.close();
  }
}
