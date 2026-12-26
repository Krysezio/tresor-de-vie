import { OBJECTIVES, TENTATIONS, VIE_CARDS } from './cards';
import { carrefourFor } from './life';
import { EXPERT_ENTREPRENEUR_BONHEUR, RANKS, companiesEquity, expertDecide, expertStartTurn, startSkills } from './expert';
import { explainTurn } from './explain';
import {
  CAREERS, CARREFOUR_EVERY, CHILD_COST, FAMILY_BONHEUR, FORCED_SALE_FEE, IMMO_ENTRY_FEE, IMMO_KINDS, IMMO_POTS, QUICK_SALE, REMERE,
  isImmo,
  MODE, MORTGAGE, NOISE, REAL_WAGE_GROWTH, REBOUND_AFTER_CRASH, REGIMES, RENEGO, SPEC_OUTCOMES, SUSTAINABLE_YIELD, potsFor,
} from './params';
import { FAIR_PROFILE, annuity, getProfile, objectiveScale, profilesFor } from './profiles';
import { rng } from './rng';
import type {
  Debt, Decision, GameConfig, GameState, LifeEffect, MarketYear, Objective, ObjectiveResult, Player, PotId, RegimeId,
  Score, TurnLog,
} from './types';

/** Poids du bonheur final dans le score : 100 de bonheur = 50 points. */
export const BONHEUR_WEIGHT = 0.5;

const ALL_POTS: PotId[] = ['livret', 'oblig', 'actions', 'immo', 'immoCourt', 'immoCom', 'pe', 'spec'];
const LIQUID: PotId[] = ['livret', 'oblig', 'actions', 'spec'];

export const emptyDecision = (insured = false): Decision => ({
  sell: {}, invest: {}, immoCredit: 0, repay: 0, acceptTentation: false, insured,
});

// ——— Marché ———

export function generateMarket(seed: number, turns: number): MarketYear[] {
  const r = rng(seed, 'market');
  const out: MarketYear[] = [];
  let prev: RegimeId | null = null;
  for (let t = 0; t < turns; t++) {
    let regime: RegimeId;
    if (prev === 'krach' && r.next() < REBOUND_AFTER_CRASH) {
      regime = 'rebond';
    } else {
      const allowed = (Object.keys(REGIMES) as RegimeId[]).filter((id) => {
        if (id === 'rebond') return prev === 'krach' || prev === 'ralentissement';
        if (id === 'krach') return prev !== 'krach';
        return true;
      });
      const total = allowed.reduce((s, id) => s + REGIMES[id].proba, 0);
      let x = r.next() * total;
      regime = allowed[allowed.length - 1];
      for (const id of allowed) {
        x -= REGIMES[id].proba;
        if (x <= 0) { regime = id; break; }
      }
    }
    const noise = (r.next() * 2 - 1) * NOISE;
    let y = r.next();
    let spec = SPEC_OUTCOMES[SPEC_OUTCOMES.length - 1].r;
    for (const o of SPEC_OUTCOMES) {
      y -= o.p;
      if (y <= 0) { spec = o.r; break; }
    }
    out.push({ regime, noise, spec, story: r.int(100) });
    prev = regime;
  }
  return out;
}

// ——— Création ———

function makeDebt(label: string, principal: number, rate: number, years: number, id: string): Debt {
  return { id, label, principal, rate, payment: annuity(principal, rate, years) };
}

/** Les objectifs proposés à un joueur, par horizon (proche, intermédiaire, fin de partie). */
export function objectiveChoices(state: GameState, profileId: string): Objective[][] {
  const scale = objectiveScale(getProfile(profileId));
  return OBJECTIVES[state.config.mode].map((pool) => pool
    .filter((o) => !o.notFor?.includes(profileId))
    .map((o) => ({
      id: o.id, label: o.label, tour: o.tour, kind: o.kind, becomesHome: o.becomesHome,
      amount: o.scaled ? Math.round((o.amount * scale) / 500) * 500 : o.amount,
    })));
}

