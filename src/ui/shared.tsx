import { Fragment } from 'react';
import {
  BASKET, CAREERS, DISCOVERY, IMMO_ENTRY_FEE, MODE, POTS, REGIME_LABEL, activeEffects, expectedReturn, fmt, getProfile,
  liberte, netWorth,
  worstYear, type GameState, type Player, type PotId,
} from '../engine';
import { characterById } from './characters';
import { PotIcon } from './icons';
import { Listen } from './speech';

export const isKid = (s: GameState) => s.config.mode === 'enfant';
export const money = (s: GameState, x: number) => fmt(s, x);
export const potName = (s: GameState, id: PotId) => {
  const m = POTS.find((p) => p.id === id)!;
  return isKid(s) ? m.enfant : m.adulte;
};
export const potHint = (s: GameState, id: PotId) => {
  const m = POTS.find((p) => p.id === id)!;
  return isKid(s) ? m.hint.enfant : m.hint.adulte;
};
/** Le vrai nom n'est affiché sous l'image qu'à partir de 10 ans (5 pots). */
export const showRealName = (s: GameState) => isKid(s) && !s.config.smallKid;
export const realName = (id: PotId) => POTS.find((p) => p.id === id)!.vrai;
export const age = (s: GameState) => MODE[s.config.mode].startAge + s.tour - 1;
export const regimeLabel = (s: GameState, t: number) => REGIME_LABEL[s.market[t - 1].regime][s.config.mode];
export const pct = (x: number, digits = 0) => `${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x).toFixed(digits).replace('.', ',')}\u00a0%`;

export function avatarOf(s: GameState, slot: number) {
  return characterById(s.config.players[slot]?.avatar);
}

export function Avatar({ state, slot, large }: { state: GameState; slot: number; large?: boolean }) {
  const c = avatarOf(state, slot);
  const p = state.players[slot];
  if (c) return <img className={`avatar ${large ? 'lg' : ''}`} src={c.head} alt="" />;
  return <span className={`avatar bot ${large ? 'lg' : ''}`} aria-hidden="true">{p.isBot ? '◎' : p.name.slice(0, 1).toUpperCase()}</span>;
}

export function Timeline({ state }: { state: GameState }) {
  return (
    <div className="timeline" aria-label={`Tour ${state.tour} sur ${state.turns}`}>
      {Array.from({ length: state.turns }, (_, i) => {
        const t = i + 1;
        const past = t < state.tour || (t === state.tour && state.phase !== 'decisions');
        const cls = t === state.tour ? 'now' : past ? (state.market[i].regime === 'krach' ? 'krach' : 'past') : '';
        return <span key={t} className={cls} />;
      })}
    </div>
  );
}

export function TopBar({ state, right }: { state: GameState; right?: React.ReactNode }) {
  const kid = isKid(state);
  return (
    <header className="topbar">
      <div className="row" style={{ gap: 18 }}>
        <div className="brand"><span className="coin" />Trésor de Vie</div>
        <div style={{ display: 'grid', gap: 4 }}>
          <span className="label num">Tour {state.tour} / {state.turns} · {age(state)} ans{kid ? '' : ` · indice des prix ${state.priceLevel.toFixed(2).replace('.', ',')}`}</span>
          <Timeline state={state} />
        </div>
      </div>
      {right}
    </header>
  );
}

