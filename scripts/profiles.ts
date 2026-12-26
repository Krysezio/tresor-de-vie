/** Équilibre des profils : score moyen de la stratégie équilibrée par profil de départ. */
import { netWorth, playOut, profilesFor, score, type Mode } from '../src/engine';
const N = Number(process.argv[2] ?? 1000);
for (const mode of ['adulte', 'enfant'] as Mode[]) {
  console.log(`\n${mode} — score moyen (équilibré / livret) et patrimoine réel médian (équilibré)`);
  for (const pr of profilesFor(mode)) {
    const sc = { eq: 0, li: 0 }; const nw: number[] = [];
    for (let i = 0; i < N; i++) {
      const s = playOut({ mode, seed: 50000 + i, fairStart: false, players: [
        { name: 'e', isBot: true, strategy: 'equilibre', profileId: pr.id },
        { name: 'l', isBot: true, strategy: 'livret', profileId: pr.id }] });
      sc.eq += score(s, s.players[0]).total; sc.li += score(s, s.players[1]).total;
      nw.push(netWorth(s.players[0]) / s.priceLevel);
    }
    nw.sort((a, b) => a - b);
    console.log(`${pr.name.padEnd(22)} ×${pr.multiplier}  ${String(Math.round(sc.eq / N)).padStart(4)} / ${String(Math.round(sc.li / N)).padStart(4)}   ${Math.round(nw[N >> 1]).toLocaleString('fr-FR')}`);
  }
}
