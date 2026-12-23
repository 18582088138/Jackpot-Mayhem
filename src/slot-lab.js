'use strict';
(() => {
  const get = id => document.getElementById('lab-' + id);
  const character = Catalog.characters[Catalog.active.character];
  const params = new URLSearchParams(location.hash.slice(1));
  let model = params.get('model') === 'live' || params.has('config') ? 'live' : 'full';
  const modes = { full: 'story', live: 'story' };
  modes[model] = params.get('mode') === 'test' ? 'test' : 'story';
  let mode = modes[model];
  const sessions = { live: {}, full: {} };
  const full = () => model === 'full';
  const branchNames = { natural: '自然停盘', weapon: '定向武器', buff: '定向增益', heal: '定向红心' };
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
  function freshCounts() { return { natural: 0, naturalWins: 0, targeted: 0 }; }
  for (const which of ['story', 'test']) {
    sessions.live[which] = { role: newRole(which), config: SlotOdds.load(which), tier: 'auto', last: null };
    sessions.full[which] = { role: newRole(which, 3), rates: FullPoolReels.defaults(), stops: [0,0,0],
      counts: freshCounts(), report: null, last: null };
  }
  const session = () => sessions[model][mode];
  const initialSevens = Number(params.get('sevens'));
  if (params.has('sevens') && mode === 'story' && Number.isInteger(initialSevens) && initialSevens >= 0 && initialSevens <= 3) {
    session().role.story.sevens = initialSevens;
  }
  if (params.has('config')) {
    try {
      const imported = JSON.parse(params.get('config'));
      if (SlotOdds.validate(imported)) throw Error();
      session().config = imported;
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
  const branches = [...get('branches').querySelectorAll('[data-branch]')];
  const sevens = () => session().role.story?.sevens ?? 0;
  const isPreview = () => !full() && session().tier !== 'auto';

  function syncOdds() {
    if (full()) {
      for (const input of branches) {
        const rate = session().rates[input.dataset.branch];
        input.value = Number.isFinite(rate) ? rate : '';
      }
      return;
    }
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
    const rates = full() ? session().rates : session().config.rates;
    const draftError = full() ? FullPoolReels.validate(rates) : SlotOdds.validate(session().config);
    const wallet = get('wallet'), cost = get('cost');
    const wagerError = !integerField(wallet) || !integerField(cost) ? '请在输入范围内填写整数金币和费用。'
      : wallet.valueAsNumber < cost.valueAsNumber ? '金币不足，可直接增加试机钱包余额。' : '';
    get('wager-status').hidden = pending || !wagerError;
    get('wager-status').textContent = wagerError;
    const total = Object.values(rates).reduce((sum, rate) => sum + rate, 0);
    const totalLabel = '当前合计 ' + (Number.isFinite(total) ? Number(total.toFixed(4)) + '%' : '—');
    if (full()) {
      get('branch-total').textContent = totalLabel + (draftError ? ' · ' + draftError : ' · 仅本页试摇');
      get('branch-total').dataset.invalid = Boolean(draftError);
      get('full-simulate').disabled = pending || Boolean(draftError);
    } else get('rate-total').textContent = totalLabel;
    get('spin').disabled = pending || Boolean(draftError || wagerError);
    get('spin').title = draftError || wagerError || '点击拉杆或按 B 试摇';
    get('spin').setAttribute('aria-busy', String(pending));
    get('model').disabled = get('mode').disabled = pending;
    get('sevens').disabled = pending || mode === 'test';
    get('tier').disabled = pending;
    wallet.disabled = pending;
    cost.disabled = pending || mode === 'test';
    for (const field of [...rateFields, ...weights, ...branches]) field.disabled = pending;
    get('apply').disabled = full() || pending || Boolean(draftError);
    get('apply').textContent = '应用赔率到' + (mode === 'story' ? '正式局' : '三分钟测试局');
    for (const id of ['default','reset','branch-default','natural-only']) get(id).disabled = pending;
    get('config-status').textContent = draftError || configMessage || '当前赔率用于本次试机。';
  }
  function syncTier() {
    if (full()) return;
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
    const restingBoard = full() && !result ? FullPoolReels.boardAt(session().stops) : undefined;
    StoryUI.drawBoard(get('board'), sevens(), result, Infinity, undefined, restingBoard);
    get('crown').textContent = result ? StoryUI.ranks[result.winningLines.length] : '等待投币';
    const label = !result ? '' : full() ? branchNames[result.branch] + (result.targetLine == null ? '' : '（' + StoryUI.payNames[result.targetLine] + '）') :
      last.preview ? '指定预览' : '按赔率随机';
    get('summary').textContent = result ? label + ' · 投入 ' + result.cost + ' 币 · ' +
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
  function showCounts() {
    const { counts, report } = session();
    get('counts').textContent = '本组手动试摇 ' + (counts.natural + counts.targeted) + ' 次 · 自然停盘 ' + counts.natural +
      ' 次（其中中奖 ' + counts.naturalWins + ' 次） · 定向中奖 ' + counts.targeted + ' 次';
    const out = get('full-sim-result');
    if (!report) {
      for (const key of Object.keys(out.dataset)) delete out.dataset[key];
      out.textContent = '批量试摇使用当前参数，不扣金币。';
      return;
    }
    Object.assign(out.dataset, report);
    const naturalLineRate = report.naturalCheckedLines ? report.naturalWinningLines.toLocaleString() + ' / ' +
      report.naturalCheckedLines.toLocaleString() + '（' +
      (100 * report.naturalWinningLines / report.naturalCheckedLines).toFixed(4) + '%）' : '—';
    out.textContent = report.total.toLocaleString() + ' 摇 · 自然 ' + report.natural.toLocaleString() + ' 次（中奖 ' +
      report.naturalWins.toLocaleString() + ' 次） · 自然单线命中 ' + naturalLineRate + ' · 定向 ' +
      report.targeted.toLocaleString() + ' 次 · 整摇有奖率 ' + (100 * report.winningSpins / report.total).toFixed(2) + '%';
  }
  function clearCounts() {
    session().counts = freshCounts();
    session().report = null;
    showCounts();
  }
  function selectMode() {
    get('model').value = model;
    get('model-info').textContent = full() ? '三个固定图带，每轴等量收录 34 种武器、5 种增益和红心。' :
      '使用实战的单线赔率，可指定中奖线数预览演出。';
    get('tune').href = full() ? '#lab-full-odds' : '#lab-live-odds';
    get('tune').textContent = full() ? '调分支概率 ↓' : '调单线赔率 ↓';
    get('live-odds').hidden = get('tier-control').hidden = full();
    get('full-odds').hidden = !full();
    get('mode').value = mode;
    get('sevens').value = sevens();
    syncTier();
    syncOdds();
    syncRole();
    showResult();
    if (full()) showCounts();
    controls();
  }
  function fixedTravel(previous, next) {
    // drawBoard reads from index 1 at rest and from length - 4 at its stop.
    // Fill that entire distance with neighbours on the original cyclic strip.
    return FullPoolReels.strips.map((strip, col) => {
      const size = strip.length;
      let distance = (next[col] - previous[col] + size) % size;
      if (distance < 7) distance += size;
      return Array.from({ length: distance + 5 }, (_, i) => strip[(previous[col] - 1 + i + size) % size]);
    });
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
      if (full()) {
        const { counts } = session();
        if (job.result.branch === 'natural') {
          counts.natural++;
          if (job.result.winningLines.length) counts.naturalWins++;
        } else counts.targeted++;
        showCounts();
      }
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
    const result = full() ? StoryJackpot.drawBoard(role, (count, eligible) =>
      FullPoolReels.sample(s.rates, count, Math.random, eligible)) :
      StoryJackpot.draw(role, Math.random, s.config, preview ? Number(s.tier) : null);
    if (!result) return;
    const strips = full() ? fixedTravel(s.stops, result.stops) :
      StoryUI.makeStrips(s.last?.result.board ?? StoryUI.idleBoard, result.board, role.spins);
    if (full()) {
      s.stops = result.stops;
      s.report = null;
      showCounts();
    }
    s.last = { result, preview, heartsDemo: preview && result.winningLines.length > 0 && s.config.rates.miss === 100 };
    animation = { result, strips, cues: StoryUI.spinCues(result), elapsed: 0, previous: null, frame: 0 };
    get('cabinet').classList.add('turning');
    get('cabinet').dataset.wins = 0;
    get('crown').textContent = '滚轮转动';
    get('summary').textContent = (preview ? '指定预览' : '摇奖中') + ' · 已投入 ' + result.cost + ' 币';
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
  get('model').onchange = () => {
    model = get('model').value;
    mode = modes[model];
    configMessage = '';
    if (soundStarted) Sound.setScene(session().role);
    selectMode();
  };
  get('tune').onclick = event => {
    event.preventDefault();
    get(full() ? 'full-odds' : 'live-odds').scrollIntoView({block: 'start'});
  };
  get('mode').onchange = () => {
    mode = modes[model] = get('mode').value;
    configMessage = '';
    if (soundStarted) Sound.setScene(session().role);
    selectMode();
  };
  get('sevens').onchange = () => {
    if (!session().role.story) return;
    session().role.story.sevens = Number(get('sevens').value);
    session().last = null;
    if (full()) clearCounts();
    syncTier();
    showResult();
  };
  get('tier').onchange = () => { session().tier = get('tier').value; };
  get('reset').onclick = () => {
    const s = session();
    s.role = newRole(mode, sevens());
    s.last = null;
    if (full()) {
      s.stops = [0,0,0];
      clearCounts();
    }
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
      if (full() && session().report) {
        session().report = null;
        showCounts();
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
  function applyBranches(rates) {
    session().rates = rates;
    clearCounts();
    syncOdds();
    controls();
  }
  for (const input of branches) {
    input.oninput = () => {
      session().rates[input.dataset.branch] = input.valueAsNumber;
      clearCounts();
      controls();
    };
  }
  get('branch-default').onclick = () => applyBranches(FullPoolReels.defaults());
  get('natural-only').onclick = () => applyBranches({ natural: 100, weapon: 0, buff: 0, heal: 0 });
  get('full-simulate').onclick = () => {
    const s = session();
    const { newWeapons, upgrades } = StoryJackpot.pool(s.role, SlotOdds.defaults());
    s.report = SlotTrialSimulation.run(s.rates, sevens(), [...newWeapons, ...upgrades]);
    showCounts();
  };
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
