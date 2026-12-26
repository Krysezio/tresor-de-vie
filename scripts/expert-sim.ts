/**
 * Équilibre du mode expert : mêmes vies, trois parcours.
 * - salarié : reste salarié, se forme et postule quand il a les compétences
 * - repreneur : se forme, puis rachète une entreprise dès qu'il a l'apport, avec caution, la dirige lui-même
 * - prudent : comme le repreneur, mais sans caution et en évitant les secteurs les plus risqués
 * Les placements suivent la stratégie équilibrée. Usage : npx tsx scripts/expert-sim.ts [N]
 */
import {
  RANKS, SECTORS, expectedSalary, applyDecision, botDecision, careerChance, createGame, financing, netWorth, nextTurn, resolveTurn, score,
  type Decision, type GameState, type Player, type SkillId,
} from '../src/engine';

type Path = 'salarie' | 'repreneur' | 'prudent';
const MAIN = !process.argv[1]?.includes("trace");
const N = MAIN ? Number(process.argv[2] ?? 2000) : 0; void Number(process.argv[2] ?? 2000);

export function decide(s: GameState, i: number, path: Path): Decision {
  const p = s.players[i];
  const d = botDecision(s, i);
  if (path === 'salarie') {
    const next = RANKS[p.rank + 1];
    if (next?.need && p.career !== 'entrepreneur') {
      if (careerChance(p, { kind: 'postuler' }) >= 0.45) d.careerAction = { kind: 'postuler' };
      else d.careerAction = { kind: 'formation', skill: next.need.skill };
    }
    return d;
  }
  const offers = s.players[i].current!.offers ?? [];
  const caution = path === 'repreneur';
  const liquid = p.cash + p.pots.livret + p.pots.oblig + p.pots.actions;
  const needIncome = p.companies.length === 0 ? (p.current!.expenses ?? 0) * 0.9 : 0;
  const ok = offers.map((o, k) => ({ o, k, f: financing(o, caution) }))
    .filter(({ o, f }) => f.apport <= liquid * 0.8 && expectedSalary(o) >= needIncome && (path === 'repreneur' || SECTORS[o.sector].shock <= 0.07))
    .sort((a, b) => b.o.ebe / b.o.price - a.o.ebe / a.o.price);
  const maxCompanies = path === 'repreneur' ? 3 : 2;
  const healthy = p.companies.every((c) => c.cash >= 0 && !c.shock);
  if (ok.length && healthy && p.companies.length < maxCompanies && s.tour >= 3) {
    d.buy = { offer: ok[0].k, caution, self: p.companies.length === 0 };
    d.invest = {}; // l'apport passe avant les placements
    let need = ok[0].f.apport - p.cash + 1000;
    d.sell = {};
    for (const k of ['livret', 'oblig', 'actions'] as const) {
      const take = Math.min(p.pots[k], Math.max(0, need));
      if (take > 0) { d.sell[k] = take; need -= take; }
    }
  } else if (p.companies.length === 0) {
    const weak = (['mgmt', 'com', 'fin', 'tech'] as SkillId[]).sort((a, b) => p.skills[a] - p.skills[b])[0];
    if (p.cash > 3000) d.careerAction = { kind: 'formation', skill: weak };
  }
  // Renflouer une société en difficulté si possible
  for (const c of p.companies) if (c.cash < 0) d.inject = { ...(d.inject ?? {}), [c.id]: Math.min(-c.cash + 2000, Math.max(0, p.cash * 0.5)) };
  return d;
}

const stats: Record<Path, { nw: number[]; sc: number[]; bonheur: number; faillites: number; owners: number; cautionDebt: number }> = {
  salarie: { nw: [], sc: [], bonheur: 0, faillites: 0, owners: 0, cautionDebt: 0 },
  repreneur: { nw: [], sc: [], bonheur: 0, faillites: 0, owners: 0, cautionDebt: 0 },
  prudent: { nw: [], sc: [], bonheur: 0, faillites: 0, owners: 0, cautionDebt: 0 },
};
const paths: Path[] = ['salarie', 'repreneur', 'prudent'];
for (let n = 0; n < N; n++) {
  const s = createGame({ mode: 'adulte', expert: true, seed: 9000 + n, fairStart: true,
    players: paths.map((x) => ({ name: x, isBot: true, strategy: 'equilibre' as const, profileId: 'salarie' })) });
  const fails = [0, 0, 0];
  for (;;) {
    paths.forEach((x, i) => applyDecision(s, i, decide(s, i, x)));
    resolveTurn(s);
    if (s.phase === 'over') break;
    nextTurn(s);
    s.players.forEach((p, i) => { fails[i] += p.current!.bankrupt?.length ?? 0; });
  }
  s.players.forEach((p: Player, i) => {
    const st = stats[paths[i]];
    st.nw.push(netWorth(p) / s.priceLevel); st.sc.push(score(s, p).total); st.bonheur += p.bonheur;
    st.faillites += fails[i] > 0 ? 1 : 0; st.owners += p.companies.length > 0 || fails[i] > 0 ? 1 : 0;
    st.cautionDebt += p.debts.filter((d) => d.label.startsWith('Caution')).length > 0 ? 1 : 0;
  });
}
const q = (a: number[], f: number) => { const b = [...a].sort((x, y) => x - y); return Math.round(b[Math.floor(b.length * f)]); };
const mean = (a: number[]) => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
console.log(`${N} vies, profil Salarié, allocation équilibrée`);
console.log('parcours    | patrimoine réel : p10 / médiane / moyenne / p90 | score méd | bonheur | a connu une faillite | dette de caution');
for (const x of paths) {
  const st = stats[x];
  console.log(`${x.padEnd(11)} | ${q(st.nw, 0.1).toLocaleString('fr-FR')} / ${q(st.nw, 0.5).toLocaleString('fr-FR')} / ${mean(st.nw).toLocaleString('fr-FR')} / ${q(st.nw, 0.9).toLocaleString('fr-FR')} | ${q(st.sc, 0.5)} | ${(st.bonheur / N).toFixed(0)} | ${((st.faillites / N) * 100).toFixed(0)} % | ${((st.cautionDebt / N) * 100).toFixed(0)} % | patron ${((st.owners / N) * 100).toFixed(0)} %`);
}
