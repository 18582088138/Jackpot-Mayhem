'use strict';
window.RewardUI = (() => {
  const node = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  function icon(id, level = 1) {
    const canvas = node('canvas');
    canvas.width = canvas.height = 80;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.getContext('2d').drawImage(Art.symbolTile(id, level), 0, 0, 80, 80);
    return canvas;
  }
  const pending = s => s.rewardStrategy?.pending.length ?? 0;
  const seconds = n => Math.max(0, Math.ceil(n)) + ' 秒';
  function items(state) {
    const system = state.rewardStrategy;
    const primary = system?.primary ?? Catalog.characters[Catalog.active.character].weapon;
    const weapon = Object.entries(state.weapons).map(([id, level]) => ({
      id, level, name: Catalog.weapons[id].name, primary: id === primary, buff: false,
      remaining: system?.weaponTimers[id] ?? 0, multiplier: system?.weaponMultipliers[id] ?? 1,
    }));
    const buffs = Object.entries(system?.buffs ?? {}).map(([id, info]) => ({
      ...info, id: 'buff:' + id, name: SlotOdds.buffs[id].name, buff: true,
    }));
    return [...weapon, ...buffs];
  }
  function renderEquipment(host, state, onRemove) {
    const list = items(state), compact = !onRemove;
    const signature = JSON.stringify(list.map(i => [i.id, i.level, i.primary, i.multiplier]));
    if (host.dataset.items !== signature) {
      host.dataset.items = signature;
      host.replaceChildren();
      const weapons = node('div', undefined, compact ? 'held-icons' : 'weapon-rack');
      weapons.setAttribute('aria-label', '已装备武器');
      const buffs = node('div', undefined, compact ? 'held-icons buff-icons' : 'rack-buffs');
      buffs.setAttribute('aria-label', '本局增益');
      for (const item of list) {
        const slot = node('div', undefined, 'equipment-slot');
        slot.dataset.equipment = item.id;
        slot.append(icon(item.id, item.level));
        if (!compact) slot.append(node('b', item.name));
        slot.append(node('span', 'Lv.' + item.level + (item.multiplier > 1 ? ' ×1.5' : ''), 'equipment-level'), node('small'));
        if (!compact && !item.buff && !item.primary) {
          const remove = node('button', '卸下');
          remove.type = 'button';
          remove.dataset.removeWeapon = item.id;
          remove.setAttribute('aria-label', '卸下' + item.name);
          remove.onclick = () => onRemove(item.id);
          slot.append(remove);
        }
        (item.buff ? buffs : weapons).append(slot);
      }
      if (!compact) {
        for (let i = Object.keys(state.weapons).length; i < RewardStrategy.maxWeapons; i++) {
          weapons.append(node('div', '空位', 'equipment-slot vacant'));
        }
      }
      host.append(weapons, buffs);
    }
    list.forEach(item => {
      const slot = host.querySelector('[data-equipment="' + item.id + '"]');
      const time = item.primary ? '主武器' : seconds(item.remaining);
      const small = slot.querySelector('small');
      if (small.textContent !== time) small.textContent = time;
      slot.title = item.name + ' Lv.' + item.level + ' · ' + time + (item.multiplier > 1 ? ' · 效果 +50%' : '');
      slot.setAttribute('aria-label', slot.title);
    });
  }
  function renderChoice(host, state, choose) {
    const offer = RewardStrategy.offer(state);
    if (!offer) return;
    const title = node('h2', '选择武器');
    const count = node('p', '待选宝箱 ' + pending(state) + ' 个 · 选牌期间计时暂停', 'choice-count');
    const cards = node('div', undefined, 'reward-cards');
    const exchange = node('div', undefined, 'reward-exchange');
    host.replaceChildren(title, count, cards, exchange);
    for (const id of offer.choices) {
      const base = Catalog.weapons[id], old = state.weapons[id] ?? 0;
      const level = Math.min(Progression.maxLevel, old + 1);
      const primary = id === state.rewardStrategy.primary;
      const card = node('button', undefined, 'reward-card');
      card.type = 'button'; card.dataset.choice = id;
      const change = old ? 'Lv.' + old + ' → Lv.' + level : '新武器 · Lv.1';
      card.append(icon(id, level), node('strong', base.name), node('span', change),
        node('small', base.description), node('b', primary ? '主武器 · 永久' : '领取后 ' + seconds(RewardStrategy.weaponSeconds(level))));
      if (offer.multiplier > 1) card.append(node('b', '本次武器伤害 +50%'));
      card.onclick = () => {
        if (old || Object.keys(state.weapons).length < RewardStrategy.maxWeapons) return choose(id);
        for (const button of cards.children) button.setAttribute('aria-pressed', String(button === card));
        const label = node('p', '选择一件副武器替换为「' + base.name + '」。');
        const replacements = node('div', undefined, 'replacement-list');
        for (const [held, heldLevel] of Object.entries(state.weapons)) {
          if (held === state.rewardStrategy.primary) continue;
          const replace = node('button', Catalog.weapons[held].name + ' Lv.' + heldLevel);
          replace.type = 'button'; replace.dataset.replace = held;
          replace.onclick = () => choose(id, held);
          replacements.append(replace);
        }
        exchange.replaceChildren(label, replacements);
        replacements.firstElementChild?.focus({preventScroll:true});
      };
      cards.append(card);
    }
    cards.firstElementChild?.focus({preventScroll:true});
  }
  return { pending, renderEquipment, renderChoice };
})();
