import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  applyDecision, applyPanic, applyQuizBonus, botDecision, botPanics, canPanic, chooseObjectives, createGame, isQuizTurn,
  nextTurn, resolveTurn, type Decision, type GameState,
} from './engine';
import { End } from './ui/End';
import { Goals } from './ui/Goals';
import { Quiz, Reveal } from './ui/Reveal';
import { Setup, defaultSetup, toConfig, type SetupValue } from './ui/Setup';
import { TopBar, avatarOf } from './ui/shared';
import { stopSpeaking } from './ui/speech';
import { Turn } from './ui/Turn';
import { Online, forgetOnline, savedOnline } from './net/online';
import { OnlineGame } from './net/OnlineGame';

const LOCAL = 'tdv-partie';
/** Partie sur un seul écran enregistrée sur l'appareil (l'appli peut être fermée à tout moment). */
export function loadLocal(): Saved | undefined {
  try { const v = localStorage.getItem(LOCAL); return v ? (JSON.parse(v) as Saved) : undefined; } catch { return undefined; }
}
const saveLocal = (x: Saved) => { try { localStorage.setItem(LOCAL, JSON.stringify(x)); } catch { /* stockage indisponible */ } };

const joinFromUrl = () => { try { return new URL(location.href).searchParams.get('partie') ?? undefined; } catch { return undefined; } };

type Stage = 'setup' | 'goals' | 'handoff' | 'turn' | 'reveal' | 'quiz' | 'end';

export interface Saved {
  setup: SetupValue;
  game: GameState | null;
  stage: Stage;
  humanIdx: number;
}

declare global {
  interface Window { claude?: { hot?: { snapshot?: (fn: () => unknown) => void; data?: unknown; ready?: (fn: (d: unknown) => void) => void } } }
}