export function Gauges({ state, p }: { state: GameState; p: Player }) {
  const kid = isKid(state);
  const lib = liberte(state, p);
  const profile = getProfile(p.profileId);
  return (
    <div className="panel">
      <div className="who">
        <Avatar state={state} slot={p.slot} large />
        <div style={{ display: 'grid', gap: 2, minWidth: 0 }}>
          <span className="label">{p.name}</span>
          <h3>{profile.name}</h3>
        </div>
      </div>
      <p className="small muted">{profile.story}</p>
      <LifeSummary state={state} p={p} />
      <div className="ledger num">
        <span>Patrimoine net</span><strong>{money(state, netWorth(p))}</strong>
        {p.debts.length > 0 && (<><span className="muted">dont dettes</span><span className="muted">{money(state, -p.debts.reduce((s, d) => s + d.principal, 0))}</span></>)}
        {p.home > 0 && (<><span className="muted">{profile.home?.label ?? 'Résidence'}</span><span className="muted">{money(state, p.home)}</span></>)}
        {p.business > 0 && (<><span className="muted">Ton entreprise</span><span className="muted">{money(state, p.business)}</span></>)}
      </div>
      <div className="gauge">
        <div className="row between"><span className="label">{kid ? 'Ton argent travaille' : 'Liberté financière'}</span><strong className="num">{Math.round(lib)} %</strong></div>
        <div className="bar gain"><i style={{ width: `${Math.min(100, lib)}%` }} /></div>
        <p className="small muted">{kid ? 'Ce que tes placements te donnent, comparé à ton argent de poche.' : 'Revenus de tes placements ÷ tes dépenses de vie. À 100 %, tu es libre.'}</p>
      </div>
      <div className="gauge">
        <div className="row between"><span className="label">Bonheur</span><strong className="num">{Math.round(p.bonheur)}</strong></div>
        <div className={`bar ${p.bonheur < 30 ? 'loss' : ''}`}><i style={{ width: `${p.bonheur}%` }} /></div>
        {p.bonheur < 30 && <p className="small" style={{ color: 'var(--loss)' }}>{kid ? 'Attention : sous 30, tes objectifs comptent moitié moins.' : 'Sous 30 en fin de partie, tes objectifs comptent moitié moins.'}</p>}
      </div>
      <div className="gauge">
        <div className="row between"><span className="label">{kid ? 'Orage' : 'Stress'}</span><strong className="num">{Math.round(p.currentDD)} %</strong></div>
        <div className="bar loss"><i style={{ width: `${Math.min(100, p.currentDD)}%` }} /></div>
        <p className="small muted">{kid ? 'De combien tes placements sont tombés depuis leur plus haut.' : `Baisse depuis le plus haut. Pire baisse subie : ${Math.round(p.maxDD)} %.`}</p>
      </div>
      <div className="gauge">
        <span className="label">Panier de courses</span>
        <div className="basket num">
          {BASKET[state.config.mode].map((b) => (
            <Fragment key={b.label}><span>{b.label}</span><span>{kid ? `${Math.round(b.price * state.priceLevel)} p.` : `${(b.price * state.priceLevel).toFixed(2).replace('.', ',')} €`}</span></Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Métier, famille et effets en cours : ce qui change le revenu, les dépenses et le bonheur. */
export function LifeSummary({ state, p }: { state: GameState; p: Player }) {
  const kid = isKid(state);
  const c = p.career ? CAREERS[p.career] : undefined;
  const fx = activeEffects(p, state.tour).concat(p.effects.filter((e) => e.from > state.tour));
  if (!c && fx.length === 0) return null;
  const mood = (x: number) => (x > 0 ? `sérénité + ${String(x).replace('.', ',')}` : x < 0 ? `stress ${String(x).replace('.', ',').replace('-', '− ')}` : '');
  return (
    <div className="life">
      {c && (
        <div className="life-row">
          <span className="label">Métier</span>
          <span><strong>{c.label}</strong>{c.cycle ? ' · revenu variable' : ' · revenu stable'}{c.bonheur ? ` · ${mood(c.bonheur)} par an` : ''}</span>
        </div>
      )}
      {!kid && (p.couple || p.children > 0) && (
        <div className="life-row">
          <span className="label">Famille</span>
          <span>{p.couple ? 'En couple' : 'Seul'}{p.children > 0 ? ` · ${p.children} enfant${p.children > 1 ? 's' : ''} (bonheur + 1 par an)` : ''}</span>
        </div>
      )}
      {fx.length > 0 && (
        <div className="chips">
          {fx.map((e, i) => (
            <span className="tag" key={i}>{e.label}{e.from > state.tour ? ` · dès le tour ${e.from}` : e.to < 90 ? ` · jusqu\u2019au tour ${e.to}` : ''}</span>
          ))}
        </div>
      )}
    </div>
  );
}

export function Objectives({ state, p }: { state: GameState; p: Player }) {
  return (
    <div className="panel">
      <span className="label">Objectifs de vie</span>
      {p.objectives.map((o) => {
        const r = p.results[o.id];
        const amount = o.kind === 'liberte' ? `${o.amount} %` : money(state, o.amount * state.priceLevel);
        return (
          <div key={o.id} className="objective">
            <span className="obj-tour num">T{o.tour}</span>
            <div style={{ minWidth: 0 }}>
              <div>{o.label}</div>
              <div className="small muted num">{o.kind === 'liberte' ? `Jauge à ${amount}` : `${amount} ${o.kind === 'depense' ? 'disponibles à cette date' : 'de patrimoine net'} (en valeur d\u2019aujourd\u2019hui)`}</div>
            </div>
            {r ? <span className={`tag ${r.done ? 'good' : 'bad'}`}>{r.done ? 'Atteint' : `${Math.round(r.ratio * 100)} %`}</span> : <span className="tag">À venir</span>}
          </div>
        );
      })}
    </div>
  );
}

/** Exemple chiffré : ce que devient une petite somme placée, en moyenne et la pire année. */
function Example({ state, id }: { state: GameState; id: PotId }) {
  const kid = isKid(state);
  const start = kid ? 10 : 1000;
  const years = kid ? 5 : 10;
  const grow = (k: PotId) => {
    const fee = k === 'immo' ? 1 - IMMO_ENTRY_FEE : 1;
    return start * fee * Math.pow(1 + expectedReturn(k) / 100, years);
  };
  const mean = grow(id);
  const ref = grow('livret');
  const worst = start * (1 + worstYear(id) / 100);
  const rows = [
    ...(id !== 'livret' ? [{ label: kid ? 'Dans la Tirelire' : 'Sur le livret', v: ref, cls: 'flat' }] : []),
    { label: kid ? 'En moyenne' : 'En moyenne', v: mean, cls: 'gain' },
  ];
  const max = Math.max(...rows.map((r) => r.v), start);
  const fmtv = (v: number) => (kid ? `${Math.round(v)} pièces` : `${Math.round(v).toLocaleString('fr-FR')} €`);
  return (
    <div className="example">
      <span className="label">{kid ? `Exemple : ${start} pièces rangées pendant ${years} tours` : `Exemple : ${start.toLocaleString('fr-FR')} € placés pendant ${years} ans`}</span>
      {rows.map((r) => (
        <div className="example-row num" key={r.label}>
          <span>{r.label}</span>
          <div className={`bar ${r.cls}`}><i style={{ width: `${(r.v / max) * 100}%` }} /></div>
          <strong style={{ textAlign: 'right' }}>{fmtv(r.v)}</strong>
        </div>
      ))}
      {id !== 'livret' && (
        <p className="small muted num">
          {kid
            ? `La pire saison, tes ${start} pièces peuvent tomber à ${Math.round(worst)}.`
            : `La pire année du jeu, ces ${start.toLocaleString('fr-FR')} € peuvent tomber à ${Math.round(worst).toLocaleString('fr-FR')} € (${pct(worstYear(id))}).`}
          {id === 'immo' ? (kid ? ' Il faut aussi payer des frais en achetant.' : ' Frais d\u2019achat de 8 % inclus dans la moyenne.') : ''}
        </p>
      )}
    </div>
  );
}

/** Fiche découverte d'un placement. */
export function Fiche({ state, id, fresh, onClose }: { state: GameState; id: PotId; fresh?: boolean; onClose: () => void }) {
  const kid = isKid(state);
  const f = DISCOVERY[id][state.config.mode];
  const title = potName(state, id);
  const reading = `${title}. ${f.vrai} C'est quoi ? ${f.quoi} Comment ça rapporte ? ${f.rapporte} Le risque : ${f.risque} Quand l'utiliser ? ${f.quand}`;
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="fiche-title" onClick={onClose}>
      <div className="modal fiche pop" onClick={(e) => e.stopPropagation()}>
        <div className="fiche-head">
          <PotIcon id={id} />
          <div style={{ display: 'grid', gap: 4 }}>
            <span className="label">{fresh ? (kid ? 'Nouveau pot !' : 'Nouveau placement') : 'Fiche découverte'}</span>
            <h2 id="fiche-title">{title}</h2>
          </div>
        </div>
        <p className="fiche-vrai"><b>{kid ? 'En vrai : ' : 'Dans la vraie vie : '}</b>{f.vrai}</p>
        <div className="fiche-grid">
          <div className="fiche-cell"><span className="label">C'est quoi ?</span><p>{f.quoi}</p></div>
          <div className="fiche-cell"><span className="label">Comment ça rapporte ?</span><p>{f.rapporte}</p></div>
          <div className="fiche-cell"><span className="label">Le risque</span><p>{f.risque}</p></div>
          <div className="fiche-cell"><span className="label">Quand l'utiliser ?</span><p>{f.quand}</p></div>
        </div>
        <Example state={state} id={id} />
        <div className="row between">
          <Listen text={reading} label="Écouter la fiche" />
          <button className="primary" onClick={onClose}>{fresh ? (kid ? 'J\u2019ai compris' : 'Compris') : 'Fermer'}</button>
        </div>
      </div>
    </div>
  );
}
