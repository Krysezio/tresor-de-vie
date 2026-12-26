import { useEffect, useReducer, useRef, useState } from 'react';
import type { Decision, GameConfig } from '../engine';
import { End } from '../ui/End';
import { Goals } from '../ui/Goals';
import { Quiz, Reveal } from '../ui/Reveal';
import { Avatar, TopBar } from '../ui/shared';
import { useCharacters } from '../ui/Setup';
import { stopSpeaking } from '../ui/speech';
import { Turn } from '../ui/Turn';
import { inviteLink, type Online } from './online';
import { humanSlots, slotsOf, waitingFor, type Room } from './room';

function StatusBar({ online }: { online: Online }) {
  const label = online.status === 'online' ? 'Connecté' : online.status === 'connecting' ? 'Connexion…' : 'Hors ligne, reconnexion…';
  return (
    <div className={`netbar ${online.status}`} role="status">
      <span className="dot" aria-hidden="true" />
      <span>Partie en ligne <strong className="num">{online.code}</strong> · {label}{online.waitingAck ? ' · envoi en cours' : ''}</span>
    </div>
  );
}

function Invite({ code }: { code: string }) {
  const link = inviteLink(code);
  const text = `Rejoins ma partie de Trésor de Vie ! Ouvre ce lien sur ton téléphone : ${link} (code ${code})`;
  const [copied, setCopied] = useState(false);
  return (
    <div className="invite">
      <span className="label">Code de la partie</span>
      <div className="bigcode num" aria-label={`Code ${code.split('').join(' ')}`}>{code}</div>
      <div className="row" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
        <a className="button primary" href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Inviter sur WhatsApp</a>
        {'share' in navigator && <button onClick={() => { void navigator.share({ title: 'Trésor de Vie', text }).catch(() => {}); }}>Partager…</button>}
        <button onClick={() => { void navigator.clipboard?.writeText(link).then(() => setCopied(true)); }}>{copied ? 'Lien copié ✓' : 'Copier le lien'}</button>
      </div>
    </div>
  );
}

function Lobby({ online, room }: { online: Online; room: Room }) {
  const me = online.device;
  const slots = humanSlots(room.game);
  const allTaken = slots.every((s) => room.seats[s]);
  const mine = slotsOf(room, me);
  return (
    <div className="app">
      <StatusBar online={online} />
      <section className="panel" style={{ display: 'grid', gap: 18 }}>
        <h1>Salle d'attente</h1>
        {online.isHost && <Invite code={room.code} />}
        <p className="muted">Chacun touche <strong>« C'est moi »</strong> sur le personnage qu'il joue. {online.isHost ? 'Si quelqu’un joue sur ton téléphone avec toi, prends aussi son personnage.' : ''}</p>
        <div className="seats">
          {slots.map((s) => {
            const owner = room.seats[s];
            const p = room.game.players[s];
            return (
              <div key={s} className={`seat ${owner === me ? 'mine' : owner ? 'taken' : ''}`}>
                <Avatar state={room.game} slot={s} large />
                <strong>{p.name}</strong>
                {owner === me ? (
                  <button className="chip" onClick={() => online.act({ kind: 'release', slot: s })}>C'est toi · libérer</button>
                ) : owner ? (
                  <span className="small muted">{room.devices[owner]?.name || 'pris'} ✓</span>
                ) : (
                  <button className="primary" onClick={() => online.act({ kind: 'claim', slot: s })}>C'est moi</button>
                )}
              </div>
            );
          })}
        </div>
        {online.isHost ? (
          <div className="row between">
            <span className="small muted">{allTaken ? 'Tout le monde est là.' : 'On attend que chaque personnage soit pris.'}</span>
            <button className="primary" disabled={!allTaken} onClick={() => online.act({ kind: 'start' })}>Lancer la partie</button>
          </div>
        ) : (
          <p className="small muted">{mine.length ? 'C’est noté. La partie démarre quand l’hôte la lance.' : 'Choisis ton personnage.'}</p>
        )}
      </section>
    </div>
  );
}

