export * from './types';
export * from './params';
export * from './profiles';
export * from './cards';
export * from './discovery';
export * from './life';
export * from './expert';
export * from './game';
export * from './bots';
export * from './explain';

import { applyDecision, applyPanic, canPanic, createGame, netWorth, nextTurn, resolveTurn, score } from './game';
import { botDecision, botPanics } from './bots';
import type { GameConfig, GameState, Mode, StrategyId } from './types';

/** Joue une partie complète où tous les joueurs sont pilotés par leur stratégie. */
export function playOut(config: GameConfig): GameState {
  const state = createGame(config);
  for (;;) {
    state.players.forEach((_, i) => applyDecision(state, i, botDecision(state, i)));
    resolveTurn(state);
    state.players.forEach((p, i) => { if (botPanics(p) && canPanic(state, p)) applyPanic(state, i); });
    if (state.phase === 'over') return state;
    nextTurn(state);
  }
}

/** Mode Miroir : rejoue le même destin (même seed, même profil, même place) avec une autre stratégie. */
export function mirror(mode: Mode, seed: number, slot: number, profileId: string, strategy: StrategyId, smallKid?: boolean) {
  const players = Array.from({ length: slot + 1 }, (_, i) => ({
    name: `J${i}`, isBot: true, strategy, profileId,
  }));
  const state = playOut({ mode, seed, smallKid, fairStart: false, players });
  const p = state.players[slot];
  return { netWorth: netWorth(p), score: score(state, p).total, history: p.history };
}
