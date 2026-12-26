import {
  applyDecision, applyPanic, applyQuizBonus, botDecision, botPanics, canPanic, chooseObjectives, createGame, isQuizTurn,
  nextTurn, resolveTurn, type Decision, type GameConfig, type GameState,
} from '../engine';

/**
 * Partie en ligne : l'appareil qui crée la partie (l'hôte) fait foi.
 * Il reçoit les actions des autres appareils, les applique avec le même moteur
 * que le jeu sur un seul écran, et diffuse l'état à tout le monde.
 */
export type RoomStage = 'lobby' | 'goals' | 'turn' | 'reveal' | 'quiz' | 'end';

export interface Device { name: string }

export interface Room {
  code: string;
  host: string; // identifiant de l'appareil hôte
  rev: number;
  stage: RoomStage;
  game: GameState;
  /** Siège humain → appareil qui le joue (null : libre). */
  seats: Record<number, string | null>;
  devices: Record<string, Device>;
  /** Sièges qui ont fini l'étape en cours (objectifs, décisions, quiz). */
  done: number[];
  /** Appareils qui ont lu le bilan de l'année. */
  ready: string[];
  /** Dernier numéro d'action traité par appareil : sert d'accusé de réception. */
  acks: Record<string, number>;
}

export type Action =
  | { kind: 'hello'; device: string; name: string }
  | { kind: 'claim'; device: string; slot: number }
  | { kind: 'release'; device: string; slot: number }
  | { kind: 'start'; device: string }
  | { kind: 'goals'; device: string; slot: number; ids: string[] }
  | { kind: 'decision'; device: string; slot: number; tour: number; d: Decision }
  | { kind: 'panic'; device: string; slot: number; tour: number }
  | { kind: 'quiz'; device: string; slots: number[]; tour: number; correct: number }
  | { kind: 'ready'; device: string; tour: number }
  | { kind: 'replay'; device: string; config: GameConfig };

export const humanSlots = (g: GameState) => g.players.filter((p) => !p.isBot).map((p) => p.slot);
export const slotsOf = (r: Room, device: string) => humanSlots(r.game).filter((s) => r.seats[s] === device);
/** Appareils qui tiennent au moins un siège : ce sont eux qu'on attend. */
export const playingDevices = (r: Room) => [...new Set(Object.values(r.seats).filter((d): d is string => !!d))];

export function createRoom(code: string, host: string, hostName: string, config: GameConfig): Room {
  const game = createGame(config);
  const seats: Record<number, string | null> = {};
  for (const s of humanSlots(game)) seats[s] = null;
  return { code, host, rev: 1, stage: 'lobby', game, seats, devices: { [host]: { name: hostName } }, done: [], ready: [], acks: {} };
}

function finishDecisions(r: Room) {
  const g = r.game;
  g.players.forEach((p, i) => { if (p.isBot) applyDecision(g, i, botDecision(g, i)); });
  resolveTurn(g);
  g.players.forEach((p, i) => { if (p.isBot && botPanics(p) && canPanic(g, p)) applyPanic(g, i); });
  r.stage = 'reveal';
  r.ready = [];
}

function toTurn(r: Room) {
  r.done = [];
  if (humanSlots(r.game).length === 0) finishDecisions(r);
  else r.stage = 'turn';
}

function advance(r: Room) {
  nextTurn(r.game);
  toTurn(r);
}

/** Applique une action sur l'état (côté hôte). Renvoie true si l'état a changé. */
export function reduce(r: Room, a: Action): boolean {
  const g = r.game;
  const mine = (slot: number) => r.seats[slot] === a.device;
  switch (a.kind) {
    case 'hello':
      if (r.devices[a.device]?.name === a.name) return false;
      r.devices[a.device] = { name: a.name.slice(0, 24) || 'Joueur' };
      return true;
    case 'claim':
      if (r.stage !== 'lobby' && r.seats[a.slot]) return false; // en cours de partie : seulement un siège libéré
      if (!(a.slot in r.seats) || (r.seats[a.slot] && r.seats[a.slot] !== a.device)) return false;
      if (r.seats[a.slot] === a.device) return false;
      r.seats[a.slot] = a.device;
      return true;
    case 'release':
      if (!mine(a.slot) && a.device !== r.host) return false;
      r.seats[a.slot] = null;
      return true;
    case 'start':
      if (a.device !== r.host || r.stage !== 'lobby' || Object.values(r.seats).some((d) => !d)) return false;
      r.done = [];
      r.stage = humanSlots(g).length ? 'goals' : 'turn';
      if (r.stage === 'turn') toTurn(r);
      return true;
    case 'goals':
      if (r.stage !== 'goals' || !mine(a.slot) || r.done.includes(a.slot)) return false;
      chooseObjectives(g, a.slot, a.ids);
      r.done.push(a.slot);
      if (humanSlots(g).every((s) => r.done.includes(s))) toTurn(r);
      return true;
    case 'decision':
      if (r.stage !== 'turn' || a.tour !== g.tour || !mine(a.slot) || r.done.includes(a.slot)) return false;
      applyDecision(g, a.slot, a.d);
      r.done.push(a.slot);
      if (humanSlots(g).every((s) => r.done.includes(s))) finishDecisions(r);
      return true;
    case 'panic':
      if (r.stage !== 'reveal' || a.tour !== g.tour || !mine(a.slot) || !canPanic(g, g.players[a.slot])) return false;
      applyPanic(g, a.slot);
      return true;
    case 'quiz':
      if (r.stage !== 'quiz' || a.tour !== g.tour) return false;
      for (const s of a.slots) {
        if (!mine(s) || r.done.includes(s)) continue;
        applyQuizBonus(g, s, a.correct);
        r.done.push(s);
      }
      if (humanSlots(g).every((s) => r.done.includes(s))) advance(r);
      return true;
    case 'ready':
      if (r.stage !== 'reveal' || a.tour !== g.tour || r.ready.includes(a.device)) return false;
      r.ready.push(a.device);
      if (playingDevices(r).every((d) => r.ready.includes(d))) {
        if (g.phase === 'over') r.stage = 'end';
        else if (isQuizTurn(g) && humanSlots(g).length) { r.stage = 'quiz'; r.done = []; }
        else advance(r);
      }
      return true;
    case 'replay': {
      if (a.device !== r.host || r.stage !== 'end') return false;
      const old = r.game;
      r.game = createGame(a.config);
      // Chacun garde son personnage s'il rejoue
      const seats: Record<number, string | null> = {};
      for (const s of humanSlots(r.game)) {
        const av = r.game.config.players[s]?.avatar;
        const before = humanSlots(old).find((o) => old.config.players[o]?.avatar === av && av);
        seats[s] = before !== undefined ? r.seats[before] ?? null : null;
      }
      r.seats = seats;
      r.stage = 'lobby'; r.done = []; r.ready = [];
      return true;
    }
  }
}

/** Qui attend-on ? (pour l'écran d'attente) */
export function waitingFor(r: Room): string[] {
  const name = (slot: number) => r.game.players[slot].name;
  if (r.stage === 'goals' || r.stage === 'turn' || r.stage === 'quiz') return humanSlots(r.game).filter((s) => !r.done.includes(s)).map(name);
  if (r.stage === 'reveal') return playingDevices(r).filter((d) => !r.ready.includes(d)).map((d) => slotsOf(r, d).map(name).join(' et '));
  return [];
}
