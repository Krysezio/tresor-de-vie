import { useEffect, useState } from 'react';
import {
  IMMO_KINDS, QUIZ, REGIMES, REGIME_STORIES, canPanic, getProfile, netWorth, openPots, type GameState, type QuizQuestion,
} from '../engine';
import { rng } from '../engine/rng';
import { Avatar, TopBar, isKid, money, pct, potName, regimeLabel } from './shared';
import { Listen } from './speech';

export function MarketCard({ state }: { state: GameState }) {
  const kid = isKid(state);
  const m = state.market[state.tour - 1];
  const R = REGIMES[m.regime];
  const stories = REGIME_STORIES[m.regime][state.config.mode];
  const story = stories[m.story % stories.length];
  const open = openPots(state);
  const arrow = (x: number) => (x > 0.5 ? '↑' : x < -0.5 ? '↓' : '→');
  return (
    <section className={`market ${m.regime}`}>
      <span className="label" style={{ color: 'rgba(255,255,255,0.85)' }}>Carte Marché · la même pour tout le monde</span>
      <h2>{regimeLabel(state, state.tour)}</h2>
      <p style={{ fontSize: '1.1rem', maxWidth: '60ch' }}>{story}</p>
      <Listen text={`${regimeLabel(state, state.tour)}. ${story}`} />
      <div className="returns num">
        {kid ? (
          <>
            {open.includes('actions') && <span>{potName(state, 'actions')} {arrow(R.actions + m.noise)}</span>}
            {open.includes('immo') && <span>{potName(state, 'immo')} {arrow(R.immo)}</span>}
            {open.includes('oblig') && <span>{potName(state, 'oblig')} {arrow(R.oblig)}</span>}
            {open.includes('pe') && <span>{potName(state, 'pe')} {arrow(R.pe + m.noise)}</span>}
            <span>{potName(state, 'livret')} {arrow(R.livret)}</span>
            <span>Prix {arrow(R.inflation)}</span>
          </>
        ) : (
          <>
            <span>Actions {pct(R.actions + m.noise)}</span>
            <span>Location longue {pct(R.immo)} + loyer 3,5 %</span>
            {open.includes('immoCourt') && <span>Courte durée : loyer {pct((IMMO_KINDS.immoCourt.rentCycle![m.regime]) * 6, 1)}</span>}
            {open.includes('immoCom') && <span>Local commercial {pct((IMMO_KINDS.immoCom.valo as Record<string, number>)[m.regime])} + loyer 7 %</span>}
            {open.includes('oblig') && <span>Obligations {pct(R.oblig)}</span>}
            {open.includes('pe') && <span>Private equity {pct(R.pe + m.noise)}</span>}
            <span>Livret {pct(R.livret, 1)}</span>
            {open.includes('spec') && <span>Crypto {pct(m.spec)}</span>}
            <span>Inflation {pct(R.inflation)}</span>
          </>
        )}
      </div>
    </section>
  );
}

function PanicModal({ state, slot, onChoice }: { state: GameState; slot: number; onChoice: (sell: boolean) => void }) {
  const kid = isKid(state);
  const p = state.players[slot];
  const [left, setLeft] = useState(10);
  useEffect(() => {
    if (left <= 0) { onChoice(false); return; }
    const id = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(id);
  }, [left, onChoice]);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="panic-title">
      <div className="modal shake">
        <div className="who"><Avatar state={state} slot={slot} large /><span className="label">{p.name}</span></div>
        <h2 id="panic-title">{kid ? 'La tempête fait rage. Tu reprends tout ?' : 'Tout le monde vend. Tu vends aussi ?'}</h2>
        <p>{kid ? `Ton Verger vaut maintenant ${money(state, p.pots.actions)}. Tu peux tout remettre dans ta Tirelire.` : `Tes actions et cryptos valent maintenant ${money(state, p.pots.actions + p.pots.spec)}. Tu peux tout vendre et mettre l\u2019argent sur ton livret.`}</p>
        <div className="countdown num" aria-live="polite">{left}</div>
        <div className="row between">
          <button className="danger" onClick={() => onChoice(true)}>{kid ? 'Tout reprendre' : 'Tout vendre'}</button>
          <button className="primary" onClick={() => onChoice(false)}>{kid ? 'J\u2019attends' : 'Je garde'}</button>
        </div>
      </div>
    </div>
  );
}