function drawObjectives(state: GameState, slot: number, profileId: string): Objective[] {
  const r = rng(state.config.seed, slot, 'objectives');
  return objectiveChoices(state, profileId).map((pool) => r.pick(pool));
}

/** Le joueur choisit lui-même ses trois objectifs de vie, un par horizon. */
export function chooseObjectives(state: GameState, slot: number, ids: string[]): void {
  const p = state.players[slot];
  const pools = objectiveChoices(state, p.profileId);
  p.objectives = pools.map((pool, i) => pool.find((o) => o.id === ids[i]) ?? p.objectives[i]);
}

export function createGame(config: GameConfig): GameState {
  const mp = MODE[config.mode];
  const state: GameState = {
    config,
    tour: 0,
    turns: mp.turns,
    market: generateMarket(config.seed, mp.turns),
    priceLevel: 1,
    players: [],
    phase: 'decisions',
  };
  const pool = profilesFor(config.mode);
  config.players.forEach((pc, slot) => {
    const profileId = pc.profileId
      ?? (config.fairStart ? FAIR_PROFILE[config.mode] : rng(config.seed, slot, 'profile').pick(pool).id);
    const profile = getProfile(profileId);
    const pots = Object.fromEntries(ALL_POTS.map((k) => [k, 0])) as Record<PotId, number>;
    if (profile.immo) pots.immo = profile.immo;
    const player: Player = {
      slot,
      name: pc.name,
      isBot: pc.isBot,
      strategy: pc.strategy ?? 'equilibre',
      profileId,
      cash: profile.capital,
      pots,
      peLots: [],
      home: profile.home?.value ?? 0,
      debts: profile.debts.map((d, i) => makeDebt(d.label, d.principal, d.rate, d.years, `d${i}`)),
      bonheur: 50,
      insured: false,
      mentorUntil: 0,
      objectives: [],
      results: {},
      index: 1,
      peak: 1,
      maxDD: 0,
      currentDD: 0,
      burnoutNext: false,
      pendingLoss: 0,
      vacance: false,
      log: [],
      history: [],
      career: config.mode === 'adulte' ? profile.career ?? 'salarie' : undefined,
      careerSince: 0,
      salaryFactor: 1,
      expenseFactor: 1,
      children: 0,
      couple: false,
      business: profile.business ?? 0,
      effects: [],
      seen: [],
      pendingSales: [],
      remeres: [],
      rentShocks: [],
      skills: startSkills(profileId),
      rank: 0,
      rankSince: 0,
      companies: [],
    };
    state.players.push(player);
    player.objectives = drawObjectives(state, slot, profileId);
    player.history.push({ tour: 0, netWorth: netWorth(player), investi: investable(player) });
  });
  startTurn(state);
  return state;
}

// ——— Mesures ———

export function investable(p: Player): number {
  return ALL_POTS.reduce((s, k) => s + p.pots[k], 0);
}

export function totalDebt(p: Player): number {
  return p.debts.reduce((s, d) => s + d.principal, 0);
}

export function netWorth(p: Player): number {
  return p.cash + investable(p) + p.home + p.business + pendingCash(p) - totalDebt(p);
}

/** Argent des ventes immobilières en cours, qui n'est pas encore arrivé. */
export function pendingCash(p: Player): number {
  return p.pendingSales.reduce((s, x) => s + x.amount, 0);
}

/** Prix de rachat d'un bien vendu en réméré, au tour donné. */
export function buybackPrice(r: Player['remeres'][number], tour: number): number {
  return r.price * Math.pow(1 + REMERE.premium, Math.max(0, tour - r.since));
}

/** Effets temporaires actifs à un tour donné. */
export function activeEffects(p: Player, tour: number) {
  return p.effects.filter((e) => e.from <= tour && tour <= e.to);
}

export function unlockedPe(p: Player, tour: number): number {
  return p.peLots.filter((l) => l.unlock <= tour).reduce((s, l) => s + l.amount, 0);
}

export function liquidAssets(p: Player, tour: number): number {
  return Math.max(0, p.cash) + LIQUID.reduce((s, k) => s + p.pots[k], 0) + unlockedPe(p, tour);
}

