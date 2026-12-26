import { emptyDecision, lifeCost, maxMortgage, openPots, tentationCost, totalDebt } from './game';
import { MODE } from './params';
import { FORMATION_COST, RANKS, careerActionsFor, careerChance } from './expert';
import { getProfile } from './profiles';
import type { BotTag, Decision, GameState, Player, PotId, StrategyId } from './types';

export const STRATEGY_LABEL: Record<StrategyId, string> = {
  livret: 'Prudent (tout en livret)',
  equilibre: 'Équilibré',
  actions: 'Tout en actions',
  speculateur: 'Spéculateur',
  paniqueur: 'Équilibré qui panique',
  cigale: 'Cigale',
};

/** Besoin de trésorerie pour les objectifs de dépense des 2 prochains tours. */
function upcomingNeed(state: GameState, p: Player): number {
  return p.objectives
    .filter((o) => o.kind === 'depense' && o.tour >= state.tour && o.tour - state.tour <= 2)
    .reduce((s, o) => s + o.amount * state.priceLevel * 1.05, 0);
}

function reserveTarget(state: GameState, p: Player): number {
  const profile = getProfile(p.profileId);
  return state.config.mode === 'adulte'
    ? (profile.expenses * state.priceLevel) / 3
    : 4 * state.priceLevel;
}

function wantsTentation(state: GameState, p: Player, threshold: number, cashShare: number): boolean {
  const tn = p.current?.tentation;
  if (!tn) return false;
  if (tn.credit) return false;
  return p.bonheur < threshold && tentationCost(state, p) <= cashShare * Math.max(0, p.cash);
}

function weights(state: GameState, strategy: StrategyId): Partial<Record<PotId, number>> {
  const adult = state.config.mode === 'adulte';
  const allowed = openPots(state);
  let w: Partial<Record<PotId, number>>;
  switch (strategy) {
    case 'livret': w = { livret: 1 }; break;
    case 'actions': w = { actions: 1 }; break;
    case 'speculateur': w = adult ? { spec: 0.5, actions: 0.5 } : { actions: 1 }; break;
    case 'cigale': w = { livret: 0.5, actions: 0.5 }; break;
    default:
      if (!adult) {
        w = state.config.smallKid
          ? { actions: 0.7, immo: 0.2, livret: 0.1 }
          : { actions: 0.6, immo: 0.2, pe: 0.1, livret: 0.1 };
      } else {
        w = { actions: 0.55, immo: 0.25, pe: 0.1, livret: 0.1 };
      }
  }
  // Placements pas encore ouverts : leur part revient aux actions si possible, sinon au livret.
  const out: Partial<Record<PotId, number>> = {};
  for (const [k, share] of Object.entries(w) as [PotId, number][]) {
    const target = allowed.includes(k) ? k : allowed.includes('actions') && strategy !== 'livret' ? 'actions' : 'livret';
    out[target] = (out[target] ?? 0) + share;
  }
  return out;
}

const TAG: Record<StrategyId, BotTag> = {
  equilibre: 'sage', livret: 'prudent', paniqueur: 'prudent', actions: 'audacieux', speculateur: 'audacieux', cigale: 'plaisir',
};

/** Choix de vie d'un bot : l'option qui correspond à son caractère, si elle est abordable. */
function botCarrefour(state: GameState, p: Player, cash: number): number | undefined {
  const c = p.current?.carrefour;
  if (!c) return undefined;
  const tag = TAG[p.strategy];
  const last = c.options.length - 1;
  const i = c.options.findIndex((o) => o.tags?.includes(tag) && lifeCost(state, o.effect) <= cash);
  if (i < 0) return last;
  // Un joueur sage s'arrête à deux enfants et garde une réserve avant un gros apport.
  if (tag === 'sage' && c.id === 'enfant' && p.children >= 2) return last;
  return i;
}

