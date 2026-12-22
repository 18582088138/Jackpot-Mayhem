'use strict';
(() => {
  const count = document.getElementById('story-seven-count');
  const canvas = document.getElementById('story-reels');
  const status = document.getElementById('story-pay-result');
  // Holding the three reels at the same stops lets the shutters explain the result.
  const stopIndexes = [5, 0, 1];
  const board = StoryJackpot.face(stopIndexes);
  const notes = [
    '上排露出红心、铃铛和扑克牌，没有三连，获得 1 点角色经验。开局就能用这条线摇出武器、回血或增益。',
    '第一枚打开中排。三副扑克牌在新开的横线上连通，获得武器奖。',
    '第二枚打开下排。整块九格盘面已经可见，只有中排的三副扑克牌中奖。',
    '第三枚接通两条对角线。中排和左下至右上的斜线都连出三副扑克牌，本次发一次武器奖。',
  ];
  function showShutters() {
    const sevens = Number(count.value);
    const winningLines = StoryJackpot.judge(board, sevens);
    StoryUI.drawBoard(canvas, sevens, { board, stopIndexes, sevens, winningLines });
    status.textContent = notes[sevens];
  }
  count.addEventListener('change', showShutters);
  showShutters();
})();