export function passiveIncome(p: Player): number {
  return ALL_POTS.reduce((s, k) => s + p.pots[k] * SUSTAINABLE_YIELD[k], 0);
}

/** Jauge Liberté financière, en % des dépenses de vie (adulte) ou de l'argent de poche (enfant). */
export function liberte(state: GameState, p: Player): number {
  const profile = getProfile(p.profileId);
  const base = (state.config.mode === 'adulte' ? profile.expenses : profile.baseIncome) * state.priceLevel;
  return base > 0 ? (passiveIncome(p) / base) * 100 : 0;
}

export function currentLog(p: Player): TurnLog {
  if (!p.current) throw new Error('Aucun tour en cours');
  return p.current;
}

const roundFor = (state: GameState, x: number) => (state.config.mode === 'enfant' ? Math.round(x) : Math.round(x / 10) * 10);

/** Placements ouverts au tour courant. */
export function openPots(state: GameState): PotId[] {
  return potsFor(state.config.mode, state.config.smallKid, state.tour);
}

// ——— Ventes ———

function sellPe(p: Player, tour: number, amount: number): number {
  let left = amount;
  for (const lot of p.peLots) {
    if (lot.unlock > tour || left <= 0) continue;
    const take = Math.min(lot.amount, left);
    lot.amount -= take;
    left -= take;
  }
  p.peLots = p.peLots.filter((l) => l.amount > 0.01);
  p.pots.pe = p.peLots.reduce((s, l) => s + l.amount, 0);
  return amount - left;
}

/** Vente à réméré (adulte, rachetable) ou vente rapide (enfant) : 70 % de la valeur tout de suite. */
function sellRemere(state: GameState, p: Player, k: PotId, amount: number): void {
  const a = Math.min(amount, p.pots[k]);
  if (a <= 0) return;
  p.pots[k] -= a;
  const share = state.config.mode === 'adulte' ? REMERE.share : QUICK_SALE;
  p.cash += a * share;
  if (state.config.mode === 'adulte') {
    p.remeres.push({ pot: k, value: a, price: a * share, deadline: state.tour + REMERE.years, since: state.tour });
  }
}

/** Vend des placements pour couvrir un besoin de trésorerie. Retourne le montant brut vendu. */
function forcedRaise(state: GameState, p: Player, need: number): number {
  let sold = 0;
  let missing = need;
  const order: PotId[] = ['livret', 'oblig', 'actions', 'spec', 'pe', 'immo', 'immoCourt', 'immoCom'];
  for (const k of order) {
    if (missing <= 0.01) break;
    const available = k === 'pe' ? unlockedPe(p, state.tour) : p.pots[k];
    if (available <= 0) continue;
    if (isImmo(k)) {
      // Pas le temps d'attendre un acheteur : vente à réméré (adulte) ou vente rapide (enfant), à 70 %.
      const gross = Math.min(available, missing / REMERE.share);
      sellRemere(state, p, k, gross);
      missing -= gross * REMERE.share;
      sold += gross;
      continue;
    }
    const fee = k === 'livret' ? 0 : FORCED_SALE_FEE;
    const gross = Math.min(available, missing / (1 - fee));
    if (k === 'pe') sellPe(p, state.tour, gross);
    else p.pots[k] -= gross;
    const net = gross * (1 - fee);
    p.cash += net;
    missing -= net;
    sold += gross;
  }
  if (missing > 0.01) {
    // Plus rien à vendre : dette de dépannage.
    const adult = state.config.mode === 'adulte';
    p.debts.push(makeDebt(adult ? 'Découvert / crédit de dépannage' : 'Avance des parents', missing, adult ? 0.15 : 0, 3, `x${state.tour}-${p.debts.length}`));
    p.cash += missing;
    p.bonheur -= 5;
  }
  return sold;
}

// ——— Tour ———

