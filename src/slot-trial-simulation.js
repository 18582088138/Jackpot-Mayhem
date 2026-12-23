'use strict';
window.SlotTrialSimulation = (() => {
  function run(rates, sevens, eligibleWeapons) {
    const total = 10000;
    let natural = 0, naturalWins = 0, winningSpins = 0;
    let naturalWinningLines = 0, naturalCheckedLines = 0;
    for (let i = 0; i < total; i++) {
      const spin = FullPoolReels.sample(rates, sevens, Math.random, eligibleWeapons);
      const won = spin.winningLines.length > 0;
      if (won) winningSpins++;
      if (spin.branch === 'natural') {
        natural++;
        if (won) naturalWins++;
        naturalWinningLines += spin.winningLines.length;
        naturalCheckedLines += spin.activeLines.length;
      }
    }
    return { total, natural, naturalWins, targeted: total - natural, winningSpins, naturalWinningLines, naturalCheckedLines };
  }
  return { run };
})();
