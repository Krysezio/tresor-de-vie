import { useEffect, useState } from 'react';
import type { GameConfig, Mode, StrategyId } from '../engine';
import { characterById, characters, familyUnlocked, onCharactersChange } from './characters';
import { unlockFamily } from './family';
import { cleanRoomCode } from '../net/relay';

/** Rafraîchit le composant quand le paquet famille est déverrouillé. */
export function useCharacters() {
  const [, set] = useState(0);
  useEffect(() => onCharactersChange(() => set((x) => x + 1)), []);
  return characters();
}

function FamilyLock() {
  const [code, setCode] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'wrong'>('idle');
  if (familyUnlocked()) return null;
  const go = async () => {
    setState('busy');
    setState((await unlockFamily(code)) ? 'idle' : 'wrong');
  };
  return (
    <div className="row" style={{ flexWrap: 'wrap' }}>
      <input type="text" placeholder="Code famille" value={code} aria-label="Code famille" autoComplete="off"
        onChange={(e) => { setCode(e.target.value); setState('idle'); }} onKeyDown={(e) => { if (e.key === 'Enter' && code) void go(); }} style={{ maxWidth: 220 }} />
      <button className="chip" disabled={!code || state === 'busy'} onClick={() => void go()}>{state === 'busy' ? 'Ouverture…' : 'Afficher la famille'}</button>
      {state === 'wrong' && <span className="small" style={{ color: 'var(--loss)' }}>Code incorrect.</span>}
    </div>
  );
}

/** Rejoindre une partie en ligne avec un code reçu. */
export function JoinPanel({ initialCode, onJoin }: { initialCode?: string; onJoin: (code: string, name: string) => void }) {
  const [code, setCode] = useState(initialCode ?? '');
  const [name, setName] = useState('');
  const ok = cleanRoomCode(code).length === 6;
  return (
    <section className="panel join">
      <h2>Rejoindre une partie en ligne</h2>
      <p className="small muted">Quelqu'un t'a envoyé un code ? Entre-le ici et tu joueras depuis ton téléphone.</p>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <input type="text" value={code} placeholder="Code (6 lettres)" aria-label="Code de la partie" autoCapitalize="characters" autoComplete="off"
          onChange={(e) => setCode(cleanRoomCode(e.target.value))} style={{ maxWidth: 170, letterSpacing: '0.15em', fontWeight: 700 }} />
        <input type="text" value={name} placeholder="Ton prénom" aria-label="Ton prénom" onChange={(e) => setName(e.target.value)} style={{ maxWidth: 200 }} />
        <button className="primary" disabled={!ok} onClick={() => onJoin(cleanRoomCode(code), name.trim() || 'Joueur')}>Rejoindre</button>
      </div>
    </section>
  );
}

export interface HumanSetup {
  name: string;
  avatar?: string;
}

export interface SetupValue {
  mode: Mode;
  smallKid: boolean;
  fairStart: boolean;
  expert: boolean;
  humans: HumanSetup[];
  bots: number;
  seed: number;
}

export const defaultSetup = (): SetupValue => ({
  mode: 'enfant', smallKid: false, fairStart: false, expert: false,
  humans: [{ name: 'Alex', avatar: 'alex' }], bots: 2,
  seed: 1 + Math.floor(Math.random() * 99999),
});

export function toConfig(v: SetupValue): GameConfig {
  const bots: { name: string; strategy: StrategyId }[] = [
    { name: 'Prudence (ordi)', strategy: 'livret' },
    { name: 'Audace (ordi)', strategy: v.mode === 'adulte' ? 'speculateur' : 'actions' },
  ];
  return {
    mode: v.mode,
    smallKid: v.mode === 'enfant' && v.smallKid,
    seed: v.seed,
    fairStart: v.fairStart,
    expert: v.mode === 'adulte' && v.expert,
    players: [
      ...v.humans.map((h, i) => ({ name: h.name.trim() || `Joueur ${i + 1}`, isBot: false, avatar: h.avatar })),
      ...bots.slice(0, v.bots).map((b) => ({ ...b, isBot: true })),
    ],
  };
}

