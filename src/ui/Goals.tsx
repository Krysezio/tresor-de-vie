import { useState } from 'react';
import { MODE, getProfile, objectiveChoices, type GameState } from '../engine';
import { Avatar, TopBar, avatarOf, isKid, money } from './shared';
import { Listen } from './speech';

const HORIZON = {
  adulte: ['Un projet proche', 'Un grand projet', 'Ton but pour la fin de ta vie active'],
  enfant: ['Un projet proche', 'Un grand projet', 'Ton but pour tes 22 ans'],
};

/** Chaque joueur choisit ses trois objectifs de vie avant de commencer : il les connaît à l'avance. */
export function Goals({ state, slot, step, steps, onDone }: {
  state: GameState; slot: number; step: number; steps: number; onDone: (ids: string[]) => void;
}) {
  const p = state.players[slot];
  const kid = isKid(state);
  const pools = objectiveChoices(state, p.profileId);
  const [picked, setPicked] = useState<string[]>(p.objectives.map((o) => o.id));
  const c = avatarOf(state, slot);
  const startAge = MODE[state.config.mode].startAge;
  const profile = getProfile(p.profileId);

  return (
    <div className="app">
      <TopBar state={state} />
      <section className="panel">
        <div className="handoff" style={{ alignItems: 'start' }}>
          {c ? <img className="body" src={c.body} alt={c.name} style={{ height: 200 }} /> : <Avatar state={state} slot={slot} large />}
          <div style={{ display: 'grid', gap: 10 }}>
            <span className="label">Joueur {step + 1} sur {steps} · tes projets de vie</span>
            <h1>{p.name}, que veux-tu réussir ?</h1>
            <p className="muted">Ta situation de départ : <strong>{profile.name}</strong>. {profile.story}</p>
            <p>{kid
              ? 'Choisis un projet dans chaque ligne. Tu les connais dès maintenant : à toi de mettre tes pièces de côté au bon moment.'
              : 'Choisis un objectif par ligne. Ils sont fixés dès aujourd\u2019hui : à toi d\u2019organiser ton épargne pour que l\u2019argent soit là à la bonne date.'}</p>
            <div><Listen text={`${p.name}, choisis tes projets de vie. ${pools.map((pool, i) => `${HORIZON[state.config.mode][i]} : ${pool.map((o) => o.label).join(', ou ')}.`).join(' ')}`} /></div>
          </div>
        </div>
      </section>

      <div className="goals">
        {pools.map((pool, i) => (
          <section className="panel goal-row" key={i}>
            <h3>{HORIZON[state.config.mode][i]}</h3>
            <div className="options">
              {pool.map((o) => (
                <button key={o.id} className={`option ${picked[i] === o.id ? 'selected' : ''}`} aria-pressed={picked[i] === o.id}
                  onClick={() => setPicked((x) => x.map((v, k) => (k === i ? o.id : v)))}>
                  <strong>{o.label}</strong>
                  <span className="small muted num">Tour {o.tour} · à {startAge + o.tour - 1} ans</span>
                  <span className="cost num">{o.kind === 'liberte' ? `Jauge à ${o.amount} %` : `${money(state, o.amount)}${o.kind === 'depense' ? ' disponibles à cette date' : ' de patrimoine'}`}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button className="primary" onClick={() => onDone(picked)}>{step + 1 < steps ? 'Valider et passer au joueur suivant' : 'Valider et commencer'}</button>
      </div>
    </div>
  );
}
