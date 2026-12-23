'use strict';
(() => {
  const count = document.getElementById('story-seven-count');
  const canvas = document.getElementById('story-reels');
  const status = document.getElementById('story-pay-result');
  // Keep the symbols fixed so readers can compare the four payline layouts.
  const board = [
    'heart', 'buff:speed', 'cards',
    'heart', 'cards', 'buff:speed',
    'cards', 'cards', 'cards',
  ];
  const notes = [
    '上排的红心、移速和飞旋扑克牌各不相同。若花 1 币摇奖，本次获得 1 点角色经验。',
    '第一枚打开下排。新开的一行连出三个飞旋扑克牌图标，获得一次武器奖励。',
    '第二枚打开中排。中排没有三连，下排仍然获得一次武器奖励。',
    '第三枚接通两条对角线。下排和左下至右上的斜线都连出飞旋扑克牌，本次发两次武器奖励。',
  ];
  function showShutters() {
    const sevens = Number(count.value);
    const winningLines = SlotOdds.judge(board, sevens);
    StoryUI.drawBoard(canvas, sevens, {
      board, sevens, winningLines, activeLines: SlotOdds.enabledLines(sevens),
      cost: 1, xp: winningLines.length ? 0 : 1,
    });
    status.textContent = notes[sevens];
  }
  count.addEventListener('change', showShutters);
  showShutters();
})();
