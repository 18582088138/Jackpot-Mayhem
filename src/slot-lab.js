'use strict';
(() => {
  const get = id => document.getElementById('lab-' + id);
  const character = Catalog.characters[Catalog.active.character];
  const params = new URLSearchParams(location.hash.slice(1));
  let mode = params.get('mode') === 'test' ? 'test' : 'story';
  const sessions = {};
  const weights = [];
  let animation = null, soundStarted = false;
  let configMessage = '';

  function newRole(which, sevens = 0) {
    return {
      phase: 'playing', story: which === 'story' ? { sevens } : null,
      coins: 100, spins: 0, level: 1, xp: 0, need: 5,
      weapons: { [character.weapon]: 1 }, cooldowns: {},
      player: { hp: character.health, maxHp: character.health, tempHp: 0, power: 1,
        speed: character.speed, haste: 1, attackRange: 0, bonus: { armor: 0 } },
    };
  }
  for (const which of ['story', 'test']) {
    sessions[which] = { role: newRole(which), config: SlotOdds.load(which), tier: 'auto', last: null };
  }
  const initialSevens = Number(params.get('sevens'));
  if (mode === 'story' && Number.isInteger(initialSevens) && initialSevens >= 0 && initialSevens <= 3) {
    sessions.story.role.story.sevens = initialSevens;
  }
  if (params.has('config')) {
    try {
      const imported = JSON.parse(params.get('config'));
      if (SlotOdds.validate(imported)) throw Error();
      sessions[mode].config = imported;
      configMessage = '已载入图鉴草稿，本次试摇直接使用。';
    } catch {
      configMessage = '链接中的草稿无效，已载入当前游戏赔率。';
    }
  }

  function addWeights(group, definitions) {
    for (const [key, definition] of definitions) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'number';
      input.required = true;
      input.min = 0;
      input.step = 'any';
      input.dataset.group = group;
      input.dataset.key = key;
      input.setAttribute('aria-label', definition.name + '权重');
      const name = document.createElement('span');
      name.textContent = definition.name;
      label.append(name, input);
      get(group).append(label);
      weights.push(input);
    }
  }
  addWeights('weapons', Object.entries(Catalog.weapons).sort(([, a], [, b]) => a.number - b.number));
  addWeights('buffs', Object.entries(SlotOdds.buffs));
  const rateFields = [...get('rates').querySelectorAll('[data-rate]')];
  const session = () => sessions[mode];
  const sevens = () => session().role.story?.sevens ?? 0;
  const isPreview = () => session().tier !== 'auto';

  function syncOdds() {
    const config = session().config;
    for (const input of rateFields) input.value = Number.isFinite(config.rates[input.dataset.rate]) ? config.rates[input.dataset.rate] : '';
    for (const input of weights) {
      const value = config[input.dataset.group][input.dataset.key];
      input.value = Number.isFinite(value) ? value : '';
    }
  }
  function syncRole() {
    const { role } = session(), p = role.player;
    get('wallet').value = role.coins;
    get('cost').max = Math.max(99999, StoryJackpot.cost(role));
    get('cost').value = StoryJackpot.cost(role);
    get('level').textContent = 'Lv.' + role.level + ' · 经验 ' + role.xp + ' / ' + role.need;
    get('xp').max = role.need;
    get('xp').value = role.xp;
    get('health').textContent = p.hp + ' / ' + p.maxHp + ' · 临时生命 ' + p.tempHp;
    get('loadout').textContent = Object.entries(role.weapons).map(([id, level]) => Catalog.weapons[id].name + ' Lv.' + level).join('、');
    get('stats').textContent = '攻击 ×' + Number(p.power.toFixed(2)) + ' · 攻速 ×' + Number(p.haste.toFixed(2)) +
      ' · 范围 +' + p.attackRange + ' · 移速 ' + p.speed + ' · 减伤 ' + p.bonus.armor;
  }
  function integerField(input) {
    const value = input.valueAsNumber;
    return Number.isSafeInteger(value) && value >= Number(input.min) && value <= Number(input.max);
  }
  function controls() {
    const pending = Boolean(animation);
    const draftError = SlotOdds.validate(session().config);
    const wallet = get('wallet'), cost = get('cost');
    const wagerError = !integerField(wallet) || !integerField(cost) ? '请在输入范围内填写整数金币和费用。'
      : wallet.valueAsNumber < cost.valueAsNumber ? '金币不足，可直接增加试机钱包余额。' : '';
    get('wager-status').hidden = pending || !wagerError;
    get('wager-status').textContent = wagerError;
    const total = Object.values(session().config.rates).reduce((sum, rate) => sum + rate, 0);
    get('rate-total').textContent = '当前合计 ' + (Number.isFinite(total) ? Number(total.toFixed(4)) + '%' : '—');
    get('spin').disabled = pending || Boolean(draftError || wagerError);
    get('spin').title = draftError || wagerError || '点击拉杆或按 B 试摇';
    get('spin').setAttribute('aria-busy', String(pending));
    get('mode').disabled = pending;
    get('sevens').disabled = pending || mode === 'test';
    get('tier').disabled = pending;
    wallet.disabled = pending;
    cost.disabled = pending || mode === 'test';
    for (const field of [...rateFields, ...weights]) field.disabled = pending;
    get('apply').disabled = pending || Boolean(draftError);
    get('apply').textContent = '应用赔率到' + (mode === 'story' ? '正式局' : '三分钟测试局');
    get('default').disabled = get('reset').disabled = pending;
    get('config-status').textContent = draftError || configMessage || '当前赔率用于本次试机。';
  }
  function syncTier() {
    const lines = SlotOdds.enabledLines(sevens()).length;
    for (const option of get('tier').options) option.disabled = option.value !== 'auto' && Number(option.value) > lines;
    if (isPreview() && Number(session().tier) > lines) session().tier = 'auto';
    get('tier').value = session().tier;
  }
  function showResult() {
    const { last } = session();
    const result = last?.result;
    get('cabinet').classList.remove('turning');
    get('cabinet').dataset.wins = result?.winningLines.length ?? 0;
    StoryUI.drawBoard(get('board'), sevens(), result);
    get('crown').textContent = result ? StoryUI.ranks[result.winningLines.length] : '等待投币';
    get('summary').textContent = result ? (last.preview ? '指定预览' : '按赔率随机') + ' · 投入 ' + result.cost + ' 币 · ' +
      StoryUI.lineSummary(result.sevens, result) + (last.heartsDemo ? '。全空草稿使用红心演示此档。' : '')
      : StoryUI.lineSummary(sevens()) + '。';
    const list = get('results');
    list.replaceChildren();
    if (!result) {
      const item = document.createElement('li');
      item.textContent = '摇奖后查看逐线奖励。';
      list.append(item);
      return;
    }
    for (const line of result.activeLines) {
      const item = document.createElement('li');
      const reward = result.rewards.find(entry => entry.lineId === line);
      const title = document.createElement('b');
      title.textContent = StoryUI.payNames[line] + ' · ' + (reward?.name ?? '未中');
      item.append(title);
      if (reward) {
        const detail = document.createElement('span');
        detail.textContent = reward.detail;
        item.append(detail);
      }
      list.append(item);
    }
    if (result.xp) {
      const item = document.createElement('li');
      item.textContent = result.name + ' · ' + result.detail;
      list.append(item);
    }
  }
  function selectMode() {
    get('mode').value = mode;
    get('sevens').value = sevens();
    syncTier();
    syncOdds();
    syncRole();
    showResult();
    controls();
  }

  function playFrame(now) {
    if (!animation || document.hidden) return;
    const job = animation;
    job.elapsed += Math.min((now - (job.previous ?? now)) / 1000, .08);
    job.previous = now;
    const teeth = StoryUI.drawBoard(get('board'), sevens(), job.result, job.elapsed, job.strips);
    job.cues(job.elapsed, teeth);
    const count = StoryUI.litCount(job.result, job.elapsed);
    get('cabinet').dataset.wins = count;
    if (count) get('crown').textContent = StoryUI.ranks[count];
    if (job.elapsed < job.result.duration) {
      job.frame = requestAnimationFrame(playFrame);
    } else {
      animation = null;
      syncRole();
      showResult();
      if (job.result.xp) StoryUI.experienceFeedback(get('board'), get('xp'));
      controls();
    }
  }
  function spin() {
    if (animation || document.hidden || get('spin').disabled) return;
    const s = session(), role = s.role;
    Sound.wake();
    soundStarted = true;
    Sound.setScene(role);
    const preview = isPreview();
    const result = StoryJackpot.draw(role, Math.random, s.config, preview ? Number(s.tier) : null);
    if (!result) return;
    const strips = StoryUI.makeStrips(s.last?.result.board ?? StoryUI.idleBoard, result.board, role.spins);
    s.last = { result, preview, heartsDemo: preview && result.winningLines.length > 0 && s.config.rates.miss === 100 };
    animation = { result, strips, cues: StoryUI.spinCues(result), elapsed: 0, previous: null, frame: 0 };
    get('cabinet').classList.add('turning');
    get('cabinet').dataset.wins = 0;
    get('crown').textContent = '滚轮转动';
    get('summary').textContent = (preview ? '指定预览' : '按赔率随机') + ' · 已投入 ' + result.cost + ' 币';
    get('results').replaceChildren();
    get('wallet').value = role.coins;
    get('cost').value = StoryJackpot.cost(role);
    controls();
    Sound.play('spin');
    StoryUI.drawBoard(get('board'), sevens(), result, 0, strips);
    animation.frame = requestAnimationFrame(playFrame);
  }
  function soundLabel() {
    get('sound').setAttribute('aria-pressed', String(Sound.enabled));
    get('sound').textContent = Sound.enabled ? '声音已开' : '声音已关';
  }
  get('spin').onclick = spin;
  document.addEventListener('keydown', event => {
    if (event.code !== 'KeyB' || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (!event.repeat) spin();
  });
  get('mode').onchange = () => {
    mode = get('mode').value;
    configMessage = '';
    if (soundStarted) Sound.setScene(session().role);
    selectMode();
  };
  get('sevens').onchange = () => {
    if (!session().role.story) return;
    session().role.story.sevens = Number(get('sevens').value);
    session().last = null;
    syncTier();
    showResult();
  };
  get('tier').onchange = () => { session().tier = get('tier').value; };
  get('reset').onclick = () => {
    const s = session();
    s.role = newRole(mode, sevens());
    s.last = null;
    if (soundStarted) Sound.setScene(s.role);
    configMessage = '本模式的试机钱包和角色已重置。';
    selectMode();
  };
  for (const input of [get('cost'), get('wallet')]) {
    input.oninput = () => {
      if (integerField(input)) {
        if (input === get('wallet')) session().role.coins = input.valueAsNumber;
        else if (mode === 'story') session().role.spins = input.valueAsNumber - 1;
      }
      controls();
    };
  }
  for (const input of [...rateFields, ...weights]) {
    input.oninput = () => {
      const config = session().config;
      if (input.dataset.rate) config.rates[input.dataset.rate] = input.valueAsNumber;
      else config[input.dataset.group][input.dataset.key] = input.valueAsNumber;
      configMessage = '草稿将在下一次试摇使用。';
      controls();
    };
  }
  get('default').onclick = () => {
    session().config = SlotOdds.defaults();
    configMessage = '试机草稿已恢复默认概率和权重。';
    syncOdds();
    controls();
  };
  get('apply').onclick = () => {
    try {
      SlotOdds.save(mode, session().config);
      configMessage = (mode === 'story' ? '正式局' : '三分钟测试局') + '赔率已保存，游戏下一摇生效。';
    } catch (error) { configMessage = '保存失败：' + error.message; }
    controls();
  };
  get('sound').onclick = () => {
    soundStarted = true;
    Sound.toggle();
    Sound.setScene(session().role);
    soundLabel();
  };
  function suspend() {
    if (animation) {
      cancelAnimationFrame(animation.frame);
      animation.previous = null;
    }
    Sound.setScene(null);
  }
  function resume() {
    if (document.hidden) return;
    if (soundStarted) Sound.setScene(session().role);
    if (animation) {
      cancelAnimationFrame(animation.frame);
      animation.frame = requestAnimationFrame(playFrame);
    }
  }
  document.addEventListener('visibilitychange', () => document.hidden ? suspend() : resume());
  window.addEventListener('pagehide', suspend);
  window.addEventListener('pageshow', resume);
  soundLabel();
  selectMode();
})();