export default function App({ saved }: { saved?: Saved }) {
  const [setup, setSetup] = useState<SetupValue>({ ...defaultSetup(), ...(saved?.setup ?? {}) });
  const game = useRef<GameState | null>(saved?.game ?? null);
  const [stage, setStage] = useState<Stage>(saved?.stage ?? 'setup');
  const [humanIdx, setHumanIdx] = useState(saved?.humanIdx ?? 0);
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const [online, setOnline] = useState<Online | null>(null);
  const [onlineSaved, setOnlineSaved] = useState(savedOnline);

  const latest = useRef<Saved>({ setup, game: game.current, stage, humanIdx });
  latest.current = { setup, game: game.current, stage, humanIdx };
  useEffect(() => { window.claude?.hot?.snapshot?.(() => latest.current); }, []);
  useEffect(() => { window.scrollTo({ top: 0 }); stopSpeaking(); }, [stage, humanIdx]);
  useEffect(() => { saveLocal(latest.current); });

  const humans = game.current ? game.current.players.filter((p) => !p.isBot).map((p) => p.slot) : [];

  const finishDecisions = (g: GameState) => {
    g.players.forEach((p, i) => { if (p.isBot) applyDecision(g, i, botDecision(g, i)); });
    resolveTurn(g);
    g.players.forEach((p, i) => { if (p.isBot && botPanics(p) && canPanic(g, p)) applyPanic(g, i); });
    setStage('reveal');
  };

  const toFirstHuman = (g: GameState) => {
    const hs = g.players.filter((p) => !p.isBot);
    setHumanIdx(0);
    if (hs.length === 0) finishDecisions(g);
    else setStage(hs.length > 1 ? 'handoff' : 'turn');
  };

  const start = (v: SetupValue) => {
    setSetup(v);
    const g = createGame(toConfig(v));
    game.current = g;
    setHumanIdx(0);
    if (g.players.some((p) => !p.isBot)) setStage('goals');
    else toFirstHuman(g);
  };

  const onGoals = (ids: string[]) => {
    const g = game.current!;
    chooseObjectives(g, humans[humanIdx], ids);
    if (humanIdx + 1 < humans.length) setHumanIdx(humanIdx + 1);
    else toFirstHuman(g);
    bump();
  };

  const onDecision = (d: Decision) => {
    const g = game.current!;
    applyDecision(g, humans[humanIdx], d);
    if (humanIdx + 1 < humans.length) {
      setHumanIdx(humanIdx + 1);
      setStage('handoff');
    } else {
      finishDecisions(g);
    }
    bump();
  };

  const advance = () => {
    const g = game.current!;
    nextTurn(g);
    toFirstHuman(g);
    bump();
  };

  const onContinue = () => {
    const g = game.current!;
    if (g.phase === 'over') setStage('end');
    else if (isQuizTurn(g) && humans.length > 0) setStage('quiz');
    else advance();
  };

  const onPanic = useCallback((slot: number) => { applyPanic(game.current!, slot); bump(); }, []);

  const newSeed = () => 1 + Math.floor(Math.random() * 99999);
  const exitOnline = () => { setOnline(null); setOnlineSaved(savedOnline()); };
  if (online) return <OnlineGame online={online} newConfig={(c) => ({ ...c, seed: newSeed() })} onExit={exitOnline} />;

  const g = game.current;
  if (stage === 'setup' || !g) {
    const resume = onlineSaved && (
      <section className="panel">
        <h2>Partie en ligne en cours</h2>
        <p className="small muted">Code <strong className="num">{onlineSaved.code}</strong>{onlineSaved.host ? ' · tu en es l’hôte : sans toi, la partie est en pause.' : ''}</p>
        <div className="row">
          <button className="primary" onClick={async () => {
            const o = onlineSaved.host ? await Online.resumeHost() : await Online.join(onlineSaved.code, onlineSaved.name);
            if (o) setOnline(o);
          }}>Reprendre</button>
          <button onClick={() => { forgetOnline(); setOnlineSaved(null); }}>Abandonner</button>
        </div>
      </section>
    );
    return (
      <Setup initial={setup} onStart={start} joinCode={joinFromUrl()} resume={resume || undefined}
        onOnline={async (v) => { setSetup(v); setOnline(await Online.host(v.humans[0]?.name ?? 'Hôte', toConfig(v))); }}
        onJoin={async (code, name) => setOnline(await Online.join(code, name))} />
    );
  }

  if (stage === 'goals') {
    return <Goals key={humans[humanIdx]} state={g} slot={humans[humanIdx]} step={humanIdx} steps={humans.length} onDone={onGoals} />;
  }
  if (stage === 'handoff') {
    const slot = humans[humanIdx];
    const p = g.players[slot];
    const c = avatarOf(g, slot);
    return (
      <div className="app">
        <TopBar state={g} />
        <section className="panel" style={{ paddingBlock: 40 }}>
          <div className="handoff">
            {c && <img className="body pop" src={c.body} alt={c.name} />}
            <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
              <span className="label">Tour {g.tour} · joueur {humanIdx + 1} sur {humans.length}</span>
              <h1>À toi, {p.name}</h1>
              <p className="muted">Les autres joueurs détournent les yeux.</p>
              <button className="primary" onClick={() => setStage('turn')}>C'est moi, je joue</button>
            </div>
          </div>
        </section>
      </div>
    );
  }
  if (stage === 'turn') return <Turn key={`${g.tour}-${humans[humanIdx]}`} state={g} slot={humans[humanIdx]} onDone={onDecision} />;
  if (stage === 'reveal') return <Reveal key={g.tour} state={g} humans={humans} onPanic={onPanic} onContinue={onContinue} />;
  if (stage === 'quiz') {
    return <Quiz key={g.tour} state={g} onDone={(c) => { humans.forEach((s) => applyQuizBonus(g, s, c)); advance(); }} />;
  }
  return (
    <End
      state={g}
      onReplay={() => start({ ...setup })}
      onNew={() => { game.current = null; setSetup({ ...setup, seed: newSeed() }); setStage('setup'); }}
    />
  );
}
