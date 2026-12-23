'use strict';
window.Sound = (() => {
  let ctx, master, bank, room, effectsBus, musicGain, scoreDuck, reelBus, scene;
  let trackBuffer, trackSource, trackFade, trackOffset = 0, trackStart = 0, decoding = false;
  let enabled = true, variation = 0;
  try {
    enabled = localStorage.getItem('jackpot.sound') !== 'off';
  } catch (e) {}

  function makeEffectsBus() {
    const gain = ctx.createGain();
    gain.connect(master);
    gain.connect(room);
    return gain;
  }
  function retire(gain) {
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.004);
    setTimeout(() => gain.disconnect(), 80);
  }
  function wake() {
    if (!enabled) return;
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio({ latencyHint: 'interactive' });
      bank = makeSoundBank(ctx);
      master = ctx.createGain();
      master.gain.value = 0.83;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -8;
      compressor.knee.value = 6;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.12;
      const output = ctx.createGain();
      output.gain.value = 0.74;
      master.connect(compressor).connect(output).connect(ctx.destination);
      musicGain = ctx.createGain();
      scoreDuck = ctx.createGain();
      musicGain.connect(scoreDuck).connect(master);
      // The short stereo room is only on the effects return.
      room = ctx.createConvolver();
      const n = Math.ceil(ctx.sampleRate * 0.14);
      const impulse = ctx.createBuffer(2, n, ctx.sampleRate);
      let seed = 392;
      for (let ch = 0; ch < 2; ch++) {
        const out = impulse.getChannelData(ch);
        let smooth = 0;
        for (let i = Math.floor(ctx.sampleRate * (0.009 + ch * 0.004)); i < n; i++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          smooth += 0.32 * (seed / 2147483648 - 1 - smooth);
          out[i] = smooth * (1 - i / n) ** 3;
        }
      }
      room.buffer = impulse;
      const wet = ctx.createGain();
      wet.gain.value = 0.10;
      room.connect(wet).connect(master);
      effectsBus = makeEffectsBus();
      ctx.onstatechange = syncMusic;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    syncMusic();
  }
  function voice(bus, name, t, level, rate = 1, position = 0) {
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = bank[name];
    source.playbackRate.value = rate;
    gain.gain.value = level;
    let pan;
    if (typeof position === 'object') {
      pan = ctx.createPanner();
      pan.panningModel = 'HRTF';
      pan.rolloffFactor = 0.48;
      pan.setPosition(position.x, -0.3, position.z);
    } else if (position && ctx.createStereoPanner) {
      pan = ctx.createStereoPanner();
      pan.pan.value = Math.max(-1, Math.min(1, position));
    }
    source.connect(gain);
    if (pan) gain.connect(pan).connect(bus);
    else gain.connect(bus);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      pan?.disconnect();
    };
    source.start(t);
  }

  const transpose = (semitones) => 2 ** (semitones / 12);
  function jingle(emit, pitches, spacing, level) {
    pitches.forEach((n, i) => emit('mallet', level, transpose(n), i * spacing));
  }
  const effects = {
    shot: (emit, v) => { emit('flick', 0.34, v); emit('cardEdge', 0.26, 1.23 * v); },
    lob: (emit, v) => { emit('knock', 0.32, 0.72 * v); emit('flick', 0.18, 0.78 * v, 0.024); },
    return: (emit, v) => { emit('rush', 0.34, 1.6 * v); emit('flick', 0.21, 1.1 * v, 0.038); },
    chain: (emit, v) => { emit('zap', 0.39, v); emit('zap', 0.18, 1.5 * v, 0.055); },
    orbit: (emit, v) => { emit('body', 0.48, 1.10 * v); emit('clink', 0.31, 0.69 * v, 0.008); },
    rim: (emit, v) => { emit('cardEdge', 0.50, 0.96 * v); emit('clink', 0.28, 0.78 * v, 0.014); },
    arcHit: (emit, v) => { emit('tick', 0.40, 1.24 * v); emit('zap', 0.36, 1.39 * v); },
    waveHit: (emit, v) => { emit('body', 0.66, 0.84 * v); emit('knock', 0.27, 0.71 * v, 0.024); },
    hit: (emit, v) => { emit('knock', 0.50, 1.16 * v); emit('body', 0.43, 1.04 * v, 0.005); },
    heavy: (emit, v) => { emit('body', 0.82, 0.81 * v); emit('crunch', 0.54, 1.12 * v, 0.013); },
    pop: (emit, v) => emit('crunch', 0.73, v),
    blast: (emit, v) => emit('boom', 0.84, v),
    nova: (emit, v) => { emit('boom', 0.78, 1.12 * v); emit('rush', 0.34, 0.85, 0.044); },
    dash: (emit) => emit('rush', 0.70),
    hurt: (emit) => { emit('crunch', 0.67, 0.84); emit('alarm', 0.39, 0.87, 0.033); },
    defeat: (emit) => {
      emit('crunch', 0.68, 0.78);
      [0, -4, -7].forEach((n, i) => emit('alarm', 0.40, transpose(n), 0.10 + i * 0.15));
    },
    coin: (emit, v) => { emit('clink', 0.30, v); emit('clink', 0.15, 1.5 * v, 0.048); },
    level: (emit) => jingle(emit, [-12, -5, 0, 4, 7], 0.064, 0.37),
    spin: (emit) => { emit('knock', 0.52, 0.84); emit('rush', 0.27, 1.35); emit('windup', .24, 1.45, .018); },
    reelTick: (emit, v) => emit('tick', 0.19, v),
    reelStop: (emit, v) => {
      emit('pawl', 0.52, v);
      emit('knock', 0.36, 0.84 * v, 0.008);
    },
    venueDoor: (emit) => {
      emit('tick', 0.39, 0.78);
      emit('rush', 0.27, 0.76, 0.035);
      emit('knock', 0.50, 0.74, 0.16);
    },
    venueClear: (emit) => {
      emit('stageBell', 0.51, 1);
      emit('stageBell', 0.36, 1.5, 0.24);
    },
    luckySeven: (emit) => {
      jingle(emit, [-5, 0, 7], 0.060, 0.45);
      emit('windup', 0.50, 1, 0.20);
    },
    pursuerWait: (emit) => {
      emit('knock', 0.38, 0.65);
      emit('tick', 0.27, 0.70, 0.11);
      emit('knock', 0.25, 0.58, 0.24);
    },
    finaleLever: (emit) => {
      emit('windup', 0.55, 0.82);
      emit('body', 0.76, 0.75, 0.37);
      emit('stageBell', 0.48, 0.75, 0.43);
      emit('organ', 0.38, 0.67, 0.56);
    },
    reelMiss: (emit) => {
      emit('tick', 0.31, 1.04);
      emit('knock', 0.35, 0.78, 0.092);
      jingle(emit, [-5, 0], .075, .19);
    },
    pitySequence: (emit) => {
      emit('windup', .38, 1.10);
      jingle(emit, [-12, -5, 0], .055, .28);
      emit('kick', .36, .92, .12);
    },
    pityStamp: (emit, pitch) => {
      emit('reelHorn', .22, pitch);
      emit('mallet', .27, 1.5 * pitch, .07);
      emit('bass', .32, pitch);
      if (pitch > 1.15) {
        emit('stageBell', .27, pitch, .16);
        emit('openHat', .20, 1, .16);
      }
    },
    reelHeal: (emit) => {
      emit('mallet', 0.34, 0.67);
      emit('organ', 0.26, 1.68, 0.105);
    },
    reelFleet: (emit) => {
      emit('rush', 0.25, 1.47);
      emit('mallet', 0.32, 0.89, 0.055);
      emit('mallet', 0.28, 1.33, 0.15);
    },
    reelGuard: (emit) => {
      emit('body', 0.29, 0.78);
      emit('stageBell', 0.30, 0.84, 0.045);
    },
    reelWin: (emit) => {
      emit('clink', 0.34, 1.18);
      jingle(emit, [0, 4, 7, 9, 12], 0.057, 0.39);
      emit('organ', 0.23, 2, 0.23);
    },
    reward: (emit) => { jingle(emit, [-5, 0, 4, 7, 12], 0.085, 0.40); emit('organ', 0.23, 2, 0.34); },
    relic: (emit) => {
      emit('clink', 0.40, 0.86);
      jingle(emit, [0, 7, 12, 16], 0.064, 0.38);
      emit('organ', 0.25, transpose(7), 0.19);
    },
    warning: (emit, v) => { emit('alarm', 0.43, 1.5 * v); emit('alarm', 0.35, 1.78 * v, 0.13); },
    ratchet: (emit, v) => { emit('tick', .52, 1.2*v); emit('knock', .62, .82*v, .025); },
    kernel: (emit, v) => { emit('crunch', .57, 1.5*v); emit('body', .42, 1.18*v, .026); },
    glass: (emit, v) => { emit('clink', .52, 1.33*v); emit('mallet', .26, 1.63*v, .037); },
    whistle: (emit, v) => { emit('organ', .44, 1.64*v); emit('rush', .44, .72*v); },
    bellStrike: (emit, v) => { emit('body', .73, .83*v); emit('clink', .53, .81*v, .016); },
    stringSnap: (emit, v) => { emit('cardEdge', .46, 1.32*v); emit('zap', .43, .82*v, .013); },
    reed: (emit, v) => { emit('organ', .42, .90*v); emit('mallet', .38, 1.35*v, .032); },
    motor: (emit, v) => { emit('rush', .68, .84*v); emit('crunch', .50, .66*v, .048); },
    firework: (emit, v) => { emit('boom', .63, .90*v); emit('flick', .39, 1.4*v, .065); },
    relicBeat: (emit,v) => { emit('clink', .32, 1.33*v); emit('mallet', .26, 1.48*v, .025); },
    boss: (emit) => {
      emit('boom', 0.72, 0.85);
      [0, 0, -5].forEach((n, i) => emit('alarm', 0.49, transpose(n), i * 0.18));
    },
    bossBreak: (emit) => {
      emit('boom', 0.96, 0.85);
      emit('crunch', 0.48, 0.70, 0.09);
      emit('clink', 0.28, 0.82, 0.16);
    },
  };
  const cooldown = {
    shot: 0.055, lob: 0.08, return: 0.08, chain: 0.09, orbit: 0.075, hit: 0.054, heavy: 0.07,
    rim: 0.055, arcHit: 0.065, waveHit: 0.08, pop: 0.067, blast: 0.10, nova: 0.10,
    coin: 0.052, reward: 0.15, warning: 0.22, relicBeat: .15,
    venueDoor: .35, venueClear: .80, luckySeven: .55, pursuerWait: 1.2, finaleLever: 1.1,
    reelTick: .031, reelMiss: .26, reelHeal: .26, reelFleet: .26, reelGuard: .26, reelWin: .40,
  };
  const lastSound = new Map();
  function endReelScore() {
    if (!reelBus) return;
    retire(reelBus);
    reelBus = null;
    scoreDuck.gain.cancelScheduledValues(ctx.currentTime);
    scoreDuck.gain.setTargetAtTime(1, ctx.currentTime, .035);
  }
  // Each newly lit line plays the next accented eighth note. Higher tiers add
  // a rhythm section, horns in harmony and a two-hit D-minor-six turnaround.
  function reelBeat(line, total) {
    if (!enabled || !ctx || line < 1 || line > 5) return;
    if (!reelBus) reelBus = makeEffectsBus();
    const t = ctx.currentTime;
    const note = (sample, pitch, gain, delay = 0, pan = 0) =>
      voice(reelBus, sample, t + delay, gain, transpose(pitch), pan);
    const melody = [7, 10, 12, 15, 12][line - 1];
    note('reelHorn', melody, .32, 0, -.14);
    note('mallet', melody - 12, .23, .006, .24);
    if (line === 1) {
      note('kick', 1, .30);
      if (total === 1) note('mallet', 0, .22, .085, .18);
    }
    if (line >= 2) {
      note(line % 2 ? 'kick' : 'snare', 0, .38);
      note('bass', line === 4 ? 7 : 0, .39);
      note('hat', 0, .16, .076, .23);
    }
    if (line >= 3) {
      note('reelHorn', melody - 5, .23, .014, .3);
      note('organ', 3, .22, .077, -.28);
    }
    if (line === 4) {
      note('snare', 2, .19, .075, -.25);
      note('snare', 4, .23, .112, .25);
    }
    if (line === 5) {
      note('openHat', -2, .32, 0, .26);
      note('reelHorn', 19, .28, .15, -.12);
      note('stageBell', 2, .27, .15, .22);
      for (const pitch of [0, 3, 7, 9]) note('organ', pitch, .16, .30, pitch / 15 - .3);
      note('kick', -2, .45, .30);
      note('bass', 0, .52, .30);
    }
    const duck = scoreDuck.gain;
    duck.cancelScheduledValues(t);
    duck.setTargetAtTime(.79 - .075 * line, t, .014);
    duck.setTargetAtTime(1, t + (line === 5 ? .48 : .13), .09);
  }
  const rates = [1, 0.955, 1.045, 0.98, 1.025];
  const accents = { heavy: 0.65, blast: 0.77, nova: 0.77, hurt: 0.56, boss: 0.54, bossBreak: 0.45,
    level: 0.74, reward: 0.70, relic: 0.61, bellStrike: .64, firework: .60, motor: .72,
    venueClear: .65, luckySeven: .59, finaleLever: .48, reelWin: .74 };
  function play(kind, position = 0, pitch = 1) {
    if (!enabled || !ctx || !effects[kind]) return;
    const t = ctx.currentTime;
    if (kind === 'spin') endReelScore();
    if (t - (lastSound.get(kind) ?? -Infinity) < (cooldown[kind] ?? 0)) return;
    lastSound.set(kind, t);
    const emit = (name, level, rate = 1, delay = 0) => voice(effectsBus, name, t + delay, level, rate, position);
    effects[kind](emit, pitch * rates[variation++ % rates.length]);
    if (trackSource && accents[kind]) {
      const gain = musicGain.gain;
      gain.cancelScheduledValues(t);
      gain.setTargetAtTime(accents[kind], t, 0.008);
      gain.setTargetAtTime(1, t + 0.085, 0.095);
    }
  }
  function playAt(kind, x, y, listener, pitch = 1) {
    play(kind, { x: (x - listener.x) / 160, z: (y - listener.y) / 160 }, pitch);
  }

  async function decodeTrack() {
    if (decoding) return;
    decoding = true;
    try {
      const packed = atob(window.JackpotBGM);
      const bytes = new Uint8Array(packed.length);
      for (let i = 0; i < bytes.length; i++) bytes[i] = packed.charCodeAt(i);
      trackBuffer = await ctx.decodeAudioData(bytes.buffer);
      syncMusic(); // The player may have opened the bag or muted during decoding.
    } catch (error) {
      console.warn('BGM playback unavailable', error);
    } finally {
      decoding = false;
    }
  }
  function stopMusic() {
    if (!trackSource) return;
    const now = ctx.currentTime;
    trackOffset = (trackOffset + now - trackStart) % trackBuffer.duration;
    trackFade.gain.setTargetAtTime(0, now, 0.004);
    trackSource.stop(now + 0.025);
    trackSource = null;
  }
  function syncMusic() {
    if (!enabled || ctx?.state !== 'running' || scene?.phase !== 'playing') {
      stopMusic();
      return;
    }
    if (trackSource) return;
    if (!trackBuffer) {
      decodeTrack();
      return;
    }
    const source = ctx.createBufferSource(), fade = ctx.createGain();
    source.buffer = trackBuffer;
    source.loop = true;
    source.connect(fade).connect(musicGain);
    source.onended = () => {
      source.disconnect();
      fade.disconnect();
    };
    trackStart = ctx.currentTime;
    fade.gain.setValueAtTime(0, trackStart);
    fade.gain.setTargetAtTime(0.68, trackStart, 0.005);
    trackFade = fade;
    trackSource = source;
    source.start(trackStart, trackOffset);
  }
  function setScene(state) {
    if (state !== scene || state?.phase !== 'playing') endReelScore();
    if (state !== scene) {
      stopMusic();
      trackOffset = 0;
      lastSound.clear();
      if (effectsBus) {
        retire(effectsBus);
        effectsBus = makeEffectsBus();
      }
    }
    scene = state;
    syncMusic();
  }
  function toggle() {
    enabled = !enabled;
    try {
      localStorage.setItem('jackpot.sound', enabled ? 'on' : 'off');
    } catch (e) {}
    if (enabled) wake();
    else {
      stopMusic();
      endReelScore();
      if (effectsBus) {
        retire(effectsBus);
        effectsBus = makeEffectsBus();
      }
    }
    if (master) master.gain.setTargetAtTime(enabled ? 0.83 : 0, ctx.currentTime, 0.006);
    return enabled;
  }
  return { wake, play, playAt, reelBeat, setScene, toggle, get enabled() { return enabled; } };
})();
