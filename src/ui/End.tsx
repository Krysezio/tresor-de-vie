import { useMemo } from 'react';
import { getProfile, mirror, netWorth, score, type GameState, type StrategyId } from '../engine';
import { Avatar, avatarOf, isKid, money } from './shared';

const COLORS = ['var(--gold)', 'var(--gain)', 'var(--focus)', 'var(--loss)', 'var(--ink-2)', 'var(--ink)', '#9b59d0', '#d0598f', '#3aa7b8'];

function WealthChart({ state }: { state: GameState }) {
  const W = 680; const H = 280; const L = 64; const R = 16; const T = 16; const B = 32;
  const all = state.players.flatMap((p) => p.history.map((h) => h.netWorth));
  const max = Math.max(1, ...all);
  const min = Math.min(0, ...all);
  const x = (t: number) => L + (t / state.turns) * (W - L - R);
  const y = (v: number) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const ticks = Array.from({ length: 5 }, (_, i) => min + ((max - min) * i) / 4);
  const kid = isKid(state);
  const short = (v: number) => kid ? String(Math.round(v)) : v >= 1e6 ? `${(v / 1e6).toFixed(1).replace('.', ',')} M€` : `${Math.round(v / 1000)} k€`;
  return (
    <div className="scroll-x">
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: 480 }} role="img" aria-label="Évolution du patrimoine net de chaque joueur">
        {state.market.map((m, i) => m.regime === 'krach' ? (
          <g key={i}>
            <rect x={x(i)} y={T} width={x(i + 1) - x(i)} height={H - T - B} fill="var(--loss-soft)" />
            <text x={x(i + 0.5)} y={T + 12} textAnchor="middle">{kid ? 'tempête' : 'krach'}</text>
          </g>
        ) : null)}
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end">{short(v)}</text>
          </g>
        ))}
        {Array.from({ length: Math.floor(state.turns / 5) + 1 }, (_, i) => i * 5).map((t) => (
          <text key={t} x={x(t)} y={H - 10} textAnchor="middle">T{t}</text>
        ))}
        {state.players.map((p, i) => {
          const d = p.history.map((h, k) => `${k ? 'L' : 'M'}${x(h.tour).toFixed(1)} ${y(h.netWorth).toFixed(1)}`).join(' ');
          const last = p.history[p.history.length - 1];
          return (
            <g key={p.slot}>
              <path d={d} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth={p.isBot ? 2 : 3} strokeDasharray={p.isBot ? '5 4' : undefined} />
              <circle cx={x(last.tour)} cy={y(last.netWorth)} r="4" fill={COLORS[i % COLORS.length]} />
            </g>
          );
        })}
      </svg>
      <div className="row small">
        {state.players.map((p, i) => (
          <span key={p.slot} className="row" style={{ gap: 6 }}><i style={{ width: 14, height: 4, borderRadius: 2, background: COLORS[i % COLORS.length], display: 'inline-block' }} />{p.name}</span>
        ))}
      </div>
    </div>
  );
}

function Mirror({ state, slot }: { state: GameState; slot: number }) {
  const p = state.players[slot];
  const kid = isKid(state);
  const rows = useMemo(() => {
    const alt: { label: string; s: StrategyId }[] = [
      { label: kid ? 'Tout dans la Tirelire' : 'Tout sur le livret', s: 'livret' },
      { label: kid ? 'Panaché équilibré' : 'Allocation équilibrée', s: 'equilibre' },
      { label: kid ? 'Tout dans le Verger' : 'Tout en actions', s: 'actions' },
    ];
    const res = alt.map((a) => ({ label: a.label, ...mirror(state.config.mode, state.config.seed, slot, p.profileId, a.s, state.config.smallKid) }));
    return [{ label: 'Tes choix', netWorth: netWorth(p), score: score(state, p).total }, ...res];
  }, [state, slot, p, kid]);
  const max = Math.max(1, ...rows.map((r) => r.netWorth));
  return (
    <div className="panel">
      <div className="who"><Avatar state={state} slot={slot} /><h3>Miroir · {p.name}</h3></div>
      <p className="small muted">La même vie, les mêmes cartes, le même marché. Seule la façon de placer change.</p>
      {rows.map((r, i) => (
        <div className="mirror-bar" key={r.label}>
          <span style={{ fontWeight: i === 0 ? 700 : 400 }}>{r.label}</span>
          <div className="bar gain"><i style={{ width: `${Math.max(0, (r.netWorth / max) * 100)}%`, background: i === 0 ? 'var(--gold)' : undefined }} /></div>
          <span className="num" style={{ fontWeight: i === 0 ? 700 : 400 }}>{money(state, r.netWorth)} · {r.score} pts</span>
        </div>
      ))}
    </div>
  );
}

export function End({ state, onReplay, onNew }: { state: GameState; onReplay: () => void; onNew: () => void }) {
  const kid = isKid(state);
  const ranked = state.players
    .map((p) => ({ p, s: score(state, p) }))
    .sort((a, b) => b.s.total - a.s.total || netWorth(b.p) - netWorth(a.p));
  const winner = ranked[0].p;
  const wc = avatarOf(state, winner.slot);
  return (
    <div className="app">
      <section className={`hero ${wc ? 'winner-hero' : ''}`}>
        {wc && <img src={wc.body} alt={wc.name} />}
        <div style={{ display: 'grid', gap: 12 }}>
          <span className="label">Fin de la partie n° {state.config.seed}</span>
          <h1>{winner.name} remporte la partie</h1>
          <p>{kid ? 'Le gagnant n\u2019est pas forcément le plus riche : c\u2019est celui qui a le mieux réussi ses projets, en restant heureux et sans trop d\u2019orages.' : 'Le score additionne les objectifs atteints, la liberté financière et le bonheur, ajustés de la difficulté du départ et de la plus forte baisse subie.'}</p>
        </div>
      </section>

      <section className="panel">
        <h2>Classement</h2>
        <div className="scroll-x">
          <table className="rank">
            <thead>
              <tr><th>Joueur</th><th>Objectifs</th><th>Liberté</th><th>Bonheur</th><th>× départ</th><th>× bonheur</th><th>− stress</th><th>Score</th><th>Patrimoine</th></tr>
            </thead>
            <tbody>
              {ranked.map(({ p, s }, i) => (
                <tr key={p.slot} className={i === 0 ? 'winner' : ''}>
                  <td><div className="who"><Avatar state={state} slot={p.slot} /><div>{p.name}<div className="small muted">{getProfile(p.profileId).name}</div></div></div></td>
                  <td>{s.objectivePoints}</td>
                  <td>{Math.round(s.liberte)}</td>
                  <td>{s.bonheurPoints}</td>
                  <td>{s.multiplier.toFixed(2).replace('.', ',')}</td>
                  <td>{s.bonheurFactor === 1 ? '1' : '0,5'}</td>
                  <td>{s.stressPenalty}</td>
                  <td><strong>{s.total}</strong></td>
                  <td>{money(state, netWorth(p))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>{kid ? 'Le trésor de chacun au fil des années' : 'Le patrimoine de chacun, année après année'}</h2>
        <WealthChart state={state} />
      </section>

      <div className="grid2">
        {state.players.filter((p) => !p.isBot).map((p) => <Mirror key={p.slot} state={state} slot={p.slot} />)}
      </div>

      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button onClick={onReplay}>Rejouer la même vie</button>
        <button className="primary" onClick={onNew}>Nouvelle partie</button>
      </div>
    </div>
  );
}
