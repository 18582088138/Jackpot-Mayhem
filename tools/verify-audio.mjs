import assert from 'node:assert/strict';

export async function verifyAudio(browser) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.addInitScript(() => {
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (target, ...args) {
        if (target === this.context.destination) {
          const split = this.context.createChannelSplitter(2);
          connect.call(this, split);
          const meters = [0, 1].map((ch) => {
            const meter = this.context.createAnalyser();
            meter.fftSize = 4096;
            split.connect(meter, ch);
            return meter;
          });
          const samples = new Float32Array(4096);
          window.outputPeak = () => {
            let peak = 0;
            for (const meter of meters) {
              meter.getFloatTimeDomainData(samples);
              for (const v of samples) peak = Math.max(peak, Math.abs(v));
            }
            return peak;
          };
        }
        return connect.call(this, target, ...args);
      };
    });
    await page.goto(new URL('../index.html?renderer=canvas', import.meta.url).href);
    // Leave the arena empty so music alone must pass the start, mute and resume checks.
    await page.evaluate(() => {
      Game.state.enemies = [];
      Game.state.drops = [];
      Game.state.spawnIn = 999;
    });
    const audible = () => page.waitForFunction(() => window.outputPeak?.() > 0.03, null, { polling: 25 });
    const quiet = async () => {
      // Outlast the scheduling horizon, sample tails and analyser window.
      await page.waitForTimeout(580);
      assert.ok(await page.evaluate(() => outputPeak() < 0.001));
    };
    await page.keyboard.press('ArrowRight');
    await audible();
    await page.keyboard.press('b');
    await quiet();
    // The paused reel machine has its own effects while the score is silent.
    await page.evaluate(() => { Game.state.coins = Game.mode.spinCost; Game.drawPrize(); });
    await audible();
    await page.keyboard.press('b');
    await page.keyboard.press('m');
    await quiet();
    await page.keyboard.press('m');
    await audible();

    const peak = await page.evaluate(async () => {
      const s = Game.state, p = s.player;
      s.bossIndex = 1;
      let peak = 0;
      for (let i = 0; i < 24; i++) {
        if (i % 4 === 0) {
          Sound.play('shot');
          Sound.playAt('blast', p.x + 48, p.y, p);
          for (let j = 0; j < 8; j++) {
            Sound.playAt('pop', p.x - j * 11, p.y, p);
            Sound.playAt('coin', p.x + j, p.y, p);
          }
        }
        await new Promise((resolve) => setTimeout(resolve, 35));
        peak = Math.max(peak, outputPeak());
      }
      return peak;
    });
    assert.ok(peak > 0.1 && peak < 1, 'Dense battle mix peak: ' + peak);
    await page.keyboard.press('m');
    await page.reload();
    assert.equal(await page.evaluate(() => Sound.enabled), false);
    assert.deepEqual(errors, []);
    console.log('Passed offline audio, pause, reel effects, mute persistence and dense battle mix (peak %s).', peak.toFixed(3));
  } finally {
    await page.close();
  }
}