export function startTurn(state: GameState): void {
  state.tour += 1;
  state.phase = 'decisions';
  const t = state.tour;
  const { mode, seed } = state.config;
  const mp = MODE[mode];
  const prevRegime = t > 1 ? state.market[t - 2].regime : null;

  for (const p of state.players) {
    const profile = getProfile(p.profileId);
    const log: TurnLog = {
      tour: t, income: 0, expenses: 0, debtService: 0, vieCost: 0, forcedSale: 0,
      tentationAccepted: false, portfolioReturn: null, gain: 0, objectivesDue: [], panicSold: 0,
      saleIn: 0, remereLost: 0, burnout: false, quizBonus: 0, why: '',
    };

    // Ventes immobilières qui arrivent, réméré non rachetés
    for (const x of p.pendingSales.filter((x) => x.arrive <= t)) { p.cash += x.amount; log.saleIn += x.amount; }
    p.pendingSales = p.pendingSales.filter((x) => x.arrive > t);
    for (const x of p.remeres.filter((x) => x.deadline < t)) log.remereLost += x.value;
    p.remeres = p.remeres.filter((x) => x.deadline >= t);
    p.rentShocks = p.rentShocks.filter((x) => x.to >= t);

    // 1. Revenu : base du profil × métier × conjoncture × évolutions de carrière
    let income = profile.income ? profile.income(t, prevRegime) : profile.baseIncome;
    income *= state.priceLevel;
    const career = p.career ? CAREERS[p.career] : undefined;
    const expert = !!state.config.expert && mode === 'adulte';
    if (expert && p.career === 'entrepreneur') {
      // Mode expert : l'entrepreneur n'a pas de salaire, il vit de ses entreprises
      income = 0;
    } else if (career) {
      income *= career.incomeMult * p.salaryFactor * Math.pow(1 + career.growth, t - 1);
      if (career.cycle) {
        const k = career.cycle[prevRegime ?? 'normal'];
        income *= k;
        if (k >= 1.3) log.incomeNote = 'boom';
        else if (k <= 0.65) log.incomeNote = 'bust';
      }
    } else if (mode === 'adulte') {
      income *= Math.pow(1 + REAL_WAGE_GROWTH, t - 1);
    }
    if (expert && (p.career === 'salarie' || p.career === 'fonctionnaire')) income *= RANKS[p.rank].mult;
    if (expert) income += expertStartTurn(state, p, log, makeDebt);
    if (profile.sideGigs && t % 2 === 0) income += 3 * state.priceLevel;
    const active = activeEffects(p, t);
    const ENT = CAREERS.entrepreneur.cycle!;
    for (const e of active) if (e.income) income += e.income * state.priceLevel * (e.regime ? ENT[prevRegime ?? 'normal'] : 1);
    for (const e of active) if (e.incomeShare) income *= Math.max(0, 1 + e.incomeShare);
    if (p.pendingLoss) { income *= 1 - p.pendingLoss; p.pendingLoss = 0; }
    if (p.burnoutNext) { income *= 0.9; log.burnout = true; p.burnoutNext = false; }
    income = roundFor(state, income);
    const lifeCost = profile.expenses * p.expenseFactor + (mode === 'adulte' ? p.children * CHILD_COST : 0)
      + active.reduce((s, e) => s + (e.expenses ?? 0), 0);
    const expenses = roundFor(state, lifeCost * state.priceLevel);
    // Sérénité ou stress du métier, vie de famille, effets en cours
    const rankMood = expert && (p.career === 'salarie' || p.career === 'fonctionnaire') ? RANKS[p.rank].bonheur : 0;
    const mood = (p.career ? (expert && p.career === 'entrepreneur' ? EXPERT_ENTREPRENEUR_BONHEUR : CAREERS[p.career].bonheur) : 0) + rankMood + (p.children > 0 ? FAMILY_BONHEUR : 0) + active.reduce((s, e) => s + (e.bonheur ?? 0), 0);
    p.bonheur = Math.max(0, Math.min(100, p.bonheur + mood));
    const premium = p.insured ? Math.max(mode === 'enfant' ? 1 : 0, roundFor(state, mp.insurancePremium * state.priceLevel)) : 0;

    let service = 0;
    for (const d of p.debts) {
      const interest = d.principal * d.rate;
      const pay = Math.min(d.principal + interest, d.payment);
      d.principal += interest - pay;
      service += pay;
    }
    p.debts = p.debts.filter((d) => d.principal > 0.5);

    // Garde-fou : renégociation des dettes chères devenues trop lourdes.
    for (const d of p.debts) {
      if (d.rate >= 0.1 && d.principal > RENEGO.triggerShareOfIncome * Math.max(income, 1)) {
        d.rate = RENEGO.rate;
        d.payment = annuity(d.principal, RENEGO.rate, RENEGO.years);
        d.label += ' (renégocié)';
      }
    }

    p.cash += income - expenses - premium - service;
    log.income = income;
    log.expenses = expenses + premium;
    log.debtService = service;

    // 2. Carte Vie
    const vr = rng(seed, p.slot, t, 'vie');
    const vie = vr.pick(VIE_CARDS[mode].filter((c) => (!c.careers || (p.career && c.careers.includes(p.career)))
      && (!c.needsPot || p.pots[c.needsPot] > 0)));
    log.vie = vie;
    const e = vie.effect;
    if (e.type === 'depense') {
      const covered = e.assurable && p.insured;
      const cost = covered ? 0 : roundFor(state, e.amount * state.priceLevel);
      p.cash -= cost;
      log.vieCost = cost;
    } else if (e.type === 'gain') {
      const g = roundFor(state, e.amount * state.priceLevel);
      p.cash += g;
      log.vieCost = -g;
    } else if (e.type === 'perte_revenu') {
      if (career?.protectedJob && vie.id === 'chomage') log.incomeNote = 'protected';
      else if (!p.insured) p.pendingLoss = e.share;
    } else if (e.type === 'vacance') {
      p.vacance = true;
    } else if (e.type === 'loyerChoc') {
      p.rentShocks.push({ pot: e.pot, share: e.share, to: t + e.turns - 1 });
    } else if (e.type === 'mentor') {
      p.mentorUntil = t + 5;
    }
    if (p.cash < 0) log.forcedSale = forcedRaise(state, p, -p.cash);

    // Carte Tentation
    if (t % mp.tentationEvery === 0 || profile.extraTentation) {
      log.tentation = rng(seed, p.slot, t, 'tentation').pick(TENTATIONS[mode]);
    }
    if (expert) p.business = companiesEquity(state, p);
    // Carrefour de vie
    const cr = rng(seed, p.slot, t, 'carrefour');
    log.carrefour = carrefourFor(state, p, cr.pick, CARREFOUR_EVERY[mode]);
    if (log.carrefour) p.seen.push(log.carrefour.id);
    p.current = log;
  }
}