export function Reveal({ state, humans, onPanic, onContinue }: {
  state: GameState;
  humans: number[];
  onPanic: (slot: number) => void;
  onContinue: () => void;
}) {
  const [asked, setAsked] = useState<number[]>([]);
  const pending = humans.find((s) => !asked.includes(s) && canPanic(state, state.players[s]));
  const kid = isKid(state);
  const ranked = [...state.players].sort((a, b) => netWorth(b) - netWorth(a));

  return (
    <div className="app">
      <TopBar state={state} />
      <MarketCard state={state} />
      <section className="results">
        {ranked.map((p) => {
          const log = p.log[p.log.length - 1];
          const r = log.portfolioReturn;
          return (
            <div className="result" key={p.slot}>
              <div className="who">
                <Avatar state={state} slot={p.slot} />
                <div style={{ minWidth: 0 }}>
                  <strong style={{ fontFamily: 'var(--display)', fontSize: '1.15rem' }}>{p.name}</strong>
                  <span className="small muted"> · {getProfile(p.profileId).name}</span>
                </div>
              </div>
              <div className="num" style={{ textAlign: 'right' }}>
                <strong>{money(state, netWorth(p))}</strong>
                {r !== null && <div className={`small delta ${r < 0 ? 'neg' : ''}`}>{kid ? (r >= 0 ? `+ ${money(state, log.gain)}` : money(state, log.gain)) : `${pct(r, 1)} · ${money(state, log.gain)}`}</div>}
              </div>
              {log.objectivesDue.map(({ objective, result }) => (
                <div key={objective.id} className={`card ${result.done ? 'good' : 'bad'}`} style={{ gridColumn: '1 / -1' }}>
                  <span className="kind">Objectif du tour {objective.tour}</span>
                  <strong>{objective.label} : {result.done ? 'atteint' : `${Math.round(result.ratio * 100)} % seulement`}</strong>
                </div>
              ))}
              {log.panicSold > 0 && <p className="small" style={{ gridColumn: '1 / -1', color: 'var(--loss)' }}>{kid ? 'A tout repris pendant la tempête.' : `A vendu ${money(state, log.panicSold)} au plus bas.`}</p>}
              {!p.isBot && (
                <div className="why">
                  <p><b>Pourquoi ? </b>{log.why}</p>
                  <Listen text={`${p.name}. ${log.why}`} />
                </div>
              )}
            </div>
          );
        })}
      </section>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button className="primary" disabled={pending !== undefined} onClick={onContinue}>{state.phase === 'over' ? 'Voir le bilan' : 'Année suivante'}</button>
      </div>
      {pending !== undefined && (
        <PanicModal key={pending} state={state} slot={pending} onChoice={(sell) => { if (sell) onPanic(pending); setAsked((a) => [...a, pending]); }} />
      )}
    </div>
  );
}

/** Trois questions par quiz, sans jamais reposer la même question dans une partie. */
export function pickQuiz(state: GameState): QuizQuestion[] {
  const bank = QUIZ[state.config.mode];
  const r = rng(state.config.seed, 'quiz');
  const order = [...bank.keys()].map((i) => ({ i, k: r.next() })).sort((a, b) => a.k - b.k).map((x) => x.i);
  const n = Math.floor(state.tour / 5) - 1;
  const start = (n * 3) % bank.length;
  return [0, 1, 2].map((j) => bank[order[(start + j) % bank.length]]);
}

export function Quiz({ state, onDone }: { state: GameState; onDone: (correct: number) => void }) {
  const [questions] = useState(() => pickQuiz(state));
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const q = questions[i];
  const choose = (k: number) => {
    if (picked !== null) return;
    setPicked(k);
    if (k === q.answer) setCorrect((c) => c + 1);
  };
  const next = () => {
    if (i === questions.length - 1) onDone(correct);
    else { setI(i + 1); setPicked(null); }
  };
  return (
    <div className="app">
      <TopBar state={state} />
      <section className="panel" style={{ maxWidth: 680, width: '100%', justifySelf: 'center' }}>
        <span className="label">Quiz en famille · question {i + 1} sur {questions.length} · + 2 de bonheur par bonne réponse</span>
        <h2>{q.q}</h2>
        <Listen text={`${q.q} ${q.options.join(' ? ')} ?`} label="Écouter la question" />
        <div style={{ display: 'grid', gap: 8 }}>
          {q.options.map((o, k) => (
            <button key={o} className={`quiz-option ${picked !== null && k === q.answer ? 'right' : ''} ${picked === k && k !== q.answer ? 'wrong' : ''}`} onClick={() => choose(k)}>{o}</button>
          ))}
        </div>
        {picked !== null && <div className="why"><p><b>{picked === q.answer ? 'Bien vu. ' : 'Pas tout à fait. '}</b>{q.why}</p><Listen text={q.why} /></div>}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="primary" disabled={picked === null} onClick={next}>{i === questions.length - 1 ? 'Continuer' : 'Question suivante'}</button>
        </div>
      </section>
    </div>
  );
}
