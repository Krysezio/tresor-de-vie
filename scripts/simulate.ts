/**
 * Simule N parties par mode et compare les stratégies.
 * Usage : npx tsx scripts/simulate.ts [N=10000]
 * Chaque partie : un joueur par stratégie, même seed, même profil de départ (tournant sur tous les profils).
 */
import { netWorth, playOut, profilesFor, score, type Mode, type StrategyId } from '../src/engine';

const N = Number(process.argv[2] ?? 10000);
const STRATS: StrategyId[] = ['equilibre', 'livret', 'actions', 'speculateur', 'paniqueur', 'cigale'];

function run(mode: Mode, smallKid = false) {
  const stats = Object.fromEntries(STRATS.map((s) => [s, {
    score: [] as number[], nw: [] as number[], wins: 0, objHit: 0, objTot: 0, dd: 0, bonheur: 0, lib: 0,
    beats: Object.fromEntries(STRATS.map((o) => [o, 0])) as Record<string, number>,
  }]));
  const profiles = profilesFor(mode).map((p) => p.id);
  for (let i = 0; i < N; i++) {
    const profileId = profiles[i % profiles.length];
    const state = playOut({
      mode, smallKid, seed: 1000 + i, fairStart: false,
      players: STRATS.map((s) => ({ name: s, isBot: true, strategy: s, profileId })),
    });
    // Classement : score, puis patrimoine net en cas d'égalité (règle de départage du GDD).
    const scores = state.players.map((p) => score(state, p).total + netWorth(p) / state.priceLevel / 1e9);
    const best = Math.max(...scores);
    state.players.forEach((p, k) => {
      const st = stats[p.strategy];
      st.score.push(Math.round(scores[k]));
      st.nw.push(netWorth(p) / state.priceLevel);
      if (scores[k] === best) st.wins++;
      for (const o of p.objectives) { st.objTot++; if (p.results[o.id]?.done) st.objHit++; }
      st.dd += p.maxDD;
      st.bonheur += p.bonheur;
      st.lib += score(state, p).liberte;
      state.players.forEach((q, j) => { if (scores[k] > scores[j]) st.beats[q.strategy]++; });
    });
  }
  const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
  console.log(`\n=== Mode ${mode}${smallKid ? ' (3 pots)' : ''} — ${N} parties ===`);
  console.log('stratégie      | score méd | victoires | patrimoine réel méd | objectifs | perte max moy | bonheur fin | liberté moy | bat équilibré');
  for (const s of STRATS) {
    const st = stats[s];
    console.log([
      s.padEnd(14),
      String(med(st.score)).padStart(9),
      `${((st.wins / N) * 100).toFixed(1)} %`.padStart(9),
      Math.round(med(st.nw)).toLocaleString('fr-FR').padStart(19),
      `${((st.objHit / st.objTot) * 100).toFixed(0)} %`.padStart(9),
      `${(st.dd / N).toFixed(1)} %`.padStart(13),
      (st.bonheur / N).toFixed(0).padStart(11),
      `${(st.lib / N).toFixed(0)} %`.padStart(11),
      s === 'equilibre' ? '—' : `${((st.beats.equilibre / N) * 100).toFixed(1)} %`,
    ].join(' | '));
  }
  const eq = stats.equilibre;
  console.log('Équilibré bat chaque autre stratégie :', STRATS.filter((s) => s !== 'equilibre')
    .map((s) => `${s} ${((eq.beats[s] / N) * 100).toFixed(0)} %`).join(', '));
}

run('adulte');
run('enfant');
run('enfant', true);