function Waiting({ online, room, what }: { online: Online; room: Room; what: string }) {
  const names = waitingFor(room);
  return (
    <div className="app">
      <StatusBar online={online} />
      <TopBar state={room.game} />
      <section className="panel waiting" style={{ display: 'grid', gap: 12, justifyItems: 'center', paddingBlock: 40, textAlign: 'center' }}>
        <span className="spinner" aria-hidden="true" />
        <h2>{what}</h2>
        {names.length > 0 && <p className="muted">On attend : <strong>{names.join(', ')}</strong></p>}
      </section>
    </div>
  );
}

/** Écran d'une partie en ligne, sur un appareil. */
export function OnlineGame({ online, newConfig, onExit }: { online: Online; newConfig: (c: GameConfig) => GameConfig; onExit: () => void }) {
  const [, bump] = useReducer((x: number) => x + 1, 0);
  useCharacters();
  useEffect(() => online.subscribe(bump), [online]);
  // Étapes déjà envoyées depuis cet appareil, en attendant que l'hôte les confirme
  const sent = useRef(new Set<string>());
  const [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), 12000); return () => clearTimeout(t); }, []);

  const room = online.room;
  const step = room ? `${room.stage}-${room.game.tour}` : '';
  useEffect(() => { window.scrollTo({ top: 0 }); stopSpeaking(); }, [step]);

  if (!room) {
    return (
      <div className="app">
        <StatusBar online={online} />
        <section className="panel waiting" style={{ display: 'grid', gap: 12, justifyItems: 'center', paddingBlock: 40, textAlign: 'center' }}>
          <span className="spinner" aria-hidden="true" />
          <h2>Connexion à la partie {online.code}…</h2>
          {slow && <p className="muted">C'est long : vérifie le code, et que la personne qui a créé la partie a bien le jeu ouvert.</p>}
          <button onClick={() => { online.leave(); onExit(); }}>Annuler</button>
        </section>
      </div>
    );
  }

  const g = room.game;
  const mine = slotsOf(room, online.device);
  const key = (slot: number) => `${step}-${slot}`;
  const todo = mine.filter((s) => !room.done.includes(s) && !sent.current.has(key(s)));
  const markSent = (slot: number) => { sent.current.add(key(slot)); bump(); };

  if (room.stage === 'lobby') return <Lobby online={online} room={room} />;

  if (room.stage === 'goals') {
    if (!todo.length) return <Waiting online={online} room={room} what="Les autres choisissent leurs objectifs de vie" />;
    const slot = todo[0];
    return (
      <>
        <StatusBar online={online} />
        <Goals key={key(slot)} state={g} slot={slot} step={mine.indexOf(slot)} steps={mine.length}
          onDone={(ids) => { online.act({ kind: 'goals', slot, ids }); markSent(slot); }} />
      </>
    );
  }

  if (room.stage === 'turn') {
    if (!todo.length) return <Waiting online={online} room={room} what="Les autres font leurs choix de l'année" />;
    const slot = todo[0];
    return (
      <>
        <StatusBar online={online} />
        <Turn key={key(slot)} state={g} slot={slot}
          onDone={(d: Decision) => { online.act({ kind: 'decision', slot, tour: g.tour, d }); markSent(slot); }} />
      </>
    );
  }

  if (room.stage === 'reveal') {
    const done = room.ready.includes(online.device) || sent.current.has(`${step}-ready`);
    if (done || !mine.length) return <Waiting online={online} room={room} what="Les autres lisent le bilan de l'année" />;
    return (
      <>
        <StatusBar online={online} />
        <Reveal key={step} state={g} humans={mine}
          onPanic={(slot) => online.act({ kind: 'panic', slot, tour: g.tour })}
          onContinue={() => { online.act({ kind: 'ready', tour: g.tour }); sent.current.add(`${step}-ready`); bump(); }} />
      </>
    );
  }

  if (room.stage === 'quiz') {
    if (!todo.length) return <Waiting online={online} room={room} what="Les autres répondent au quiz" />;
    return (
      <>
        <StatusBar online={online} />
        <Quiz key={step} state={g} onDone={(c) => { online.act({ kind: 'quiz', slots: todo, tour: g.tour, correct: c }); todo.forEach(markSent); }} />
      </>
    );
  }

  return (
    <>
      <StatusBar online={online} />
      <End
        state={g}
        onReplay={() => { if (online.isHost) online.act({ kind: 'replay', config: newConfig(g.config) }); }}
        onNew={() => { online.leave(); onExit(); }}
      />
    </>
  );
}
