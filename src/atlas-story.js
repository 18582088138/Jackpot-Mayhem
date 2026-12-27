'use strict';
(() => {
  const count = document.getElementById('story-seven-count');
  const canvas = document.getElementById('story-reels');
  const status = document.getElementById('story-pay-result');
  // Show the same draw at each unlock level so its cost and rewards can be compared.
  const board = [
    'xpTicket', 'xpTicket', 'xpTicket',
    'heart', 'heart', 'heart',
    'chest', 'chest', 'chest',
  ];
  const notes = [
    '投入 1 币，上排三张经验券获得 2 点经验。',
    '投入 2 币，上排获得 2 点经验。新开的下排连出宝箱，可选一把武器。',
    '投入 3 币，三条横线逐条领奖。本盘获得 2 点经验、一次武器选择和 30 点治疗。',
    '投入 4 币，同样的三条横线获得 3 点经验和 45 点治疗。宝箱选出的武器伤害提高 50%，持续时间按等级计算。',
  ];
  function showShutters() {
    const sevens = Number(count.value);
    const lines = RewardStrategy.enabledLines(sevens);
    StoryUI.drawBoard(canvas, sevens, {
      board, sevens, winningLines: lines, activeLines: lines,
      cost: sevens + 1, xp: sevens === 3 ? 3 : 2,
    });
    status.textContent = notes[sevens];
  }
  count.addEventListener('change', showShutters);
  showShutters();
})();
