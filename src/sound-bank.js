'use strict';
// Short mono samples shared by the score and the game. Build once, then pitch and pan at playback.
window.makeSoundBank = function (ctx) {
  const rate = 32000, tau = 2 * Math.PI, bank = {};
  const sine = (cycles) => Math.sin(tau * cycles);
  const decay = (t, seconds) => Math.exp(-t / seconds);
  const sweep = (t, start, end, seconds) =>
    sine(end * t + (start - end) * seconds * (1 - decay(t, seconds)));
  let seed = 392;
  function bandNoise(low, high) {
    const a = 1 - Math.exp(-tau * low / rate), b = 1 - Math.exp(-tau * high / rate);
    let bass = 0, treble = 0;
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      treble += b * (seed / 2147483648 - 1 - treble);
      bass += a * (treble - bass);
      return treble - bass;
    };
  }
  function sample(name, seconds, synth) {
    const buffer = ctx.createBuffer(1, Math.ceil(rate * seconds), rate);
    const out = buffer.getChannelData(0);
    let peak = 0.001;
    for (let i = 0; i < out.length; i++) {
      const t = i / rate;
      out[i] = synth(t) * Math.min(1, i / 38, (out.length - 1 - i) / 240);
      peak = Math.max(peak, Math.abs(out[i]));
    }
    for (let i = 0; i < out.length; i++) out[i] *= 0.95 / peak;
    bank[name] = buffer;
  }

  const skin = bandNoise(650, 3100), wire = bandNoise(1350, 7700), air = bandNoise(4300, 11200);
  sample('kick', 0.32, (t) => sweep(t, 165, 49, 0.028) * decay(t, 0.084) + skin() * decay(t, 0.005));
  sample('snare', 0.20, (t) => 0.64 * sweep(t, 235, 167, 0.017) * decay(t, 0.034) +
    wire() * (1.25 * decay(t, 0.052) + (t > 0.014 ? 0.52 * decay(t - 0.014, 0.023) : 0)));
  for (const [name, tail] of [['hat', 0.016], ['openHat', 0.067]]) {
    sample(name, tail * 5, (t) => (air() + 0.15 * sine(3113 * t) * sine(4769 * t)) * decay(t, tail));
  }
  // Pitched instruments are sampled at D2, D4 and D5 respectively.
  sample('bass', 0.65, (t) => {
    const p = 73.416 * t;
    return (sine(p) + 0.47 * sine(2 * p)) * decay(t, 0.23) +
      (0.38 * sine(3 * p) + 0.22 * sine(5 * p)) * decay(t, 0.071);
  });
  sample('organ', 0.41, (t) => {
    const p = 293.665 * t;
    return (1 - decay(t, 0.010)) * decay(t, 0.13) *
      (sine(p) + 0.46 * sine(2.006 * p) + 0.41 * sine(3 * p) + 0.19 * sine(4.99 * p));
  });
  sample('mallet', 0.54, (t) => {
    const p = 587.33 * t;
    return sine(p) * decay(t, 0.12) + 0.38 * sine(p * 3.98) * decay(t, 0.034) +
      0.16 * sine(p * 6.12) * decay(t, 0.016);
  });
  // D4, short paper-horn stab. The bright harmonics open as the reed speaks.
  sample('reelHorn', 0.29, (t) => {
    const p = 293.665 * t - .11 * (1 - decay(t, .014));
    const bloom = 1 - decay(t, .022);
    const gate = Math.min(1, t / .012) * decay(Math.max(0, t - .082), .047);
    return gate * (sine(p) + .65 * sine(2 * p) + bloom *
      (.43 * sine(3 * p) + .24 * sine(4.006 * p) + .15 * sine(5 * p)));
  });

  const paper = bandNoise(1150, 6300), grit = bandNoise(270, 3600), wind = bandNoise(480, 4600);
  sample('cardEdge', 0.15, (t) => {
    const attack = Math.min(1, t / 0.018), tail = decay(Math.max(0, t - 0.018), 0.023);
    return attack * tail * (2.4 * paper() + 0.28 * sweep(t, 1350, 310, 0.036));
  });
  sample('body', 0.18, (t) => sweep(t, 198, 65, 0.016) * decay(t, 0.045) +
    0.42 * sweep(t, 490, 142, 0.012) * decay(t, 0.026) + 1.8 * grit() * decay(t, 0.007));
  sample('flick', 0.105, (t) => {
    const tip = Math.max(0, t - 0.014);
    return paper() * (0.55 * decay(t, 0.021) + 0.9 * decay(tip, 0.008) * (t > 0.014)) +
      0.52 * sweep(t, 830, 230, 0.012) * decay(t, 0.023);
  });
  sample('knock', 0.14, (t) => 0.84 * sweep(t, 263, 103, 0.015) * decay(t, 0.034) +
    0.38 * sine(694 * t) * decay(t, 0.015) + grit() * 1.6 * decay(t, 0.019));
  sample('crunch', 0.22, (t) => {
    const crack = t < 0.032 ? decay(t, 0.018) : decay(t - 0.032, 0.032) * 0.78;
    return sweep(t, 205, 77, 0.028) * decay(t, 0.060) + 1.6 * grit() * crack +
      0.27 * sine(460 * t) * decay(t, 0.046);
  });
  sample('boom', 0.48, (t) => sweep(t, 173, 48, 0.040) * decay(t, 0.115) +
    0.42 * sweep(t, 302, 94, 0.027) * decay(t, 0.074) + 1.8 * grit() * decay(t, 0.069));
  sample('rush', 0.23, (t) => (1 - decay(t, 0.026)) * decay(t, 0.052) *
    (2.2 * wind() + 0.32 * sweep(t, 310, 950, 0.075)) + 0.49 * sweep(t, 150, 72, 0.028) * decay(t, 0.032));
  sample('zap', 0.20, (t) => {
    const p = 450 * t;
    return Math.sin(tau * p + 4.8 * decay(t, 0.032) * sine(p * 1.49)) * decay(t, 0.044);
  });
  sample('clink', 0.29, (t) => sine(806 * t) * decay(t, 0.074) +
    0.45 * sine(2017 * t) * decay(t, 0.037) + 0.21 * sine(3203 * t) * decay(t, 0.015));
  sample('tick', 0.055, (t) => sine(1140 * t) * decay(t, 0.005) + paper() * decay(t, 0.010));
  sample('pawl', 0.105, (t) => {
    const rebound = Math.max(0, t - 0.017);
    return 0.80 * sweep(t, 1260, 480, 0.006) * decay(t, 0.009) +
      0.74 * grit() * decay(t, 0.006) + 0.39 * sine(860 * rebound) * decay(rebound, 0.021);
  });
  // A spiral spring winds faster with each tooth, then settles on a lower locking pawl.
  sample('windup', 0.38, (t) => {
    const cycles = 12 * t + 40 * t * t;
    const toothAge = (cycles % 1) / (12 + 80 * t);
    const scrape = (paper() + 0.38 * sine(1330 * t)) * decay(toothAge, 0.006);
    const latch = Math.max(0, t - 0.295);
    return t < 0.295 ? scrape * (0.58 + t) : sweep(latch, 470, 132, 0.012) * decay(latch, 0.022);
  });
  sample('stageBell', 0.79, (t) => sine(392 * t) * decay(t, 0.21) +
    0.63 * sine(936 * t) * decay(t, 0.12) + 0.29 * sine(1191 * t) * decay(t, 0.17) +
    0.12 * sine(2109 * t) * decay(t, 0.036));
  sample('alarm', 0.33, (t) => {
    const p = 155 * t + 1.4 * (1 - decay(t, 0.039));
    return (sine(p) + 0.48 * sine(2 * p) + 0.27 * sine(3.02 * p)) * decay(t, 0.090);
  });
  return bank;
};