/** Coût d'une tentation au tour courant (0 si achetée à crédit). */
export function tentationCost(state: GameState, p: Player): number {
  const tn = p.current?.tentation;
  if (!tn) return 0;
  return tn.credit ? 0 : roundFor(state, tn.cost * state.priceLevel);
}

export function sellable(state: GameState, p: Player, k: PotId): number {
  return k === 'pe' ? unlockedPe(p, state.tour) : p.pots[k];
}

/** Plafond d'emprunt immobilier pour un apport donné (adulte). */
export function maxMortgage(state: GameState, p: Player, apport: number): number {
  if (state.config.mode !== 'adulte' || apport <= 0) return 0;
  const income = Math.max(1, p.current?.income ?? 0);
  const service = p.debts.reduce((s, d) => s + d.payment, 0);
  const room = MORTGAGE.maxDebtRatio * income - service;
  if (room <= 0) return 0;
  const byRatio = (room * (1 - Math.pow(1 + MORTGAGE.rate, -MORTGAGE.years))) / MORTGAGE.rate;
  return Math.max(0, Math.min(apport * MORTGAGE.maxLtvMultiple, byRatio));
}

export function applyDecision(state: GameState, slot: number, d: Decision): void {
  const p = state.players[slot];
  const t = state.tour;
  const { mode } = state.config;
  const mp = MODE[mode];
  const allowed = openPots(state);

  // 1. Ventes volontaires : immédiates (livret, ETF, obligations, crypto, PE débloqué) ou différées (immobilier)
  for (const k of ALL_POTS) {
    const amount = Math.min(d.sell[k] ?? 0, sellable(state, p, k));
    if (amount <= 0) continue;
    if (k === 'pe') { sellPe(p, t, amount); p.cash += amount; continue; }
    p.pots[k] -= amount;
    if (isImmo(k)) {
      const kind = IMMO_KINDS[k as 'immo'];
      p.pendingSales.push({ pot: k, amount: amount * (1 - kind.exitFee), arrive: t + kind.saleDelay });
    } else {
      p.cash += amount;
    }
  }
  // Ventes à réméré : argent tout de suite, avec décote
  for (const k of IMMO_POTS) {
    const amount = Math.min(d.remere?.[k] ?? 0, p.pots[k]);
    if (amount > 0) sellRemere(state, p, k, amount);
  }
  // Rachat de biens vendus à réméré
  for (const i of [...(d.buyback ?? [])].sort((a, b) => b - a)) {
    const x = p.remeres[i];
    if (!x) continue;
    const price = buybackPrice(x, t);
    if (price > p.cash + 1e-6) continue;
    p.cash -= price;
    p.pots[x.pot] += x.value;
    p.remeres.splice(i, 1);
  }

  // 1 ter. Mode expert : carrière, sociétés
  if (state.config.expert && mode === 'adulte') {
    expertDecide(state, p, d, currentLog(p), state.priceLevel);
    p.business = companiesEquity(state, p);
  }

  // 1 bis. Carrefour de vie : payé avec la trésorerie, puis en puisant dans l'épargne disponible si besoin
  const lg = currentLog(p);
  if (lg.carrefour) {
    const i = d.carrefourChoice ?? lg.carrefour.options.length - 1;
    const opt = lg.carrefour.options[i];
    const cost = opt ? lifeCost(state, opt.effect) : 0;
    if (opt && cost <= liquidAssets(p, t) + 1e-6) {
      if (cost > p.cash) forcedRaise(state, p, cost - p.cash);
      applyLife(state, p, opt.effect);
      lg.carrefourChoice = i;
    } else {
      lg.carrefourChoice = lg.carrefour.options.length - 1;
    }
  }

  // 2. Remboursement anticipé, dettes les plus chères d'abord
  let repay = Math.min(Math.max(0, d.repay), Math.max(0, p.cash), totalDebt(p));
  for (const debt of [...p.debts].sort((a, b) => b.rate - a.rate)) {
    if (repay <= 0) break;
    const take = Math.min(debt.principal, repay);
    debt.principal -= take;
    repay -= take;
    p.cash -= take;
  }
  p.debts = p.debts.filter((x) => x.principal > 0.5);

  // 3. Assurance (prime prélevée au prochain tour)
  p.insured = d.insured;

  // 4. Tentation
  const log = currentLog(p);
  const tn = log.tentation;
  if (tn && d.acceptTentation) {
    const cost = tentationCost(state, p);
    if (tn.credit) {
      const amount = roundFor(state, tn.cost * state.priceLevel);
      p.debts.push(makeDebt(tn.title, amount, tn.credit.rate, tn.credit.years, `t${t}`));
      p.bonheur += tn.bonheur;
      log.tentationAccepted = true;
    } else if (cost <= p.cash + 1e-6) {
      p.cash -= cost;
      p.bonheur += tn.bonheur;
      log.tentationAccepted = true;
    }
  }

  // 5. Placements (seulement dans les pots ouverts)
  const wanted = allowed.map((k) => [k, Math.max(0, d.invest[k] ?? 0)] as const).filter(([, v]) => v > 0);
  const total = wanted.reduce((s, [, v]) => s + v, 0);
  const factor = total > p.cash ? Math.max(0, p.cash) / total : 1;
  for (const [k, raw] of wanted) {
    const v = raw * factor;
    if (v <= 0) continue;
    if (k === 'pe') {
      if (v < mp.peTicket * state.priceLevel * 0.999) continue;
      p.peLots.push({ amount: v, unlock: t + mp.peLock });
      p.pots.pe += v;
      p.cash -= v;
    } else if (isImmo(k)) {
      const wantCredit = k === 'immo' ? (d.immoCredits?.immo ?? d.immoCredit) : (d.immoCredits?.[k] ?? 0);
      const credit = Math.min(Math.max(0, wantCredit), maxMortgage(state, p, v));
      if (credit > 0) p.debts.push(makeDebt('Crédit locatif', credit, MORTGAGE.rate, MORTGAGE.years, `m${t}`));
      const fee = p.mentorUntil >= t ? 0 : IMMO_ENTRY_FEE;
      p.pots[k] += (v + credit) * (1 - fee);
      p.cash -= v;
    } else {
      p.pots[k] += v;
      p.cash -= v;
    }
  }
  if (Math.abs(p.cash) < 1e-6) p.cash = 0;
}

