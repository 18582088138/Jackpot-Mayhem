// Run directly with node. Simulate the actual attack and collision clocks on an
// unobstructed stage so each route can be checked at normal walking speed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const runtime = { Sound: { playAt() {} }, World: { confine() {} } };
runtime.window = runtime;
for (const file of ['data/catalog.js', 'data/story-park.js', 'src/boss-attacks.js', 'src/story-combat.js']) {
  runInNewContext(readFileSync(new URL('../' + file, import.meta.url), 'utf8'), runtime, {filename: file});
}
const { StoryPark, StoryCombat, BossAttacks, Catalog } = runtime;
const dt = 1 / 60;
const venues = Object.keys(StoryPark.venues);
const state = () => ({
  enemies: [], hazards: [], fx: [], time: 0, story: { venues: {}, pursuers: [] },
  player: { x: 170, y: 0, lastX: 1, lastY: 0, speed: Catalog.characters[Catalog.active.character].speed },
});
function spawn(s, type, grade, venue) {
  const base = Catalog.enemies[type];
  const e = { ...base, type, id: s.enemies.length, x: 0, y: 0, atk: 0, stun: 0, wind: 0, release: 0,
    kx: 0, ky: 0, phase: 0, r: base.radius, maxHp: base.hp, boss: !!base.relic, skillDamage: base.damage };
  if (grade === 'pursuer') e.speed *= 2.1;
  s.enemies.push(e);
  return StoryCombat.decorate(s, e, grade, venue);
}
function tick(s, e, hurt) {
  s.time += dt;
  assert.ok(StoryCombat.step(s, e, dt, hurt));
  for (const h of s.hazards) {
    assert.equal(h.owner, e);
    h.done = !BossAttacks.advance(s, h, dt, hurt, () => assert.fail('Unexpected summon'), 100);
  }
  s.hazards = s.hazards.filter(h => !h.done);
  assert.ok(Number.isFinite(e.x + e.y + e.hp));
}
for (const venue of venues) {
  for (const walk of [false, true]) {
    const s = state(), e = spawn(s, venue, 'pursuer', venue);
    const hits = [];
    let castTime;
    for (let i = 0; i < 300; i++) {
      if (walk && castTime) s.player.y += s.player.speed * dt;
      tick(s, e, (damage, source) => {
        assert.ok(Number.isFinite(damage) && damage > 0);
        assert.ok(source === e || source.owner === e);
        hits.push(s.time);
      });
      if (!castTime && s.hazards.length) {
        castTime = s.time;
        assert.ok(s.hazards.every(h => h.age < 0));
        e.special = 100;
      }
    }
    assert.ok(castTime, venue + ' never attacked');
    if (walk) assert.deepEqual(hits, [], venue + ' cannot be sidestepped at ordinary speed');
    else {
      assert.ok(hits.length > 0, venue + ' never hit the stationary hero');
      assert.ok(hits[0] - castTime >= .64, venue + ' hit during windup');
    }
  }
}

{
  const s = state(), e = spawn(s, 'film', 'pursuer', 'film');
  for (let i = 0; i < 77; i++) {
    s.player.y += 1;
    tick(s, e, assert.fail);
  }
  while (!s.hazards.length) tick(s, e, assert.fail);
  const frames = Array.from(s.hazards).sort((a, b) => a.delay - b.delay);
  assert.ok(frames.length >= 4 && frames.every(h => h.mark === 'frame'));
  assert.ok(frames.every((h, i) => !i || frames[i - 1].y > h.y), 'Reverse actual captures');
}

{
  const s = state();
  for (const v of Object.values(StoryPark.venues)) {
    for (const mob of v.mobs) {
      const e = spawn(s, mob.base, 'mob', v.id);
      assert.equal(e.skin, mob.skin);
      s.player.x = 50;
      e.special = 0;
      tick(s, e, assert.fail);
      assert.ok(e.x !== 0 || e.y !== 0 || s.hazards.length > 0, 'Missing movement or skill for ' + mob.skin);
      s.hazards = [];
    }
  }
  const leader = spawn(s, 'chip', 'elite');
  const crew = Array.from({length: 6}, () => spawn(s, 'chip', 'mob'));
  leader.commandIn = 0;
  tick(s, leader, assert.fail);
  assert.equal(s.hazards.filter(h => h.mark === 'knock').length, 2);
  assert.deepEqual(crew.map(n => n.formation.side).sort(), [-1,-1,-1,1,1,1]);
}

// Both paper walls must have a physically traversable hole and distinct warning
// positions. Try the marked route and the centre of the printed paper itself.
for (const throughHoles of [false, true]) {
  const s = state(), e = spawn(s, 'bossTent', 'final');
  e.special = 0;
  tick(s, e, assert.fail);
  assert.equal(s.hazards.length, 4);
  const [first, second] = [0, 2].map(i => ({
    x: s.hazards[i].x, gap: (s.hazards[i].y + s.hazards[i].length + s.hazards[i + 1].y) / 2,
  }));
  assert.notEqual(first.x, second.x);
  e.special = 99;
  let hits = 0;
  for (let i = 0; i < 294; i++) {
    const target = throughHoles ? (s.time < 2.29 ? first.gap : second.gap) : 165;
    s.player.y += Math.sign(target - s.player.y) * Math.min(Math.abs(target - s.player.y), s.player.speed * dt);
    tick(s, e, () => hits++);
  }
  assert.equal(hits, throughHoles ? 0 : 2);
}
// Every possible set of winning venues. Deliberately claim them in reverse
// catalog order and apply lethal damage on each tick to stress the act gates.
let routes = 0;
for (let a = 0; a < 3; a++) for (let b = a + 1; b < 4; b++) for (let c = b + 1; c < 5; c++) {
  const s = state(), order = [venues[c], venues[b], venues[a]];
  s.story.venues = Object.fromEntries(venues.map(id => [id, {claimed: true, reward: order.includes(id) ? 'seven' : 'chest'}]));
  s.story.pursuers = order.map(venueId => ({venueId}));
  const e = spawn(s, 'bossTent', 'final');
  const seen = [];
  let tickets = false, wave = false;
  for (let i = 0; i < 2400 && e.hp > 0; i++) {
    e.hp = e.encoreFloor;
    tick(s, e, damage => assert.ok(damage > 0));
    tickets ||= s.hazards.some(h => h.mark === 'ticket');
    wave ||= s.hazards.some(h => h.mark === 'wave' && h.age >= 0);
    if (e.showVenue && seen.at(-1) !== e.showVenue) seen.push(e.showVenue);
  }
  assert.deepEqual(seen, order);
  assert.ok(e.hp === 0 && e.act === 3 && BossAttacks.exposed(e) && tickets && wave);
  routes++;
}
console.log('Story combat passed: 15 themed mobs, elite ranks, five pursuer hits and walking escapes, reverse exposure, both ticket gaps, ' + routes + ' real prize combinations through Encore.');
