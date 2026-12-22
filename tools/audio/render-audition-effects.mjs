// Print the same short play sequence through the game's actual sound bank and effects mixer.
import { chromium } from 'playwright-core';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || (process.platform === 'win32'
    ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined),
});
try {
  const page = await browser.newPage();
  for (const path of ['src/sound-bank.js', 'src/audio.js']) {
    await page.addScriptTag({ path: fileURLToPath(new URL('../../' + path, import.meta.url)) });
  }
  const pcm = await page.evaluate(async () => {
    const context = new OfflineAudioContext(2, 44100 * 8, 44100);
    // The live mixer reads currentTime for its note onsets and cooldowns. Supply the audition
    // timeline while it builds the graph, then render the entire graph in one offline pass.
    let onset = 0;
    Object.defineProperty(context, 'currentTime', { get: () => onset });
    window.AudioContext = function () { return context; };
    Sound.wake();
    const events = [
      [0.08, 'shot', -0.32], [0.24, 'hit', -0.32], [0.78, 'shot', 0.20], [0.95, 'pop', 0.20],
      [1.35, 'coin', 0.13, 1], [1.60, 'coin', 0.10, 1.122], [1.80, 'coin', 0.06, 1.26],
      [2.06, 'coin', -0.05, 1.498], [2.32, 'coin', -0.15, 1.682],
      [2.84, 'dash', -0.20], [2.97, 'heavy', -0.28], [3.57, 'shot', 0.25], [3.76, 'pop', 0.25],
      [4.29, 'warning', -0.25], [4.91, 'nova'], [5.04, 'bossBreak', 0.12], [5.88, 'spin'],
    ];
    for (let i = 1; i <= 16; i++) events.push([5.88 + i / 21, 'reelTick']);
    events.push([6.46, 'reelStop', -0.32], [6.59, 'reelStop'], [6.72, 'reelStop', 0.32], [6.82, 'reward']);
    events.sort((a, b) => a[0] - b[0]);
    const listener = { x: 0, y: 0 };
    const spatial = new Set(['hit', 'pop', 'heavy', 'coin', 'warning', 'nova', 'bossBreak']);
    for (const [time, kind, pan = 0, pitch = 1] of events) {
      onset = time;
      if (spatial.has(kind)) Sound.playAt(kind, pan * 200, -35, listener, pitch);
      else Sound.play(kind, pan, pitch);
    }
    const rendered = await context.startRendering();
    const left = rendered.getChannelData(0), right = rendered.getChannelData(1);
    const interleaved = new Int16Array(rendered.length * 2);
    for (let i = 0; i < rendered.length; i++) {
      interleaved[2 * i] = Math.round(32767 * Math.max(-1, Math.min(1, left[i])));
      interleaved[2 * i + 1] = Math.round(32767 * Math.max(-1, Math.min(1, right[i])));
    }
    const bytes = new Uint8Array(interleaved.buffer);
    const chunks = [];
    for (let i = 0; i < bytes.length; i += 8192) chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
    return btoa(chunks.join(''));
  });
  await writeFile(process.argv[2], Buffer.from(pcm, 'base64'));
} finally {
  await browser.close();
}