/** Coût immédiat d'un choix de vie, au niveau de prix du moment. */
export function lifeCost(state: GameState, e: LifeEffect): number {
  return e.cost ? roundFor(state, e.cost * state.priceLevel) : 0;
}

function applyLife(state: GameState, p: Player, e: LifeEffect): void {
  const t = state.tour;
  const price = state.priceLevel;
  p.cash -= lifeCost(state, e);
  if (e.gain) p.cash += roundFor(state, e.gain * price);
  if (e.bonheur) p.bonheur = Math.max(0, Math.min(100, p.bonheur + e.bonheur));
  if (e.sellBusiness) { p.cash += p.business * e.sellBusiness; p.business = 0; }
  if (e.career && e.career !== p.career) {
    p.career = e.career;
    p.careerSince = t;
    if (e.career !== 'entrepreneur') p.salaryFactor = 1;
  }
  if (e.salary) p.salaryFactor *= e.salary;
  if (e.expenseMult) p.expenseFactor *= e.expenseMult;
  if (e.child) p.children += 1;
  if (e.couple) p.couple = true;
  if (e.business) {
    p.business += e.business.value * price;
    const dbt = e.business.debt;
    if (dbt) p.debts.push(makeDebt('Crédit de reprise', dbt.principal * price, dbt.rate, dbt.years, `r${t}`));
  }
  if (e.temp) {
    const from = t + (e.temp.delay ?? 1);
    p.effects.push({ ...e.temp, from, to: from + e.temp.turns - 1 });
  }
}

