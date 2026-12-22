'use strict';
window.CombatArt = (() => {
  const { ink, cream, oval, star, local, path } = Art;
  const spark = new Path2D('M-15 0 -4 -2 -7 -9 0 -4 4 -12 4 -3 21 -1 7 2 10 8 2 4 -3 10 -3 3 Z');
  const pierce = new Path2D('M-19 1 -4 -2 -9 -9 0 -4 8 -11 4 -3 29 -2 5 2 10 9 1 4 -5 11 -4 3Z');
  const scrape = new Path2D('M-15 9Q4 2 15 -12Q9 5 -15 9ZM-6 11Q9 6 20 -3Q13 8 -6 11Z');
  const bolt = new Path2D('M-16 -2 -3 -5 -6 -11 3 -5 15 -9 7 -2 18 1 1 4 5 11 -3 5 -15 8 -8 2Z');
  const stamps = { projectile: pierce, return: scrape, recall: scrape, chain: bolt };
  const streak = new Path2D('M0 -2 Q-12 -5 -34 0 Q-16 0 0 3 Z');
  const halves = [new Path2D('M-110 -140H70L-53 45H-110Z'), new Path2D('M70 -140H110V45H-53Z')];
  function tear(c, f) {
    const t = 1 - f.life / f.duration, split = 1 - (1 - t) ** 3;
    c.save();
    c.globalAlpha = (1 - t) ** 1.35;
    c.translate(f.x + f.dx * split * 8, f.y + f.dy * split * 8);
    const scale = f.boss ? 1.38 : 0.8;
    c.scale(scale, scale);
    for (let i = 0; i < 2; i++) {
      const side = i * 2 - 1;
      c.save();
      c.translate(side * split * 15, (side * 5 - 5) * split);
      c.rotate(side * split * 0.18);
      c.clip(halves[i]);
      Art.actor(c, f.skin, 0, 0, 1, f.pose, f.face, 0.8 * (1 - t) ** 2);
      c.restore();
    }
    c.restore();
  }
  function contact(c, f) {
    const left = f.life / f.duration;
    c.globalAlpha = Math.min(1, left * 2.5);
    c.translate(f.x, f.y);
    c.rotate(f.angle);
    const size = f.size * (0.7 + 0.45 * left);
    c.scale(size, size);
    const mark = stamps[f.style] || spark;
    if (f.style === 'orbit' || f.style === 'nova') {
      const r = 8 + 12 * (1 - left);
      oval(c, 0, 0, r * 0.52, r, null, f.color, 2 * left + 0.5);
    }
    c.fillStyle = f.color;
    c.strokeStyle = ink;
    c.lineWidth = 1.25;
    c.stroke(mark);
    c.fill(mark);
    c.scale(0.64, 0.58);
    c.fillStyle = '#fff9df';
    c.fill(mark);
  }
  function trail(c, x, y, angle, length, width, color) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(length / 34, width / 5);
    c.fillStyle = color;
    c.fill(streak);
    c.restore();
  }
  // A tapered arc leaves the silhouette at its centre legible.
  function ribbon(c, radius, a, b, width, color) {
    c.beginPath();
    c.arc(0, 0, radius, a, b, b < a);
    for (let i = 10; i >= 0; i--) {
      const t = i / 10, angle = a + (b - a) * t;
      const r = radius - Math.sin(t * Math.PI) * width;
      c.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function release(c, f) {
    const left = Math.min(1, f.life / 0.13);
    c.globalAlpha = left;
    c.translate(f.x, f.y);
    c.rotate(f.angle);
    const r = 18 + (1 - left) * 13;
    ribbon(c, r, -1.12, 1.0, f.style === 'blast' ? 6 : 3, '#ffedac');
    const reach = f.style === 'return' ? 33 : 26;
    trail(c, reach + 7 * (1 - left), 0, 0, 15, 3.8, '#fff7d8');
  }
  function wave(c, f) {
    const left = Math.min(1, f.life / 0.32);
    const nova = f.style === 'nova', r = f.r * (1 - 0.82 * left ** 3);
    c.globalAlpha = Math.min(1, left * 1.7);
    oval(c, f.x, f.y, r, r * 0.85, null, f.color, left * (nova ? 7 : 5) + 1);
    oval(c, f.x, f.y, r * 0.96, r * 0.81, null, cream, 1 + 1.5 * left);
    if (nova || f.level >= 3) {
      oval(c, f.x, f.y, r * 0.75, r * 0.64, null, f.color, f.level >= 5 ? 3 : 1.8);
    }
    if (!nova) {
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + 0.23;
        trail(c, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.85,
          a, (8 + f.r * 0.16) * left, 4 * left, cream);
      }
    }
  }
  function hurt(c, p) {
    c.save();
    c.translate(p.x, p.y - 24);
    c.rotate(p.hurtAngle);
    const life = p.hurtFlash / 0.26, radius = 37 + (1 - life) * 12;
    c.globalAlpha = life;
    ribbon(c, radius, -0.90, 0.90, 7, '#a33930');
    ribbon(c, radius - 1, -0.79, 0.79, 3, '#ffd0a6');
    c.restore();
  }
  function beacon(c, d, t) {
    const pulse = (1 + Math.sin(t * 4 + d.phase)) / 2;
    c.save();
    c.translate(d.x, d.y);
    const beam = c.createLinearGradient(0, -65, 0, 0);
    beam.addColorStop(0, '#ffe69400');
    beam.addColorStop(1, '#fff2b9aa');
    path(c, 'M-4 0 -13 -65 13 -65 4 0Z', beam, null);
    oval(c, 0, -1, 17 + pulse * 5, 6 + pulse * 2, null, '#fff0ac', 1.8);
    local(c, 0, -17 - pulse * 3, 0.98, 0, () => BossArt.relic(c, d.extra));
    c.restore();
  }
  function prize(c, f, p) {
    const age = f.duration - f.life;
    c.globalAlpha = Math.min(1, f.life / 0.22);
    const x = p.x, y = p.y - 68 - 27 * (1 - Math.exp(-7 * age));
    local(c, x, y, 1 + Math.sin(Math.min(1, age * 4) * Math.PI) * 0.22, 0, () => {
      oval(c, 0, 0, 18, 18, '#343c36', '#f6cd79', 1.6);
      if (f.relic) BossArt.relic(c, f.relic);
      else star(c, 0, 0, 12, '#f8cc69', cream, 1.5, 5);
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + 0.4;
        const r = 22 + Math.min(1, age * 3) * 7;
        star(c, Math.cos(a) * r, Math.sin(a) * r, 2.8, cream, ink, 0.8);
      }
    });
  }
  return { contact, trail, release, wave, tear, hurt, beacon, prize };
})();
