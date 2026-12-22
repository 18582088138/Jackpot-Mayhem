// Installed by Playwright before any game script. Frames run only when the test advances them.
export function installGameClock(seed = 777) {
  const frames = new Map();
  let id = 0, now = 0;
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  window.requestAnimationFrame = callback => {
    frames.set(++id, callback);
    return id;
  };
  window.cancelAnimationFrame = frame => { frames.delete(frame); };
  window.advance = (count = 1, ms = 100) => {
    for (let i = 0; i < count; i++) {
      now += ms;
      for (const frame of [...frames.keys()]) {
        const fn = frames.get(frame);
        frames.delete(frame);
        if (fn) fn(now);
      }
    }
  };
  localStorage.setItem('jackpot.sound', 'off');
}