export function botDecision(state: GameState, slot: number): Decision {
  const p = state.players[slot];
  const s = p.strategy;
  const d = emptyDecision();
  const careful = s === 'equilibre' || s === 'paniqueur' || s === 'livret';
  let cash = Math.max(0, p.cash);

  d.carrefourChoice = botCarrefour(state, p, cash);
  if (d.carrefourChoice !== undefined) cash -= lifeCost(state, p.current!.carrefour!.options[d.carrefourChoice].effect);

  d.insured = careful;

  // Tentations
  if (s === 'cigale') {
    const tn = p.current?.tentation;
    if (tn && (tn.credit || tentationCost(state, p) <= cash)) d.acceptTentation = true;
  } else {
    d.acceptTentation = wantsTentation(state, p, 45, 0.4);
  }
  if (d.acceptTentation) cash -= tentationCost(state, p);

  // Désendettement des dettes chères
  if (careful) {
    const expensive = p.debts.filter((x) => x.rate >= 0.06).reduce((t, x) => t + x.principal, 0);
    const room = Math.max(0, cash - reserveTarget(state, p));
    d.repay = Math.min(expensive, room, totalDebt(p));
    cash -= d.repay;
  }

  // Liquidité pour les objectifs et l'épargne de précaution
  const keepLiquid = careful ? reserveTarget(state, p) + upcomingNeed(state, p) : upcomingNeed(state, p) * (s === 'actions' ? 0 : 0.5);
  if (careful) {
    const available = p.pots.livret;
    if (available + cash < keepLiquid) {
      const gap = keepLiquid - available - cash;
      const fromActions = Math.min(p.pots.actions, gap);
      d.sell.actions = fromActions;
      const rest = gap - fromActions;
      if (rest > 0) d.sell.oblig = Math.min(p.pots.oblig, rest);
      cash += (d.sell.actions ?? 0) + (d.sell.oblig ?? 0);
    }
    const toLivret = Math.max(0, Math.min(cash, keepLiquid - available));
    d.invest.livret = toLivret;
    cash -= toLivret;
  }

  // Après une panique, le paniqueur reste deux tours hors marché
  const outOfMarket = s === 'paniqueur' && p.panicTour !== undefined && state.tour - p.panicTour <= 2;
  const w = outOfMarket ? { livret: 1 } : weights(state, s);
  const mp = MODE[state.config.mode];
  const allowed = openPots(state);
  for (const [k, share] of Object.entries(w) as [PotId, number][]) {
    const amount = cash * share;
    if (k === 'pe' && amount < mp.peTicket * state.priceLevel) { d.invest.livret = (d.invest.livret ?? 0) + amount; continue; }
    if (k === 'immo' && amount < (state.config.mode === 'adulte' ? 3000 : 4) * state.priceLevel) {
      const fallback = allowed.includes('actions') ? 'actions' : 'livret';
      d.invest[fallback] = (d.invest[fallback] ?? 0) + amount; continue;
    }
    d.invest[k] = (d.invest[k] ?? 0) + amount;
  }
  if (s === 'equilibre' && state.config.mode === 'adulte' && (d.invest.immo ?? 0) > 0) {
    d.immoCredit = Math.min(maxMortgage(state, p, d.invest.immo ?? 0), (d.invest.immo ?? 0) * 2);
  }
  // Mode expert : les ordinateurs restent salariés et grimpent les échelons
  if (state.config.expert && state.config.mode === 'adulte' && (p.career === 'salarie' || p.career === 'fonctionnaire')) {
    const next = RANKS[p.rank + 1];
    if (next?.need) {
      if (careerActionsFor(p, state.tour).includes('postuler') && careerChance(p, { kind: 'postuler' }) >= 0.45) d.careerAction = { kind: 'postuler' };
      else if (p.skills[next.need.skill] < 5 && cash > FORMATION_COST * state.priceLevel * 3) d.careerAction = { kind: 'formation', skill: next.need.skill };
    }
  }
  return d;
}

/** Les bots qui paniquent vendent pendant les krachs. */
export function botPanics(p: Player): boolean {
  return p.strategy === 'paniqueur';
}