function pointsFor(ratio: number): number {
  if (ratio >= 1) return 100;
  if (ratio >= 0.5) return Math.round(ratio * 100);
  return 0;
}

export function resolveTurn(state: GameState): void {
  const t = state.tour;
  const m = state.market[t - 1];
  const R = REGIMES[m.regime];
  const threshold = state.config.mode === 'adulte' ? 500 : 3;

  for (const p of state.players) {
    const log = currentLog(p);
    const v0 = investable(p);
    p.pots.livret *= 1 + R.livret / 100;
    p.pots.oblig *= 1 + R.oblig / 100;
    p.pots.actions *= 1 + (R.actions + m.noise) / 100;
    let rent = 0;
    for (const k of IMMO_POTS) {
      const kind = IMMO_KINDS[k];
      const shock = p.rentShocks.filter((x) => x.pot === k).reduce((s, x) => Math.max(s, x.share), 0);
      const vac = k === 'immo' && p.vacance ? 1 : 0;
      rent += p.pots[k] * kind.rent * (kind.rentCycle?.[m.regime] ?? 1) * (1 - Math.max(shock, vac));
      const valo = kind.valo === 'immo' ? R.immo : kind.valo[m.regime];
      p.pots[k] *= 1 + valo / 100;
      for (const x of p.remeres) if (x.pot === k) x.value *= 1 + valo / 100;
    }
    for (const lot of p.peLots) lot.amount *= 1 + (R.pe + m.noise) / 100;
    p.pots.pe = p.peLots.reduce((s, l) => s + l.amount, 0);
    p.pots.spec *= 1 + m.spec / 100;
    p.home *= 1 + R.immo / 100;
    if (state.config.expert) p.business = companiesEquity(state, p);
    else p.business *= 1 + (R.pe + m.noise) / 100;
    p.cash += rent;
    p.vacance = false;

    const v1 = investable(p);
    log.gain = v1 + rent - v0;
    if (v0 > threshold) {
      const r = (v1 + rent - v0) / v0;
      log.portfolioReturn = r * 100;
      p.index *= 1 + r;
      p.peak = Math.max(p.peak, p.index);
      p.currentDD = (1 - p.index / p.peak) * 100;
      p.maxDD = Math.max(p.maxDD, p.currentDD);
    }
  }

  state.priceLevel *= 1 + R.inflation / 100;

  for (const p of state.players) {
    const log = currentLog(p);
    for (const o of p.objectives.filter((x) => x.tour === t)) {
      let ratio: number;
      if (o.kind === 'depense') {
        const amount = roundFor(state, o.amount * state.priceLevel);
        const liquid = liquidAssets(p, t);
        ratio = amount > 0 ? Math.min(1, liquid / amount) : 1;
        const pay = Math.min(amount, liquid);
        if (p.cash < pay) forcedRaise(state, p, pay - p.cash);
        p.cash -= pay;
        if (o.becomesHome) p.home += pay;
      } else if (o.kind === 'patrimoine') {
        ratio = netWorth(p) / (o.amount * state.priceLevel);
      } else {
        ratio = liberte(state, p) / o.amount;
      }
      const result: ObjectiveResult = { ratio, points: pointsFor(ratio), done: ratio >= 1 };
      p.results[o.id] = result;
      p.bonheur += result.done ? 8 : -4;
      log.objectivesDue.push({ objective: o, result });
    }
    p.bonheur = Math.max(0, Math.min(100, p.bonheur - MODE[state.config.mode].bonheurDecay));
    p.burnoutNext = p.bonheur < 20;
    p.history.push({ tour: t, netWorth: netWorth(p), investi: investable(p) });
    log.why = explainTurn(state, p, log);
    p.log.push(log);
  }
  state.phase = t >= state.turns ? 'over' : 'resolved';
}

