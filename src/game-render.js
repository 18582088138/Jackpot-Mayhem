'use strict';
// 摄像机反馈与纸片舞台绘制。game.js 在启动时注入运行时上下文（init），
// 本模块不持有游戏状态，所有状态经 env 读取，保证 reset 后看到新对象。
window.GameRender = (() => {
  const { W, H } = World;
  const { line, poly, oval, star, box, label, local, ink, cream } = Art;
  const tempHpColors = ['#70e4dc', '#ffcd58', '#c49cfa', '#abdf79'];
  const paperShape = new Path2D('M-1 -.25 L0 -1 L1 0 L0 .55 Z');
  const limit = (n, l, h) => Math.max(l, Math.min(h, n));
  let S = null;
  let renderScale = 1, qualityCheck = 0,
    previous = 0, acc = 0,
    logicalWidth = 980, logicalHeight = 594,
    frameTimes = [], frameCost = [];

  function init(env) {
    S = env;
  }
  // Pausing discards any fractional step debt so resume starts clean.
  function dropAcc() {
    acc = 0;
  }

  function kickCamera(dx, dy, strength) {
    const s = S.s();
    if (strength < s.shake * Math.exp(-S.T.camera.shakeDecay * s.kickAge)) return;
    const length = Math.hypot(dx, dy) || 1;
    s.kickX = dx / length;
    s.kickY = dy / length;
    s.shake = strength;
    s.kickAge = 0;
  }
  function hitStop(frames) {
    // A crowd struck together shares one stop. Separate automatic hits keep moving.
    const s = S.s();
    if (s.time !== s.lastStop && s.time - s.lastStop < S.T.camera.hitStopWindow && frames < S.T.camera.hitStopMax) return;
    s.lastStop = s.time;
    s.stopFrames = Math.max(s.stopFrames, frames);
  }
  function pulseAt(x, y, strength) {
    const s = S.s();
    if (s.light > strength) return;
    s.light = strength;
    s.lightX = x;
    s.lightY = y;
  }

  function actor(e, t, player = false) {
    const s = S.s(),
      ctx = S.ctx;
    const pose = !player && e.flash > 0.095 ? e.hitPose : Math.floor(player ? e.step : t * 4 + e.phase) % 8,
      scale = player ? 0.92 : e.boss ? 1.38 : 0.8,
      flip = player ? e.face : e.x > s.player.x ? -1 : 1;
    World.shadow(ctx, e.x, e.y + 1, (player ? 27 : e.boss ? 42 : 20) * scale, 0.29);
    if (player) {
      if (e.invul > 0 && Math.floor(t * 13) % 2 === 0 && !e.dash) ctx.globalAlpha = 0.6;
      const recoil = 5 * (e.recoil / 0.12) ** 2;
      const lean = e.dash ? e.dx * 0.17 : -e.recoilX * recoil * 0.023;
      ctx.save();
      ctx.translate(e.x - e.recoilX * recoil, e.y - e.recoilY * recoil);
      ctx.rotate(lean);
      Art.actor(ctx, S.character.skin, 0, 0, scale, pose, flip, e.hurtFlash * 2.6);
      ctx.restore();
      ctx.globalAlpha = 1;
      const my = e.y - 95;
      box(ctx, e.x - 12, my - 12, 24, 13, 3, '#3a4136', '#fce7a4', 1.4);
      label(ctx, 'P1', e.x, my - 5, 9, '#ffe99e', null, 'Arial');
      poly(
        ctx,
        [
          [e.x - 3, my + 2],
          [e.x + 3, my + 2],
          [e.x, my + 5],
        ],
        '#3a4136',
        null,
      );
      box(ctx, e.x - 16, e.y + 9, 32, 5, 2, '#42483a', '#fff0bf', 1);
      if (e.hp > 0) box(ctx, e.x - 14.5, e.y + 10.2, (29 * e.hp) / e.maxHp, 2.4, 1, '#9ad092', null);
      if (e.tempHp > 0) {
        const layers = Math.ceil(e.tempHp / e.maxHp);
        const top = (e.tempHp - (layers - 1) * e.maxHp) / e.maxHp;
        const color = tempHpColors[(layers - 1) % tempHpColors.length];
        if (layers > 1) {
          box(ctx, e.x - 14.5, e.y + 10.2, 29, 2.4, 1, tempHpColors[(layers - 2) % tempHpColors.length], null);
        }
        box(ctx, e.x - 14.5, e.y + 10.2, 29 * top, 2.4, 1, color, null);
        label(ctx, '×' + layers, e.x + 27, e.y + 11.4, 9, color, ink, 'Arial');
      }
    } else {
      const recoil = (e.flash / 0.16) ** 2;
      ctx.save();
      ctx.translate(e.x + (e.hitX || 0) * recoil * 3, e.y + (e.hitY || 0) * recoil * 3);
      if (e.rewindUntil) {
        const progress = limit(1 - (e.rewindUntil - s.time) / 3, 0, 1);
        label(ctx, '上发条', 0, -97, 12, '#ffe1a3', ink);
        box(ctx, -22, -86, 44, 5, 2, '#503e37', cream, 1);
        if (progress > 0) box(ctx, -21, -85, 42 * progress, 3, 1, '#efb65d', null);
        ctx.rotate(-.11);
      }
      if (e.entryDelay > 0) {
        oval(ctx, 0, 1, e.r + 7, 7, '#efd37966', '#ffe6a2', 2);
        ctx.globalAlpha *= .45;
      }
      if (e.boss) {
        const load = e.wind > 0 ? 1 - e.wind / e.windTotal : 0;
        const snap = (e.release || 0) / .20;
        ctx.rotate((e.aimX || 0) * (.16 * snap - .11 * load));
        ctx.scale(1 + load * .14 - snap * .07, 1 - load * .16 + snap * .10);
      }
      ctx.rotate((e.hitX || 0) * recoil * (e.boss ? 0.065 : 0.20));
      ctx.scale(1 + recoil * 0.12, 1 - recoil * 0.11);
      if (e.grade) StoryCombat.pose(ctx, s, e);
      Art.actor(ctx, e.skin, 0, 0, scale, pose, flip, recoil * 0.93);
      ctx.restore();
      if (e.grade) StoryCombat.drawActor(ctx, e, flip);
      if (e.boss && BossAttacks.exposed(e)) {
        oval(ctx, e.x, e.y + 1, e.r, 8, null, '#a7f3d1', 2);
      }
      if (e.hp < e.maxHp && !e.boss) {
        const x = Math.round(e.x) - 12,
          y = Math.round(e.y) + 6;
        ctx.fillStyle = '#514b3d';
        ctx.fillRect(x, y, 24, 3);
        ctx.fillStyle = '#df8a62';
        ctx.fillRect(x, y, (24 * e.hp) / e.maxHp, 2);
      }
    }
  }

  function render(t) {
    const s = S.s(),
      ctx = S.ctx;
    const { w, h } = S.size(),
      shake = S.reducedMotion.matches ? 0
        : s.shake * Math.exp(-S.T.camera.shakeDecay * s.kickAge) * Math.cos(s.kickAge * S.T.camera.shakeWobble),
      cam = S.cam,
      l = Math.round(limit(cam.x - s.kickX * shake, 0, W - w)),
      top = Math.round(limit(cam.y - s.kickY * shake, 0, H - h));
    ctx.imageSmoothingEnabled = true;
    World.ground(ctx, l, top, w, h);
    ctx.save();
    ctx.translate(-l, -top);
    const visible = (o, pad = 55) =>
      o.x > l - pad && o.x < l + w + pad && o.y > top - pad && o.y < top + h + pad;
    for (const d of s.drops) {
      if (!visible(d)) continue;
      if (d.type === 'coin') {
        if (d.pull) CombatArt.trail(ctx, d.x, d.y - 11, d.angle, Math.min(33, d.pull * 150), 6, '#fff0a9ca');
        const bounce = d.fresh && d.age < 0.30 ? 16 * Math.sin(Math.PI * d.age / 0.30) : 0;
        World.token(ctx, d.x, d.y, t + d.phase, 1, bounce);
      } else if (d.type === 'seven' || d.type === 'chest') StoryPrizes.draw(ctx, d, t);
      else CombatArt.beacon(ctx, d, t);
    }
    for (const e of s.enemies) {
      if (e.wind > 0) {
        ctx.save();
        ctx.globalAlpha = 0.68 + 0.2 * Math.sin(t * 20) ** 2;
        oval(ctx, e.x, e.y, 52, 25, '#e2624260', '#ffba7c', 2.3);
        if (e.pattern === 'charge' || e.pattern === 'bumper') {
          const track = 'M' + e.x + ' ' + e.y + 'l' + e.aimX * 182 + ' ' + e.aimY * 182;
          line(ctx, track, '#e262426e', 30);
          ctx.setLineDash([8, 5]);
          line(ctx, track, '#ffc386', 2.2);
        }
        ctx.restore();
      }
    }
    for (const h of s.hazards) if (h.kind !== 'shot' || h.age < 0) BossAttacks.draw(ctx, h);
    const layers = World.props.filter(
      (p) => p.x > l - 150 && p.x < l + w + 150 && p.y > top - 24 && p.y < top + h + 210,
    );
    for (const e of s.enemies) if (visible(e, 105)) layers.push(e);
    for (const f of s.fx) if (f.kind === 'tear' && visible(f, 105)) layers.push(f);
    layers.push(s.player);
    layers.sort((a, b) => a.y - b.y);
    for (const g of s.ghosts) {
      ctx.globalAlpha = g.life * 1.8;
      Art.actor(ctx, S.character.skin, g.x, g.y, 0.91, 0, g.face, 0.7);
    }
    ctx.globalAlpha = 1;
    for (const o of layers) {
      if (o.prop) World.drawProp(ctx, o, s.player, t);
      else if (o.kind === 'tear') CombatArt.tear(ctx, o);
      else actor(o, t, o === s.player);
    }
    if (s.player.hurtFlash > 0) CombatArt.hurt(ctx, s.player);
    for (const o of S.orbs()) {
      CombatArt.trail(ctx, o.x, o.y, o.tangent, 23, 4, '#d2e5acbf');
      local(ctx, o.x, o.y, 0.48, t * 2, () => {
        ctx.drawImage(Art.symbolTile(o.id, o.level), -40, -40, 80, 80);
      });
    }
    for (const b of s.shots) {
      ctx.save();
      const lift = b.lob ? Math.sin(Math.PI * b.age / b.flight) * Math.min(50, b.flight * 80) : 0;
      if (b.lob) World.shadow(ctx, b.x, b.y + 3, 9 - lift * 0.055, 0.25);
      ctx.translate(b.x, b.y - lift);
      if (!b.lob) CombatArt.trail(ctx, 0, 0, Math.atan2(b.vy, b.vx),
        Math.min(32 + 3 * (b.level - 1), b.age * 360), 5 + (b.level - 1) * .4, b.returning ? '#c9ebd9bf' : '#fff1b6c9');
      ctx.rotate(b.rot);
      const size = (b.lob || b.turnAt ? 44 : 34) + b.level - 1;
      ctx.drawImage(Art.symbolTile(b.id, b.level), -size / 2, -size / 2, size, size);
      ctx.restore();
    }
    for (const h of s.hazards) if (h.kind === 'shot' && h.age >= 0) BossAttacks.draw(ctx, h);
    for (const f of s.fx) {
      if (f.kind === 'tear') continue;
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life * 3.3);
      if (f.kind === 'contact') CombatArt.contact(ctx, f);
      else if (f.kind === 'bossBeat') BossAttacks.drawBeat(ctx, f);
      else if (f.kind === 'release') CombatArt.release(ctx, f);
      else if (f.kind === 'windup') {
        const drawBack = 1 - f.life / 0.11;
        ctx.globalAlpha = Math.min(1, drawBack * 3);
        ctx.translate(s.player.x, s.player.y - 24);
        ctx.rotate(f.angle);
        ctx.translate(24 - drawBack * 8, -3);
        ctx.rotate(-drawBack * 0.65);
        ctx.drawImage(Art.symbolTile(f.weapon, f.level), -17, -17, 34, 34);
      }
      else if (f.kind === 'prize') CombatArt.prize(ctx, f, s.player);
      else if (f.kind === 'cast') {
        const recoil = Math.sin(Math.PI * f.life / 0.42);
        const row = Math.floor(f.slot / 2);
        ctx.translate(s.player.x + f.facing * (28 + recoil * 4 + row * 10), s.player.y - 38 - recoil * 4 + row * 23);
        ctx.rotate(f.facing * (0.14 - recoil * 0.31));
        ctx.drawImage(Art.symbolTile(f.weapon, f.level), -23, -23, 46, 46);
      } else if (f.kind === 'arc') {
        const dx = f.toX - f.x, dy = f.toY - f.y;
        const spark = Math.max(0, Math.min(1, (0.24 - f.life - f.hop * 0.016) / 0.085));
        ctx.beginPath();
        ctx.moveTo(f.x, f.y);
        ctx.lineTo(f.x + dx * 0.44 - dy * 0.08, f.y + dy * 0.44 + dx * 0.08);
        ctx.lineTo(f.x + dx * 0.57 + dy * 0.06, f.y + dy * 0.57 - dx * 0.06);
        ctx.lineTo(f.toX, f.toY);
        ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.stroke();
        ctx.strokeStyle = f.color; ctx.lineWidth = 3; ctx.stroke();
        star(ctx, f.x + dx * spark, f.y + dy * spark, 5, cream, f.color, 1.2);
        if (f.level >= 4) {
          ctx.strokeStyle = cream; ctx.lineWidth = 1.1; ctx.stroke();
          star(ctx, f.toX, f.toY, f.level + 1, f.color, ink, 1);
        }
      } else if (f.kind === 'ring') {
        CombatArt.wave(ctx, f);
      } else {
        ctx.translate(f.x, f.y);
        ctx.rotate(f.angle);
        ctx.scale(f.size, f.size);
        ctx.fillStyle = f.color;
        ctx.fill(paperShape);
      }
      ctx.restore();
    }
    for (const f of s.floaters) {
      ctx.globalAlpha = Math.min(1, f.life * 3);
      const size = f.weight * (1 + 0.30 * (f.life / 0.73) ** 6);
      ctx.drawImage(f.tile, Math.round(f.x - 30 * size), Math.round(f.y - 12 * size), 60 * size, 24 * size);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    // Paper confetti drifts across the field in different depth planes.
    for (let i = 0; i < 24; i++) {
      const x = (((i * 149.75 + Math.sin(t * 0.3 + i) * 9 + t * (2 + (i % 3)) - l * 0.09) % w) + w) % w;
      const y = (((i * 79.7 + Math.cos(t * 0.4 + i) * 7 + t * (1 + (i % 4)) - top * 0.11) % h) + h) % h;
      ctx.save();
      ctx.globalAlpha = 0.38 + (Math.sin(t + i) + 1) * 0.12;
      ctx.translate(x, y);
      ctx.rotate(i + t * 0.19);
      ctx.fillStyle = ['#fff1b5', '#d28565', '#ebc268', '#73a29a'][i % 4];
      ctx.fillRect(-2, -1, 3.8, 1.5);
      ctx.restore();
    }
    S.gpu.draw(t, s.light, (s.lightX - l) / w, (s.lightY - top) / h);
  }
  // 渲染分辨率与固定步长循环。画布按 min(devicePixelRatio,2) 提升清晰度，
  // renderScale 依据帧时间中位数自适应，慢机自动回落。
  function resolution() {
    const dpr = Math.min(devicePixelRatio || 1, 2),
      w = Math.round(logicalWidth * renderScale * dpr),
      h = Math.round(logicalHeight * renderScale * dpr);
    if (S.ctx.canvas.width !== w || S.ctx.canvas.height !== h) {
      S.ctx.canvas.width = w;
      S.ctx.canvas.height = h;
    }
    S.ctx.setTransform(w / logicalWidth, 0, 0, h / logicalHeight, 0, 0);
  }
  function fit() {
    const rect = S.viewport.getBoundingClientRect();
    logicalWidth = rect.width < 550 ? 720 : 980;
    logicalHeight = Math.round(logicalWidth * Math.max(0.36, rect.height / Math.max(1, rect.width)));
    logicalHeight = limit(logicalHeight, 350, 760);
    resolution();
    const s = S.s();
    S.cam.x = limit(s.player.x - logicalWidth * 0.5, 0, W - logicalWidth);
    S.cam.y = limit(s.player.y - logicalHeight * 0.52, 0, H - logicalHeight);
  }
  function adapt(now) {
    const s = S.s();
    if (s.phase !== 'playing' || now < qualityCheck || frameTimes.length < 60) return;
    qualityCheck = now + S.T.quality.checkDelay;
    const windowed = frameTimes.slice(-60).sort((a, b) => a - b);
    const median = windowed[30];
    if (median > S.T.quality.dropThreshold && renderScale > S.T.quality.minScale + 0.01) {
      renderScale = Math.max(S.T.quality.minScale, renderScale - S.T.quality.dropStep);
      resolution();
    } else if (median < S.T.quality.raiseThreshold && renderScale < 1 && s.enemies.length < S.T.quality.calmEnemies) {
      renderScale = Math.min(1, renderScale + S.T.quality.raiseStep);
      resolution();
      qualityCheck = now + S.T.quality.raiseDelay;
    }
  }
  function loop(now) {
    const delta = previous ? (now - previous) / 1000 : 1 / 60;
    previous = now;
    frameTimes.push(delta * 1000);
    if (frameTimes.length > 180) frameTimes.shift();
    const start = performance.now();
    adapt(now);
    const s = S.s();
    if (s.phase === 'playing' || s.phase === 'ready') {
      acc += Math.min(delta, S.T.quality.maxFrameDelta);
      let steps = 0;
      while (acc >= 1 / 60 && steps++ < S.T.quality.maxSteps) {
        if (s.stopFrames > 0 && s.phase === 'playing') s.stopFrames--;
        else {
          S.tick();
          S.step(1 / 60);
        }
        acc -= 1 / 60;
      }
      render(S.clock());
    }
    frameCost.push(performance.now() - start);
    if (frameCost.length > 180) frameCost.shift();
    requestAnimationFrame(loop);
  }
  function stats() {
    const s = S.s();
    return {
      backend: S.gpu.name,
      backingWidth: S.ctx.canvas.width,
      backingHeight: S.ctx.canvas.height,
      renderScale,
      enemies: s.enemies.length,
    };
  }
  return { init, kickCamera, hitStop, pulseAt, render, resolution, fit, adapt, loop, stats, dropAcc, size: () => ({ w: logicalWidth, h: logicalHeight }) };
})();
