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
  const kinds = ['weapon', 'buff', 'heal'];
  const prizes = { weapon: '武器', buff: '增益', heal: '红心' };
  const branchNames = { natural: '自然停盘', weapon: '武器保底', buff: '增益保底', heal: '红心保底' };
  const zeroMisses = () => ({ weapon: 0, buff: 0, heal: 0 });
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
  function freshCounts() { return { natural: 0, naturalWins: 0, targeted: 0, doubles: 0, triples: 0 }; }
  for (const which of ['story', 'test']) {
    sessions.live[which] = { role: newRole(which), config: SlotOdds.load(which), tier: 'auto', last: null };
    sessions.full[which] = { role: newRole(which), rates: FullPoolReels.pityDefaults(), stops: [0,0,0],
      points: [], misses: zeroMisses(), counts: freshCounts(), report: null, last: null };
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

  function effectiveRates() {
    const s = session(), rates = { ...s.rates };
    for (const kind of s.points) {
      if (kind) rates[kind] = Math.min(100, rates[kind] + 5);
    }
    return rates;
  }
  function pointControls() {
    const container = get('points').querySelector('div');
    container.replaceChildren();
    if (!full()) return;
    const s = session();
    s.points.length = sevens();
    for (let i = 0; i < sevens(); i++) {
      const label = document.createElement('label');
      label.textContent = '第 ' + (i + 1) + ' 枚';
      const select = document.createElement('select');
      select.dataset.point = i;
      select.add(new Option('暂不分配', ''));
      for (const kind of kinds) select.add(new Option(prizes[kind] + ' +5%', kind));
      select.value = s.points[i] || '';
      select.onchange = () => {
        s.points[i] = select.value;
        configMessage = '';
        clearCounts();
        controls();
      };
      label.append(select);
      container.append(label);
    }
  }
  function showPity(rates) {
    for (const kind of kinds) {
      const card = get('pity-status').querySelector('[data-pity="' + kind + '"]');
      const rate = rates[kind], misses = session().misses[kind];
      let threshold;
      try { threshold = FullPoolReels.pityThreshold(rate); } catch { /* The editable draft is invalid. */ }
      const valid = threshold !== undefined;
      const remaining = Number.isFinite(threshold) ? Math.max(1, threshold - misses) : '';
      Object.assign(card.dataset, { rate, misses, remaining });
      card.querySelector('b').textContent = branchNames[kind] + ' ' + (valid ? rate + '%' : '—');
      card.querySelector('span').textContent = '已连续 ' + misses + ' 摇未中';
      card.querySelector('strong').textContent = remaining ? (remaining === 1 ? '下摇必出' : remaining + ' 摇内必出') :
        valid ? '保底关闭' : '检查参数';
    }
  }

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
    const rates = full() ? effectiveRates() : session().config.rates;
    const draftError = full() ? FullPoolReels.validatePity(session().rates) : SlotOdds.validate(session().config);
    const wallet = get('wallet'), cost = get('cost');
    const wagerError = !integerField(wallet) || !integerField(cost) ? '请在输入范围内填写整数金币和费用。'
      : wallet.valueAsNumber < cost.valueAsNumber ? '金币不足，可直接增加试机钱包余额。' : '';
    get('wager-status').hidden = pending || !wagerError;
    get('wager-status').textContent = wagerError;
    if (full()) {
      get('branch-total').textContent = draftError || configMessage || '每项独立生效，0% 关闭此项保底。';
      get('branch-total').dataset.invalid = Boolean(draftError);
      get('full-simulate').disabled = pending || Boolean(draftError);
      showPity(rates);
    } else {
      const total = Object.values(rates).reduce((sum, rate) => sum + rate, 0);
      get('rate-total').textContent = '当前合计 ' + (Number.isFinite(total) ? Number(total.toFixed(4)) + '%' : '—');
    }
    get('spin').disabled = pending || Boolean(draftError || wagerError);
    get('spin').title = draftError || wagerError || '点击拉杆或按 B 试摇';
    get('spin').setAttribute('aria-busy', String(pending));
    get('model').disabled = get('mode').disabled = pending;
    get('points').disabled = pending;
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
  function bundleName(total) {
    return total === 3 ? '大保底-一键三联' : '双项保底连开';
  }
  function chainBanner(rounds, index, awarded) {
    const banner = get('chain');
    banner.hidden = rounds.length < 2;
    if (banner.hidden) return;
    const result = rounds[index];
    Object.assign(banner.dataset, { index: index + 1, total: rounds.length, kind: result.branch });
    get('chain-title').textContent = bundleName(rounds.length);
    get('chain-step').textContent = (index + 1) + '/' + rounds.length + ' · ' + branchNames[result.branch];
    if (!awarded) {
      get('chain-award').textContent = '';
      return;
    }
    const payouts = new Map();
    for (const reward of result.rewards) {
      let text;
      if (reward.kind === 'weapon') {
        text = reward.fromLevel ? reward.name : '获得 ' + reward.name + ' Lv.1';
      } else if (reward.kind === 'heal') {
        text = reward.detail;
      } else text = reward.name + ' · ' + reward.detail;
      text = text.replace(/。$/, '');
      payouts.set(text, (payouts.get(text) ?? 0) + 1);
    }
    get('chain-award').textContent = '本盘到账 · ' + Array.from(payouts, ([name, count]) =>
      count > 1 ? name + ' ×' + count : name).join('；');
  }
  function lineDetails(list, result, winsOnly) {
    for (const line of winsOnly ? result.winningLines : result.activeLines) {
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
  function showResult(until = null) {
    const { last } = session();
    const rounds = last?.rounds ?? [], index = until ?? rounds.length - 1, result = rounds[index];
    get('cabinet').classList.remove('turning');
    get('cabinet').dataset.wins = result?.winningLines.length ?? 0;
    const restingBoard = full() && !result ? FullPoolReels.boardAt(session().stops) : undefined;
    StoryUI.drawBoard(get('board'), sevens(), result, Infinity, undefined, restingBoard);
    get('crown').textContent = result ? StoryUI.ranks[result.winningLines.length] : '等待投币';
    chainBanner(rounds, index, true);
    const list = get('results');
    list.replaceChildren();
    if (!result) {
      get('summary').textContent = StoryUI.lineSummary(sevens()) + '。';
      const item = document.createElement('li');
      item.textContent = '摇奖后查看逐线奖励。';
      list.append(item);
      return;
    }
    if (rounds.length === 1) {
      const label = full() ? branchNames[result.branch] : last.preview ? '指定预览' : '按赔率随机';
      get('summary').textContent = label + ' · 投入 ' + last.cost + ' 币 · ' + StoryUI.lineSummary(result.sevens, result) +
        (last.heartsDemo ? '。全空草稿使用红心演示此档。' : '');
      lineDetails(list, result, false);
      return;
    }
    get('summary').textContent = bundleName(rounds.length) + ' · 共投入 ' + last.cost + ' 币';
    // The case shows the current payout while playing, and keeps each segment
    // on the receipt after the last hold. No future award is exposed early.
    for (let n = until ?? 0; n <= index; n++) {
      const round = rounds[n], group = document.createElement('li');
      Object.assign(group.dataset, { round: n + 1, kind: round.branch });
      const heading = document.createElement('b'), lines = document.createElement('ul');
      heading.textContent = (n + 1) + '/' + rounds.length + ' · ' + branchNames[round.branch];
      lineDetails(lines, round, true);
      group.append(heading, lines);
      list.append(group);
    }
  }
  function showCounts() {
    const { counts, report } = session();
    get('counts').textContent = '本组手动试摇 ' + (counts.natural + counts.targeted) + ' 次 · 自然停盘 ' + counts.natural +
      ' 次（其中中奖 ' + counts.naturalWins + ' 次） · 保底 ' + counts.targeted + ' 次（双联 ' + counts.doubles + '，三联 ' + counts.triples + '）';
    const out = get('full-sim-result');
    if (!report) {
      for (const key of Object.keys(out.dataset)) delete out.dataset[key];
      out.textContent = '批量试摇使用当前参数，不扣金币。';
      return;
    }
    for (const [key, value] of Object.entries(report)) if (typeof value === 'number') out.dataset[key] = value;
    const naturalLineRate = report.naturalCheckedLines ? report.naturalWinningLines.toLocaleString() + ' / ' +
      report.naturalCheckedLines.toLocaleString() + '（' +
      (100 * report.naturalWinningLines / report.naturalCheckedLines).toFixed(4) + '%）' : '—';
    out.textContent = '付费 ' + report.total.toLocaleString() + ' 摇 · 自然 ' + report.natural.toLocaleString() + ' 次（中奖 ' +
      report.naturalWins.toLocaleString() + ' 次） · 自然单线命中 ' + naturalLineRate + ' · 保底 ' +
      report.targeted.toLocaleString() + ' 次，共 ' + report.guaranteedRounds.toLocaleString() + ' 盘 · 双联 ' + report.doubles +
      ' / ' + report.total.toLocaleString() + ' 摇（' + (100 * report.doubles / report.total).toFixed(2) +
      '%） · 三联 ' + report.triples + ' / ' + report.total.toLocaleString() + ' 摇（' +
      (100 * report.triples / report.total).toFixed(2) + '%） · 整摇有奖率 ' +
      (100 * report.winningSpins / report.total).toFixed(2) + '%';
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
    get('tune').textContent = full() ? '调保底率 ↓' : '调单线赔率 ↓';
    get('live-odds').hidden = get('tier-control').hidden = full();
    get('full-odds').hidden = get('points').hidden = get('pity-status').hidden = !full();
    get('mode').value = mode;
    get('sevens').value = sevens();
    pointControls();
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

  function beginRound(job) {
    const { rounds, index } = job, result = rounds[index];
    job.elapsed = 0;
    job.awarded = false;
    job.cues = StoryUI.spinCues(result);
    job.strips = full() ? fixedTravel(job.previousStops, result.stops) :
      StoryUI.makeStrips(job.previousBoard, result.board, session().role.spins);
    if (full()) job.previousStops = result.stops;
    get('cabinet').classList.add('turning');
    get('cabinet').dataset.wins = 0;
    get('crown').textContent = '滚轮转动';
    chainBanner(rounds, index, false);
    get('results').replaceChildren();
    get('summary').textContent = rounds.length > 1 ? '本次投入 ' + session().last.cost + ' 币 · 第 ' +
      (index + 1) + ' 盘' : (session().last.preview ? '指定预览' : '摇奖中') + ' · 已投入 ' + result.cost + ' 币';
    Sound.play('spin');
    if (rounds.length > 1 && index === 0) Sound.play('pitySequence');
    StoryUI.drawBoard(get('board'), sevens(), result, 0, job.strips);
  }
  function finishSpin(job) {
    animation = null;
    const s = session(), last = s.last;
    if (full()) {
      s.stops = job.previousStops;
      s.misses = last.misses;
      if (last.due.length) {
        s.counts.targeted++;
        if (last.due.length === 2) s.counts.doubles++;
        if (last.due.length === 3) s.counts.triples++;
      } else {
        s.counts.natural++;
        if (last.rounds[0].winningLines.length) s.counts.naturalWins++;
      }
      showCounts();
    }
    syncRole();
    showResult();
    if (last.xp) StoryUI.experienceFeedback(get('board'), get('xp'));
    controls();
  }
  function playFrame(now) {
    if (!animation || document.hidden) return;
    const job = animation, result = job.rounds[job.index];
    job.elapsed += Math.min((now - (job.previous ?? now)) / 1000, .08);
    job.previous = now;
    if (!job.awarded) {
      const teeth = StoryUI.drawBoard(get('board'), sevens(), result, job.elapsed, job.strips);
      job.cues(job.elapsed, teeth);
      const count = StoryUI.litCount(result, job.elapsed);
      get('cabinet').dataset.wins = count;
      if (count) get('crown').textContent = StoryUI.ranks[count];
      if (job.elapsed >= result.duration) {
        job.awarded = true;
        if (job.rounds.length > 1) {
          showResult(job.index);
          Sound.play('pityStamp', 0, [.84, 1, 1.33][job.index]);
        }
      }
    }
    const hold = job.rounds.length > 1 ? 1.45 : 0;
    if (job.elapsed >= result.duration + hold) {
      if (job.index === job.rounds.length - 1) return finishSpin(job);
      job.index++;
      beginRound(job);
    }
    job.frame = requestAnimationFrame(playFrame);
  }
  function spin() {
    if (animation || document.hidden || get('spin').disabled) return;
    const s = session(), role = s.role;
    Sound.wake();
    soundStarted = true;
    Sound.setScene(role);
    const previousBoard = s.last?.rounds.at(-1).board ?? StoryUI.idleBoard;
    let last;
    if (full()) {
      last = StoryJackpot.drawPity(role, effectiveRates(), { ...s.misses });
    } else {
      const preview = isPreview();
      const result = StoryJackpot.draw(role, Math.random, s.config, preview ? Number(s.tier) : null);
      if (result) last = { rounds: [result], cost: result.cost, xp: result.xp, preview,
        heartsDemo: preview && result.winningLines.length > 0 && s.config.rates.miss === 100 };
    }
    if (!last) return;
    s.last = last;
    if (full()) {
      s.report = null;
      showCounts();
    }
    animation = { rounds: last.rounds, index: 0, previousBoard, previousStops: s.stops, previous: null, frame: 0 };
    get('wallet').value = role.coins;
    get('cost').value = StoryJackpot.cost(role);
    controls();
    beginRound(animation);
    if (last.rounds.length > 1) {
      const chain = get('chain'), bounds = chain.getBoundingClientRect();
      if (bounds.top < 0 || bounds.bottom > innerHeight) chain.scrollIntoView({ block: 'start' });
    }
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
    if (full()) {
      configMessage = '';
      pointControls();
      clearCounts();
    }
    syncTier();
    showResult();
    controls();
  };
  get('tier').onchange = () => { session().tier = get('tier').value; };
  get('reset').onclick = () => {
    const s = session();
    s.role = newRole(mode, sevens());
    s.last = null;
    if (full()) {
      s.stops = [0,0,0];
      s.misses = zeroMisses();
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
  function resetPity(rates, message) {
    session().rates = rates;
    session().misses = zeroMisses();
    session().points = [];
    configMessage = message;
    pointControls();
    clearCounts();
    syncOdds();
    controls();
  }
  for (const input of branches) {
    input.oninput = () => {
      session().rates[input.dataset.branch] = input.valueAsNumber;
      configMessage = '';
      clearCounts();
      controls();
    };
  }
  get('branch-default').onclick = () => resetPity(FullPoolReels.pityDefaults(), '三项基础保底率已恢复 10%，加点与计数已清零。');
  get('natural-only').onclick = () => resetPity(zeroMisses(), '纯自然停盘：三项保底已关闭，加点与计数已清零。');
  get('full-simulate').onclick = () => {
    const s = session();
    const { newWeapons, upgrades } = StoryJackpot.pool(s.role, SlotOdds.defaults());
    s.report = SlotTrialSimulation.run(effectiveRates(), sevens(), [...newWeapons, ...upgrades], { ...s.misses });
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
