/** Calcule le multiplicateur de chaque profil : score cible ÷ score brut moyen de la stratégie équilibrée. */
import { playOut, profilesFor, score, type Mode } from '../src/engine';
const N = Number(process.argv[2] ?? 3000);
for (const mode of ['adulte', 'enfant'] as Mode[]) {
  const raw = profilesFor(mode).map((pr) => {
    let sum = 0;
    for (let i = 0; i < N; i++) {
      const s = playOut({ mode, seed: 70000 + i, fairStart: false, players: [{ name: 'e', isBot: true, strategy: 'equilibre', profileId: pr.id }] });
      const sc = score(s, s.players[0]);
      sum += (sc.objectivePoints + sc.liberte + sc.bonheurPoints) * sc.bonheurFactor - sc.stressPenalty;
    }
    return { id: pr.id, name: pr.name, raw: sum / N };
  });
  const ref = raw.find((r) => r.id === (mode === 'adulte' ? 'salarie' : 'econome'))!.raw;
  console.log(`\n${mode} (référence ${Math.round(ref)})`);
  for (const r of raw) console.log(`${r.id.padEnd(16)} brut ${Math.round(r.raw)}  → ×${(Math.round((ref / r.raw) * 20) / 20).toFixed(2)}`);
}