export function Setup({ initial, onStart, onOnline, onJoin, joinCode, resume }: {
  initial: SetupValue;
  onStart: (v: SetupValue) => void;
  onOnline: (v: SetupValue) => void;
  onJoin: (code: string, name: string) => void;
  joinCode?: string;
  resume?: React.ReactNode;
}) {
  const cast = useCharacters();
  const [v, setV] = useState(initial);
  // Famille disponible et réglage encore par défaut : on commence avec le premier personnage de la famille
  useEffect(() => {
    const fam = cast.find((c) => c.family);
    if (fam && v.humans.length === 1 && v.humans[0].avatar === 'alex') setV((x) => ({ ...x, humans: [{ name: fam.name, avatar: fam.id }] }));
  }, [cast, v.humans]);
  const set = (patch: Partial<SetupValue>) => setV((x) => ({ ...x, ...patch }));
  const level = v.mode === 'adulte' ? 'adulte' : v.smallKid ? 'petit' : 'grand';
  const picked = v.humans.map((h) => h.avatar).filter(Boolean) as string[];

  const toggle = (id: string) => {
    if (picked.includes(id)) set({ humans: v.humans.filter((h) => h.avatar !== id) });
    else set({ humans: [...v.humans, { name: characterById(id)!.name, avatar: id }] });
  };
  const guests = v.humans.map((h, i) => ({ h, i })).filter(({ h }) => !h.avatar || !cast.some((c) => c.id === h.avatar));
  const canStart = v.humans.length + v.bots > 0;

  return (
    <div className="app">
      <section className="hero">
        <div className="brand"><span className="coin" />Trésor de Vie</div>
        <h1>Une vie entière pour faire grandir ton trésor.</h1>
        <p>Chaque tour est une année. Tu choisis tes projets de vie, tu changes de métier, tu fondes une famille, la vie te réserve des surprises, et tu décides où ranger ton argent. Le marché est le même pour tout le monde : ce sont tes choix qui font la différence.</p>
      </section>

      {resume}
      <JoinPanel initialCode={joinCode} onJoin={onJoin} />

      <section className="panel">
        <div className="row between">
          <h2>Qui joue ce soir ?</h2>
          <span className="small muted">Touchez les personnages qui jouent. L'ordre de sélection donne l'ordre de jeu.</span>
        </div>
        <div className="cast">
          {cast.map((c) => {
            const n = picked.indexOf(c.id);
            return (
              <button key={c.id} className={`persona ${n >= 0 ? 'selected' : ''}`} aria-pressed={n >= 0} onClick={() => toggle(c.id)}>
                {n >= 0 && <span className="order num">{n + 1}</span>}
                <img src={c.body} alt="" />
                <strong>{c.name}</strong>
                <span className="small muted">{c.role}</span>
              </button>
            );
          })}
        </div>
        {guests.map(({ h, i }) => (
          <div className="row" key={i} style={{ flexWrap: 'nowrap' }}>
            <input id={`guest-${i}`} type="text" value={h.name} aria-label="Prénom de l'invité"
              onChange={(e) => set({ humans: v.humans.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) })} />
            <button className="chip" onClick={() => set({ humans: v.humans.filter((_, k) => k !== i) })}>Retirer</button>
          </div>
        ))}
        <FamilyLock />
        {v.humans.length < 9 && (
          <button className="chip" style={{ justifySelf: 'start' }} onClick={() => set({ humans: [...v.humans, { name: 'Invité' }] })}>Ajouter un invité</button>
        )}
      </section>

      <section className="panel">
        <h2>Quelle version ?</h2>
        <div className="choice-grid">
          <button className={`choice ${level === 'petit' ? 'selected' : ''}`} onClick={() => set({ mode: 'enfant', smallKid: true })}>
            <strong>Enfant, 8-9 ans</strong><span className="small">3 pots, ouverts un par un : Tirelire, Verger, Maison. 15 tours.</span>
          </button>
          <button className={`choice ${level === 'grand' ? 'selected' : ''}`} onClick={() => set({ mode: 'enfant', smallKid: false })}>
            <strong>Enfant, 10-12 ans</strong><span className="small">5 pots ouverts au fil du jeu, avec leur vrai nom. 15 tours.</span>
          </button>
          <button className={`choice ${level === 'adulte' ? 'selected' : ''}`} onClick={() => set({ mode: 'adulte' })}>
            <strong>Ado et adulte</strong><span className="small">6 placements, crédit immobilier, dettes. 30 tours, de 25 à 54 ans.</span>
          </button>
        </div>
        <p className="small muted">Tout le monde joue la même version. En famille avec des petits, choisissez la version Enfant.</p>
        {level === 'adulte' && (
          <div className="expert-toggle">
            <div className="row">
              <button className={!v.expert ? 'selected' : ''} onClick={() => set({ expert: false })}>Mode normal</button>
              <button className={v.expert ? 'selected' : ''} onClick={() => set({ expert: true })}>Mode expert</button>
            </div>
            <p className="small muted">{v.expert
              ? 'Tu pilotes ta carrière : formations, candidatures, concours. Ou tu deviens entrepreneur : à chaque tour, 3 entreprises à racheter, avec un crédit et une caution si tu veux. Plus de gains possibles… et la faillite existe.'
              : 'La carrière évolue par les choix de vie proposés en cours de partie.'}</p>
          </div>
        )}
      </section>

      <div className="grid2">
        <section className="panel">
          <h3>Adversaires ordinateur</h3>
          <div className="row">
            {[0, 1, 2].map((n) => (
              <button key={n} className={v.bots === n ? 'selected' : ''} onClick={() => set({ bots: n })}>{n === 0 ? 'Aucun' : n}</button>
            ))}
          </div>
          <p className="small muted">Prudence garde tout en sécurité. Audace prend tous les risques.</p>
        </section>
        <section className="panel">
          <h3>Départs</h3>
          <div className="row">
            <button className={!v.fairStart ? 'selected' : ''} onClick={() => set({ fairStart: false })}>Vie réelle</button>
            <button className={v.fairStart ? 'selected' : ''} onClick={() => set({ fairStart: true })}>Tous égaux</button>
          </div>
          <p className="small muted">{v.fairStart ? 'Tout le monde démarre avec la même situation.' : 'Chacun tire une situation de départ différente. Les départs difficiles rapportent plus de points.'}</p>
        </section>
      </div>

      <div className="row between">
        <label className="row small muted" htmlFor="seed">Partie n°
          <input id="seed" type="number" min={1} value={v.seed} style={{ width: 110 }} onChange={(e) => set({ seed: Math.max(1, Number(e.target.value) || 1) })} />
          <span>Même numéro, même destin : rejouez la même vie.</span>
        </label>
        <div className="row">
          <button disabled={!canStart || v.humans.length === 0} onClick={() => onOnline(v)}>Créer une partie en ligne</button>
          <button className="primary" disabled={!canStart} onClick={() => onStart(v)}>Jouer sur cet écran</button>
        </div>
      </div>
      <p className="small muted">En ligne : chaque personnage choisi ci-dessus sera joué depuis un téléphone. Tu reçois un code à envoyer aux autres joueurs, chacun choisit son personnage et joue chez lui. Tout le monde doit être connecté en même temps.</p>
    </div>
  );
}
