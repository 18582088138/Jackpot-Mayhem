'use strict';
(() => {
  const get = id => document.getElementById('lab-' + id);
  const character = Catalog.characters[Catalog.active.character];
  const params = new URLSearchParams(location.hash.slice(1));
  const modal = get('reward-dialog');
  let mode = params.get('mode') === 'test' ? 'test' : 'story';
  let spin = null, previousFrame = null, nextTimerPaint = 0, soundStarted = false;
  const sessions = {};
  function newRole(which, sevens = 0) {
    if (which === 'test') sevens = 0;
    const role = {
      phase: 'playing', story: which === 'story' ? { sevens } : null, rewardStrategy: { sevens },
      coins: 100, spins: 0, level: 1, xp: 0, need: 5,
      weapons: { [character.weapon]: 1 }, cooldowns: {},
      player: { hp: character.health, maxHp: character.health, tempHp: 0, power: 1,
        speed: character.speed, haste: 1, attackRange: 0, bonus: { armor: 0 } },
    };
    RewardStrategy.init(role);
    return role;
  }
  for (const which of ['story', 'test']) {
    const [config, message] = RewardOdds.loadWithNotice(which);
    sessions[which] = { role: newRole(which), config, last: null, message, draft: false };
  }
  const session = () => sessions[mode];
  const sevens = () => session().role.rewardStrategy.sevens;
  const modeName = () => mode === 'story' ? '正式局' : '三分钟测试局';
  function setSevens(n) {
    if (mode === 'test') n = 0;
    const role = session().role;
    role.rewardStrategy.sevens = n;
    if (role.story) role.story.sevens = n;
  }
  const importedSevens = Number(params.get('sevens'));
  if (Number.isInteger(importedSevens) && importedSevens >= 0 && importedSevens <= 3) setSevens(importedSevens);
  if (params.has('config')) {
    try {
      const imported = RewardOdds.complete(JSON.parse(params.get('config')));
      if (!imported) throw Error();
      session().config = imported.config;
      session().draft = true;
      session().message = imported.missing ? '已载入图鉴草稿，缺少的奖池项目已按默认值补齐。' : '已载入图鉴草稿，本次试摇直接使用。';
    } catch {
      session().message = '链接中的草稿无效，已载入当前游戏赔率。';
    }
  }
  const rates = [...get('rates').querySelectorAll('[data-rate]')];
  const weights = [];
  function weightFields(group, definitions) {
    for (const [id, definition] of definitions) {
      const label = document.createElement('label'), input = document.createElement('input');
      input.type = 'number';
      input.required = true;
      input.min = 0;
      input.step = 'any';
      input.dataset.group = group;
      input.dataset.key = id;
      input.setAttribute('aria-label', definition.name + '权重');
      label.append(definition.name, input);
      get(group).append(label);
      weights.push(input);
    }
  }
  weightFields('weapons', Object.entries(Catalog.weapons).sort(([, a], [, b]) => a.number - b.number));
  weightFields('buffs', Object.entries(SlotOdds.buffs));
  function oddsFields() {
    const config = session().config;
    for (const input of rates) input.value = config.rates[input.dataset.rate] ?? '';
    for (const input of weights) input.value = config[input.dataset.group][input.dataset.key] ?? '';
  }
  function equipment() {
    const { role } = session();
    RewardUI.renderEquipment(get('equipment'), role, id => {
      if (RewardStrategy.remove(session().role, id)) equipment();
    });
  }
  function characterSheet() {
    const { role } = session(), p = role.player;
    get('level').textContent = 'Lv.' + role.level + ' · 经验 ' + role.xp + ' / ' + role.need;
    get('xp').max = role.need;
    get('xp').value = role.xp;
    get('health').textContent = p.hp + ' / ' + p.maxHp + ' · 临时生命 ' + p.tempHp;
    equipment();
  }
  function actionControls() {
    const { role, config, message } = session();
    const wallet = get('wallet'), amount = wallet.valueAsNumber, price = RewardStrategy.cost(role);
    const error = RewardOdds.validate(config);
    const wagerError = !wallet.checkValidity() || !Number.isSafeInteger(amount) ? '请填写 0 到 999999 之间的整数金币。' :
      amount < price ? '金币不足，可增加试机钱包余额。' : '';
    const pending = RewardUI.pending(role);
    const reveal = pending > 0 && !spin;
    get('cost').value = price;
    get('coin-chance').textContent = Math.round(RewardStrategy.coinChance(role) * 100) + '%';
    get('wager-status').hidden = !!spin || reveal || !wagerError;
    get('wager-status').textContent = wagerError;
    get('spin').disabled = !!spin || (!pending && !!(error || wagerError));
    get('spin').title = reveal ? '打开武器宝箱' : (error || wagerError || '点击拉杆或按 B 试摇');
    get('spin').setAttribute('aria-busy', String(!!spin));
    get('spin').setAttribute('aria-label', reveal ? '打开武器宝箱' : '拉动摇杆');
    get('lever-label').textContent = reveal ? '开箱' : '拉杆';
    get('cabinet').dataset.chest = String(reveal);
    get('open-chest').hidden = !reveal;
    get('open-chest').textContent = '打开武器宝箱（' + pending + '）';
    get('mode').disabled = get('reset').disabled = !!spin;
    get('sevens').disabled = !!spin || mode === 'test';
    wallet.disabled = !!spin;
    const total = Object.values(config.rates).reduce((sum, n) => sum + n, 0);
    get('rate-total').textContent = '当前合计 ' + (Number.isFinite(total) ? Number(total.toFixed(4)) + '%' : '—');
    get('config-status').textContent = error || message;
    get('apply').disabled = !!error;
    get('apply').textContent = '应用赔率到' + modeName();
  }
  function receipt() {
    const result = session().last;
    const list = get('results');
    list.replaceChildren();
    get('summary').textContent = result ? StoryUI.ranks[result.winningLines.length] + ' · 投入 ' + result.cost + ' 币' :
      '点击拉杆或按 B 开始。';
    if (!result) return;
    for (const reward of result.rewards) {
      const item = document.createElement('li'), detail = document.createElement('span');
      detail.textContent = reward.detail;
      item.append(StoryUI.payNames[reward.lineId] + ' · ' + reward.name, detail);
      list.append(item);
    }
  }
  function paintReels(elapsed = Infinity) {
    const result = session().last;
    const teeth = StoryUI.drawBoard(get('board'), sevens(), result, elapsed, spin?.strips);
    const lit = StoryUI.litCount(result, elapsed);
    get('cabinet').dataset.wins = lit;
    get('cabinet').classList.toggle('turning', !!spin && elapsed < StoryUI.stopTimes[2]);
    get('crown').textContent = lit ? StoryUI.ranks[lit] : 'JACKPOT';
    return teeth;
  }
  function refresh() {
    get('mode').value = mode;
    get('sevens').value = sevens();
    get('lines').textContent = StoryUI.lineSummary(sevens());
    get('wallet').value = session().role.coins;
    oddsFields();
    characterSheet();
    paintReels();
    receipt();
    actionControls();
  }
  function scene() {
    if (soundStarted) Sound.setScene(document.hidden ? null : session().role);
  }
  function choice() {
    const { role, last } = session();
    if (spin || !RewardStrategy.offer(role)) return;
    role.phase = 'paused';
    scene();
    if (!modal.open) modal.showModal();
    RewardUI.renderChoice(get('choice'), role, (id, replace) => {
      const xp = last.xp;
      if (!RewardStrategy.choose(role, id, replace)) return;
      Sound.play('reward');
      if (RewardStrategy.offer(role)) choice();
      else {
        modal.close();
        role.phase = 'playing';
        previousFrame = null;
        scene();
        get('spin').focus({ preventScroll: true });
      }
      characterSheet();
      receipt();
      actionControls();
      if (last.xp > xp) StoryUI.experienceFeedback(get('board'), get('xp'));
    });
  }
  function pull() {
    if (document.hidden || get('spin').disabled || modal.open || spin) return;
    const s = session();
    Sound.wake();
    soundStarted = true;
    scene();
    if (RewardUI.pending(s.role)) return choice();
    const before = s.last?.board ?? StoryUI.idleBoard;
    const result = RewardStrategy.draw(s.role, s.config);
    if (!result) return;
    s.last = result;
    spin = { elapsed: 0, strips: StoryUI.makeStrips(before, result.board, s.role.spins), cues: StoryUI.spinCues(result) };
    Sound.play('spin');
    get('wallet').value = s.role.coins;
    get('summary').textContent = '摇奖中…';
    get('results').replaceChildren();
    actionControls();
    paintReels(0);
  }
  function frame(now) {
    const dt = previousFrame === null ? 0 : (now - previousFrame) / 1000;
    previousFrame = now;
    if (!document.hidden && !modal.open) {
      const s = session();
      const changed = RewardStrategy.tick(s.role, dt);
      if (spin) {
        spin.elapsed += dt;
        spin.cues(spin.elapsed, paintReels(spin.elapsed));
        if (spin.elapsed >= s.last.duration) {
          spin = null;
          paintReels();
          receipt();
          characterSheet();
          actionControls();
          if (s.last.xp) StoryUI.experienceFeedback(get('board'), get('xp'));
        }
      }
      if (changed || now >= nextTimerPaint) {
        equipment();
        nextTimerPaint = now + 240;
      }
    }
    requestAnimationFrame(frame);
  }
  document.querySelector('.bench-note a').onclick = event => {
    event.preventDefault();
    get('live-odds').scrollIntoView({ block: 'start' });
  };
  get('spin').onclick = pull;
  get('open-chest').onclick = get('board').onclick = choice;
  modal.addEventListener('cancel', event => event.preventDefault());
  document.addEventListener('keydown', event => {
    if (event.code !== 'KeyB' || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (!event.repeat) pull();
  });
  get('mode').onchange = () => {
    mode = get('mode').value;
    previousFrame = null;
    scene();
    refresh();
  };
  get('sevens').onchange = () => {
    setSevens(Number(get('sevens').value));
    if (!RewardUI.pending(session().role)) session().last = null;
    refresh();
  };
  get('reset').onclick = () => {
    session().role = newRole(mode, sevens());
    session().last = null;
    session().message = '当前模式的试机钱包和角色已重置。';
    previousFrame = null;
    scene();
    refresh();
  };
  get('wallet').oninput = () => {
    if (get('wallet').checkValidity()) session().role.coins = get('wallet').valueAsNumber;
    actionControls();
  };
  for (const input of [...rates, ...weights]) input.oninput = () => {
    const { config } = session();
    if (input.dataset.rate) config.rates[input.dataset.rate] = input.valueAsNumber;
    else config[input.dataset.group][input.dataset.key] = input.valueAsNumber;
    session().draft = true;
    session().message = '草稿将在下一次试摇使用。';
    actionControls();
  };
  get('default').onclick = () => {
    session().config = RewardOdds.defaults();
    session().draft = true;
    session().message = '试机草稿已恢复默认概率和权重。';
    oddsFields();
    actionControls();
  };
  get('apply').onclick = () => {
    try {
      RewardOdds.save(mode, session().config);
      session().draft = false;
      session().message = modeName() + '赔率已保存，游戏下一摇生效。';
    } catch (error) {
      session().message = '保存失败，' + error.message;
    }
    actionControls();
  };
  function soundLabel() {
    get('sound').setAttribute('aria-pressed', String(Sound.enabled));
    get('sound').textContent = Sound.enabled ? '声音已开' : '声音已关';
  }
  get('sound').onclick = () => {
    soundStarted = true;
    Sound.toggle();
    scene();
    soundLabel();
  };
  document.addEventListener('visibilitychange', () => { previousFrame = null; scene(); });
  window.addEventListener('pagehide', () => Sound.setScene(null));
  window.addEventListener('pageshow', () => { previousFrame = null; scene(); });
  window.addEventListener('storage', ({ key }) => {
    for (const [which, state] of Object.entries(sessions)) {
      if (state.draft || (key !== null && key !== RewardOdds.storageKey(which))) continue;
      const [config, notice] = RewardOdds.loadWithNotice(which);
      state.config = config;
      state.message = notice || '已载入最新保存的奖池赔率。';
      if (which === mode) {
        oddsFields();
        actionControls();
      }
    }
  });
  const scope = document.createElement('p');
  scope.className = 'odds-note';
  scope.textContent = RewardOdds.storageScope();
  get('config-status').closest('.apply-row').after(scope);
  soundLabel();
  refresh();
  requestAnimationFrame(frame);
})();