/** Le bouton panique n'apparaît que pendant un krach. */
export function canPanic(state: GameState, p: Player): boolean {
  const m = state.market[state.tour - 1];
  return state.phase !== 'decisions' && m.regime === 'krach' && p.pots.actions + p.pots.spec > 0;
}

export function applyPanic(state: GameState, slot: number): void {
  const p = state.players[slot];
  const amount = p.pots.actions + p.pots.spec;
  p.pots.livret += amount;
  p.pots.actions = 0;
  p.pots.spec = 0;
  p.panicTour = state.tour;
  const last = p.log[p.log.length - 1];
  if (last) last.panicSold = amount;
  p.history[p.history.length - 1].netWorth = netWorth(p);
}

export function applyQuizBonus(state: GameState, slot: number, correct: number): void {
  const p = state.players[slot];
  p.bonheur = Math.min(100, p.bonheur + 2 * correct);
  const last = p.log[p.log.length - 1];
  if (last) last.quizBonus = 2 * correct;
}

export function isQuizTurn(state: GameState): boolean {
  return state.tour % 5 === 0;
}

export function nextTurn(state: GameState): void {
  if (state.phase === 'resolved') startTurn(state);
}

export function score(state: GameState, p: Player): Score {
  const profile = getProfile(p.profileId);
  const objectivePoints = p.objectives.reduce((s, o) => s + (p.results[o.id]?.points ?? 0), 0);
  const lib = Math.min(100, liberte(state, p));
  const bonheurFactor = p.bonheur >= 30 ? 1 : 0.5;
  const bonheurPoints = Math.round(p.bonheur * BONHEUR_WEIGHT);
  const stressPenalty = Math.round(2 * Math.max(0, p.maxDD - MODE[state.config.mode].stressThreshold));
  const total = Math.max(0, Math.round((objectivePoints + lib + bonheurPoints) * profile.multiplier * bonheurFactor - stressPenalty));
  return { objectivePoints, liberte: lib, bonheurPoints, multiplier: profile.multiplier, bonheurFactor, stressPenalty, total };
}
