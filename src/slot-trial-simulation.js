'use strict';
window.SlotTrialSimulation = (() => {
  function run(rates, sevens, eligibleWeapons, misses = { weapon: 0, buff: 0, heal: 0 }) {
    const total = 10000;
    let natural = 0, naturalWins = 0, winningSpins = 0;
    let naturalWinningLines = 0, naturalCheckedLines = 0;
    let doubles = 0, triples = 0, guaranteedRounds = 0;
    let counters = { ...misses };
    for (let i = 0; i < total; i++) {
      const { rounds, due, misses: next } = FullPoolReels.spinPity(rates, counters, sevens, Math.random, eligibleWeapons);
      counters = next;
      if (rounds.some(round => round.winningLines.length)) winningSpins++;
      if (due.length) {
        guaranteedRounds += rounds.length;
        if (due.length === 2) doubles++;
        if (due.length === 3) triples++;
        continue;
      }
      const [round] = rounds;
      natural++;
      if (round.winningLines.length) naturalWins++;
      naturalWinningLines += round.winningLines.length;
      naturalCheckedLines += round.activeLines.length;
    }
    return {
      total, natural, naturalWins, targeted: total - natural, winningSpins,
      naturalWinningLines, naturalCheckedLines, doubles, triples, guaranteedRounds, endMisses: counters,
    };
  }
  return { run };
})();
