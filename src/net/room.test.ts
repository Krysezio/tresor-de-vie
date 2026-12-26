import { describe, expect, it } from 'vitest';
import { botDecision, objectiveChoices, type GameConfig } from '../engine';
import { createRoom, reduce, slotsOf, waitingFor, type Room } from './room';

const config = (mode: 'adulte' | 'enfant' = 'adulte'): GameConfig => ({
  mode, seed: 77, fairStart: false, expert: mode === 'adulte',
  players: [
    { name: 'Papa', isBot: false, profileId: undefined, avatar: 'alex' },
    { name: 'Léa', isBot: false, profileId: undefined, avatar: 'jade' },
    { name: 'Bot', isBot: true, strategy: 'equilibre' },
  ],
} as GameConfig);

/** Joue toute une partie à deux appareils, en passant par JSON comme sur le réseau. */
function playRoom(c: GameConfig) {
  let room: Room = createRoom('ABCDEF', 'H', 'Papa', c);
  const net = () => { room = JSON.parse(JSON.stringify(room)) as Room; };
  reduce(room, { kind: 'hello', device: 'G', name: 'Léa' });
  expect(reduce(room, { kind: 'start', device: 'H' })).toBe(false); // sièges libres
  reduce(room, { kind: 'claim', device: 'H', slot: 0 });
  reduce(room, { kind: 'claim', device: 'G', slot: 1 });
  expect(reduce(room, { kind: 'claim', device: 'G', slot: 0 })).toBe(false); // déjà pris
  expect(reduce(room, { kind: 'start', device: 'G' })).toBe(false); // seul l'hôte lance
  reduce(room, { kind: 'start', device: 'H' });
  expect(room.stage).toBe('goals');
  for (const [dev, slot] of [['H', 0], ['G', 1]] as const) {
    const ids = objectiveChoices(room.game, room.game.players[slot].profileId).map((pool) => pool[0].id);
    reduce(room, { kind: 'goals', device: dev, slot, ids });
    net();
  }
  expect(room.stage).toBe('turn');
  let guard = 0;
  while (room.stage !== 'end' && guard++ < 200) {
    if (room.stage === 'turn') {
      expect(waitingFor(room)).toEqual(['Papa', 'Léa']);
      // Une action rejouée deux fois n'est appliquée qu'une fois
      const d = botDecision(room.game, 1);
      reduce(room, { kind: 'decision', device: 'G', slot: 1, tour: room.game.tour, d });
      expect(reduce(room, { kind: 'decision', device: 'G', slot: 1, tour: room.game.tour, d })).toBe(false);
      expect(reduce(room, { kind: 'decision', device: 'G', slot: 0, tour: room.game.tour, d })).toBe(false); // pas son siège
      net();
      reduce(room, { kind: 'decision', device: 'H', slot: 0, tour: room.game.tour, d: botDecision(room.game, 0) });
      net();
      expect(room.stage).toBe('reveal');
    } else if (room.stage === 'reveal') {
      const t = room.game.tour;
      reduce(room, { kind: 'ready', device: 'G', tour: t });
      expect(room.stage).toBe('reveal');
      reduce(room, { kind: 'ready', device: 'H', tour: t });
      net();
    } else if (room.stage === 'quiz') {
      reduce(room, { kind: 'quiz', device: 'G', slots: slotsOf(room, 'G'), tour: room.game.tour, correct: 2 });
      reduce(room, { kind: 'quiz', device: 'H', slots: slotsOf(room, 'H'), tour: room.game.tour, correct: 1 });
      net();
    }
  }
  return room;
}

describe('partie en ligne', () => {
  it('va au bout en version adulte (mode expert) et en version enfant', () => {
    for (const m of ['adulte', 'enfant'] as const) {
      const room = playRoom(config(m));
      expect(room.stage).toBe('end');
      expect(room.game.phase).toBe('over');
    }
  });

  it('rejouer garde chaque joueur à son personnage', () => {
    const room = playRoom(config('enfant'));
    reduce(room, { kind: 'replay', device: 'H', config: { ...room.game.config, seed: 5 } });
    expect(room.stage).toBe('lobby');
    expect(room.seats).toEqual({ 0: 'H', 1: 'G' });
  });
});
