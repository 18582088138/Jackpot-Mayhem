'use strict';
// Runtime contract for the official course. Game.storyPrompt() returns text or '';
// Game.storyAction() performs the nearby action once and returns a boolean.
// story.venues[id] holds { batch, status, reward, claimed }; batch is 0..3.
// status: unvisited, waves, boss, pending, cleared. Rewards are 'seven' or 'chest'.
// story.pursuers contains the actual enemy objects, each with venueId, area and waitingAt.
// story.patrols keeps the plaza minibosses, including patrols announced while indoors.
// Game.on('hud') refreshes route state. World.setStoryArea takes an area id, or null for a test course.
window.StoryRun = (() => {
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const gates = () => Object.values(StoryPark.venues);
  const near = (player, anchor) => distance(player, anchor) <= 76;

  function create() {
    const prizes = ['seven', 'seven', 'seven', 'chest', 'chest'];
    for (let i = prizes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [prizes[i], prizes[j]] = [prizes[j], prizes[i]];
    }
    const venues = {}, rooms = {};
    for (const v of gates()) {
      venues[v.id] = { status: 'unvisited', batch: 0, reward: prizes.pop(), claimed: false };
    }
    for (const id of ['plaza', ...Object.keys(venues), 'finale']) {
      rooms[id] = { enemies: [], drops: [], hazards: [] };
    }
    return { area: 'plaza', sevens: 0, venues, rooms, pursuers: [], patrols: [], nextElite: 25 };
  }

  function nearby(s) {
    if (s.phase !== 'playing') return null;
    const { area, sevens } = s.story;
    if (area === 'finale') return null;
    if (area !== 'plaza') return near(s.player, StoryPark.exit) ? { to: 'plaza', text: '出馆 · 返回广场' } : null;
    if (sevens === 3 && near(s.player, StoryPark.lever)) return { to: 'finale', text: '启动头奖谢幕' };
    const gate = gates().find(v => near(s.player, v.door));
    return gate ? { to: gate.id, text: '入馆 · ' + gate.name } : null;
  }

  function changeRoom(s, next, arrival, api) {
    const story = s.story;
    Object.assign(story.rooms[story.area], { enemies: s.enemies, drops: s.drops, hazards: s.hazards });
    story.area = next;
    World.setStoryArea(next);
    Object.assign(s, story.rooms[next], {
      shots: [], fx: [], floaters: [], ghosts: [], bossImpact: null, light: 0, shake: 0, stopFrames: 0,
    });
    for (const item of s.souvenirs) item.focus = null;
    Object.assign(s.player, { x: arrival.x, y: arrival.y, dash: 0, dashBuffer: 0, slow: false,
      flinchX: 0, flinchY: 0, invul: Math.max(.6, s.player.invul) });
    World.confine(s.player, 9);
    api.fit();
  }

  function nextCast(s, v, api) {
    const room = s.story.venues[v.id];
    const i = room.batch, zone = v.zones[i];
    if (i === StoryPark.batchSizes.length) {
      room.status = 'boss';
      const { x, y } = StoryPark.bossSpot;
      StoryCombat.decorate(s, api.makeEnemy(v.boss, x, y), 'boss', v.id);
      Sound.play('boss');
      api.notify('toast', '谢幕铃 · ' + Catalog.enemies[v.boss].name + '登场');
      return;
    }
    room.status = 'waves';
    for (let j = 0; j < StoryPark.batchSizes[i]; j++) {
      const lane = j % 3, rank = Math.floor(j / 3);
      const a = (lane + i / 3) * 2 * Math.PI / 3;
      const depth = 75 + 20 * (rank % 3), side = (Math.floor(rank / 3) - 1) * 34;
      const x = zone.x + Math.cos(a) * depth - Math.sin(a) * side;
      const y = zone.y + Math.sin(a) * depth + Math.cos(a) * side;
      const mob = v.mobs[(lane + i) % v.mobs.length];
      const e = api.makeEnemy(mob.base, x, y);
      StoryCombat.decorate(s, e, j === 0 ? 'elite' : 'mob', v.id);
      e.skin = mob.skin;
      e.batch = i;
      e.entryDelay = .5 + (rank % 3) * .2;
    }
    api.notify('toast', zone.name + ' · 第 ' + (i + 1) + ' 批夜班怪客');
  }

  // A waiting pursuer stays in the plaza room. Its body and combat stats are the
  // same objects after the door opens; a second venue can add another pursuer.
  function waitOutside(s, gate, next) {
    const waiting = s.story.pursuers.filter(e => !e.dead && e.area === 'plaza');
    waiting.forEach((e, i) => {
      e.waitingAt = next;
      if (distance(e, gate) > 80) {
        e.x = gate.x + (i - (waiting.length - 1) / 2) * 50;
        e.y = gate.y + 48;
      }
      World.confine(e, e.r * .48);
      resetTravel(e);
    });
    if (waiting.length) {
      s.hazards = s.hazards.filter(h => !waiting.includes(h.owner));
      Sound.play('pursuerWait');
    }
  }

  function resetTravel(e) {
    Object.assign(e, { run: null, nextBank: false, wind: 0, charge: 0, followThrough: 0,
      kx: 0, ky: 0, trail: [], special: Math.max(1, e.special) });
  }

  function stall(s, e) {
    resetTravel(e);
    e.hp = 0;
    e.rewindUntil = s.time + 3;
    s.hazards = s.hazards.filter(h => h.owner !== e);
    Sound.playAt('ratchet', e.x, e.y, s.player, .72);
  }

  function rewinding(s, e) {
    if (!e.rewindUntil) return false;
    if (s.time < e.rewindUntil) return true;
    e.rewindUntil = 0;
    e.hp = e.maxHp;
    e.special = 1.2;
    Sound.playAt('ratchet', e.x, e.y, s.player, 1.24);
    return false;
  }

  function action(s, api) {
    const target = nearby(s);
    if (!target) return false;
    const { story } = s, previous = story.area, next = target.to;
    if (previous === 'plaza') {
      const v = StoryPark.venues[next];
      waitOutside(s, v ? v.door : StoryPark.lever, next);
      const room = story.venues[next];
      const arrival = room?.batch > 0 ? v.zones[Math.min(room.batch - 1, v.zones.length - 1)] :
        { x: StoryPark.exit.x, y: StoryPark.exit.y - 42 };
      changeRoom(s, next, arrival, api);
      if (next === 'finale') {
        const { x, y } = StoryPark.bossSpot;
        const e = api.makeEnemy('bossTent', x, y);
        Object.assign(e, { type: 'encore', name: '头奖报幕机 · 安可先生', maxHp: e.maxHp * 2 });
        e.hp = e.maxHp;
        StoryCombat.decorate(s, e, 'final');
        Sound.play('finaleLever');
        api.notify('toast', '幸运 777 · 安可先生登台');
      } else {
        Sound.play('venueDoor');
        if (room.status === 'unvisited') nextCast(s, v, api);
      }
    } else {
      const { door } = StoryPark.venues[previous];
      const escort = story.pursuers.find(e => !e.dead && e.area === previous);
      if (escort) {
        s.enemies = s.enemies.filter(e => e !== escort);
        s.hazards = s.hazards.filter(h => h.owner !== escort);
      }
      changeRoom(s, 'plaza', { x: door.x, y: door.y + 32 }, api);
      for (const e of story.pursuers) e.waitingAt = null;
      if (escort) {
        // Transform the actual offset from the interior gate into plaza coordinates.
        escort.x = door.x + escort.x - StoryPark.exit.x;
        escort.y = door.y + escort.y - StoryPark.exit.y;
        World.confine(escort, escort.r * .48);
        escort.area = 'plaza';
        resetTravel(escort);
        s.enemies.push(escort);
      }
      Sound.play('venueDoor');
    }
    api.notify('hud');
    return true;
  }

  function tick(s, api) {
    const { story } = s;
    while (s.bossIndex < s.encounters.length && s.time >= s.encounters[s.bossIndex].at) {
      const slot = s.encounters[s.bossIndex], gate = gates()[s.bossIndex % gates().length];
      const plaza = story.area === 'plaza' ? s.enemies : story.rooms.plaza.enemies;
      const e = api.makeEnemy(slot.type, gate.door.x, gate.door.y + 60, plaza);
      StoryCombat.decorate(s, e, 'mini');
      story.patrols.push(e);
      s.bossIndex++;
      api.notify('toast', '广场巡场 · ' + Catalog.enemies[e.type].name + '抵达' + gate.name + '门外');
      Sound.play('boss');
    }
    if (story.area === 'plaza' && s.time >= story.nextElite) {
      const gate = gates()[Math.floor(Math.random() * gates().length)];
      StoryCombat.decorate(s, api.makeEnemy('chip', gate.door.x, gate.door.y + 54), 'elite');
      story.nextElite = s.time + 45;
    }
    const room = story.venues[story.area];
    if (room?.status === 'waves' && !s.enemies.some(e => !e.dead && e.batch === room.batch)) {
      room.batch++;
      nextCast(s, StoryPark.venues[story.area], api);
    }
  }

  function defeated(s, e, api) {
    if (!e.boss) return false;
    s.bossCount++;
    if (e.grade === 'boss') {
      const v = StoryPark.venues[e.venueId], room = s.story.venues[v.id];
      if (room.status === 'boss') {
        room.status = 'pending';
        room.fall = { x: e.x, y: e.y };
        api.drop(room.reward, e.x, e.y, v.id);
        Sound.play('venueClear');
        api.notify('toast', (v.curtain || Catalog.enemies[e.type].name + '谢幕') +
          (room.reward === 'seven' ? ' · 幸运 7 待领取' : ' · 行李房宝箱待领取'));
      }
    } else if (e.grade === 'final') {
      api.finish(true);
    } else if (e.grade === 'mini') {
      api.drop('relic', e.x, e.y, e.type);
      for (let i = 0; i < 5; i++) api.drop('coin', e.x + (i - 2) * 9, e.y);
    }
    return true;
  }

  function collect(s, d, api) {
    const v = StoryPark.venues[d.extra], room = s.story.venues[d.extra];
    if (!room || room.claimed || room.status !== 'pending' || d.type !== room.reward) return;
    room.status = 'cleared';
    room.claimed = true;
    if (d.type === 'chest') {
      api.pickup({ type: 'relic', extra: v.boss, x: d.x, y: d.y });
      for (let i = 0; i < 5; i++) api.pickup({ type: 'coin', x: d.x, y: d.y });
      return;
    }
    s.story.sevens++;
    const e = api.makeEnemy(v.boss, room.fall.x, room.fall.y);
    e.maxHp *= 2;
    e.hp = e.maxHp;
    // The chase AI further accelerates on straights and swings wide when close.
    e.speed *= 1.2;
    e.entryDelay = .9;
    StoryCombat.decorate(s, e, 'pursuer', v.id);
    e.area = v.id;
    e.waitingAt = null;
    s.story.pursuers.push(e);
    Sound.play('luckySeven');
    const perk = ['下排开启', '中排开启', '中奖效果 +50%，中央摇杆已解锁'][s.story.sevens - 1];
    api.notify('toast', '幸运 7 × ' + s.story.sevens + ' · ' + perk + ' · 普通怪掉币率 ' +
      Math.round(RewardStrategy.coinChance(s) * 100) + '% · ' + v.pursuerName + '开始追逐');
  }
  return { create, action, prompt: s => nearby(s)?.text || '', tick, defeated, collect, stall, rewinding };
})();
