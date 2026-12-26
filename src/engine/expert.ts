import { rng } from './rng';
import type {
  CareerAction, CareerId, Company, Decision, GameState, Offer, Player, RegimeId, SectorId, SkillId, TurnLog,
} from './types';

/**
 * Mode expert (adulte).
 * Salarié ou fonctionnaire : on grimpe les échelons grâce aux compétences, on passe des concours.
 * Entrepreneur : plus de salaire, on vit de ses entreprises, rachetées parmi 3 offres à chaque tour.
 */

export const SKILLS: Record<SkillId, string> = {
  tech: 'Technique', mgmt: 'Management', com: 'Commercial', fin: 'Finance',
};

/** Échelons du salariat. Le salaire est multiplié, le stress augmente. */
export const RANKS = [
  { label: 'Employé', mult: 1, bonheur: 0, need: null as null | { skill: SkillId; level: number } },
  { label: 'Confirmé', mult: 1.15, bonheur: 0, need: { skill: 'tech' as SkillId, level: 2.5 } },
  { label: 'Manager', mult: 1.35, bonheur: -0.5, need: { skill: 'mgmt' as SkillId, level: 3 } },
  { label: 'Cadre dirigeant', mult: 1.6, bonheur: -1, need: { skill: 'mgmt' as SkillId, level: 4.5 } },
];
/** Il faut rester au moins ce nombre de tours à un échelon avant de postuler plus haut. */
export const MIN_TOURS_IN_RANK = 3;
/** En mode expert le stress de l'entrepreneur vient surtout des sociétés qu'il dirige (voir expertStartTurn). */
export const EXPERT_ENTREPRENEUR_BONHEUR = -0.5;

export interface Sector {
  label: string;
  ebe: number; // résultat annuel typique avant rémunération du dirigeant (euros d'aujourd'hui)
  multiple: number; // prix = multiple × résultat
  cycle: Record<RegimeId, number>;
  shock: number; // probabilité annuelle d'un coup dur (gros client perdu, sinistre…)
  growth: number; // croissance annuelle du résultat
  skill: SkillId;
  names: string[];
  pitch: string;
}

export const SECTORS: Record<SectorId, Sector> = {
  boulangerie: { label: 'Boulangerie', ebe: 60000, multiple: 4, growth: 0.01, shock: 0.04, skill: 'tech',
    cycle: { croissance: 1.05, normal: 1, ralentissement: 0.97, krach: 0.92, inflation: 0.9, rebond: 1.03 },
    names: ['Boulangerie du Port', 'Au Pain Doré', 'Fournil de la Place'], pitch: 'Activité stable, peu sensible à la crise. Métier technique.' },
  btp: { label: 'Entreprise du bâtiment', ebe: 90000, multiple: 3, growth: 0.02, shock: 0.07, skill: 'mgmt',
    cycle: { croissance: 1.3, normal: 1.05, ralentissement: 0.75, krach: 0.4, inflation: 0.9, rebond: 1.2 },
    names: ['Rénov\u2019Ouest', 'Maçonnerie Le Gall', 'Bâti Armor'], pitch: 'Très sensible au cycle : excellent en croissance, dur en krach. Il faut savoir manager.' },
  web: { label: 'Agence web', ebe: 70000, multiple: 5, growth: 0.05, shock: 0.1, skill: 'com',
    cycle: { croissance: 1.3, normal: 1.05, ralentissement: 0.8, krach: 0.5, inflation: 0.95, rebond: 1.2 },
    names: ['Pixel & Co', 'Agence Lumen', 'Studio Écume'], pitch: 'Croissance forte, mais dépend de quelques clients : coups durs fréquents.' },
  transport: { label: 'Transport et logistique', ebe: 80000, multiple: 3.5, growth: 0.02, shock: 0.07, skill: 'mgmt',
    cycle: { croissance: 1.2, normal: 1, ralentissement: 0.8, krach: 0.5, inflation: 0.75, rebond: 1.1 },
    names: ['Transports Kerval', 'Logistique Émeraude', 'Express Rance'], pitch: 'Sensible au carburant et au cycle. Il faut savoir manager une équipe.' },
  compta: { label: 'Cabinet comptable', ebe: 75000, multiple: 6, growth: 0.02, shock: 0.02, skill: 'fin',
    cycle: { croissance: 1.02, normal: 1, ralentissement: 1, krach: 0.95, inflation: 1, rebond: 1.02 },
    names: ['Cabinet Audit Ouest', 'Expertise & Conseil', 'Fiduciaire du Parc'], pitch: 'Très stable, mais cher à l\u2019achat. Métier de la finance.' },
  ecommerce: { label: 'Boutique en ligne', ebe: 55000, multiple: 6, growth: 0.08, shock: 0.14, skill: 'com',
    cycle: { croissance: 1.4, normal: 1.1, ralentissement: 0.8, krach: 0.6, inflation: 0.85, rebond: 1.3 },
    names: ['Maison Galet', 'Bretagne Box', 'Oh My Crêpe'], pitch: 'Peut exploser… ou s\u2019effondrer. Le plus risqué de tous.' },
  coiffure: { label: 'Salon de coiffure', ebe: 40000, multiple: 3, growth: 0.01, shock: 0.04, skill: 'tech',
    cycle: { croissance: 1.05, normal: 1, ralentissement: 0.95, krach: 0.85, inflation: 0.95, rebond: 1.05 },
    names: ['Salon Ciseaux d\u2019Or', 'L\u2019Atelier Coiffure', 'Hair Malo'], pitch: 'Petite affaire stable et abordable. Métier technique.' },
  restaurant: { label: 'Restaurant', ebe: 60000, multiple: 3, growth: 0.01, shock: 0.1, skill: 'com',
    cycle: { croissance: 1.2, normal: 1, ralentissement: 0.8, krach: 0.4, inflation: 0.85, rebond: 1.15 },
    names: ['Le Corsaire', 'Crêperie des Remparts', 'Bistrot de la Cale'], pitch: 'Bonnes années très rentables, mais fragile en crise et coups durs fréquents.' },
};

/** Une année de coup dur : la société perd de l'argent (−20 % du résultat normal). */
export const SHOCK_RESULT = -0.2;
/** Chance annuelle de décollage durable, par secteur. */
export const BOOM_CHANCE: Record<SectorId, number> = {
  boulangerie: 0.02, btp: 0.04, web: 0.08, transport: 0.03, compta: 0.02, ecommerce: 0.1, coiffure: 0.02, restaurant: 0.04,
};

/** Prix des entreprises selon le climat de l'année précédente : on achète moins cher quand tout le monde a peur. */
export const MARKET_FACTOR: Record<RegimeId, number> = {
  croissance: 1.2, normal: 1, ralentissement: 0.9, krach: 0.7, inflation: 0.95, rebond: 1,
};

/** Partage du résultat d'une entreprise. */
export const SPLIT = {
  salary: 0.45, // rémunération du dirigeant (le joueur, ou un gérant)
  tax: 0.25, // impôt et investissements sur le reste
  reserve: 0.25, // trésorerie gardée dans la société, en part du résultat
  flatTax: 0.3, // impôt sur les dividendes
  saleFee: 0.05,
};

/** Crédit de reprise : sans caution la banque prête 50 % du prix, avec caution 75 %, et l'annuité ne doit pas dépasser 40 % du résultat. */
export const LBO = { rate: 0.05, years: 7, noCaution: 0.5, withCaution: 0.75, coverage: 0.35 };

export const FORMATION_COST = 1500;
/** Allocation versée l'année d'une faillite qui laisse le joueur sans société. */
export const RETURN_TO_WORK = 15000;
export const CONCOURS_COST = 500;

export const startSkills = (profileId: string): Record<SkillId, number> => {
  const base: Record<SkillId, number> = { tech: 1, mgmt: 1, com: 1, fin: 1 };
  if (profileId === 'apprenti') base.tech = 2;
  if (profileId === 'etudiant') { base.fin = 2; base.com = 1.5; }
  if (profileId === 'entrepreneur') { base.mgmt = 2; base.com = 2; }
  if (profileId === 'rentier' || profileId === 'heritier') base.fin = 1.5;
  return base;
};

/** Combien d'entreprises le joueur peut diriger lui-même. Les autres ont besoin d'un gérant. */
export const maxSelf = (p: Player) => 1 + Math.floor(p.skills.mgmt / 2);

function annuity(principal: number, rate: number, years: number) {
  return (principal * rate) / (1 - Math.pow(1 + rate, -years));
}

export const companyAge = (c: Company, t: number) => Math.max(0, t - c.since);

/** Résultat normal actuel (sans coup dur), en euros courants. */
export function normalEbe(c: Company, t: number, priceLevel: number): number {
  return c.ebe * Math.pow(1 + SECTORS[c.sector].growth, companyAge(c, t)) * (priceLevel / c.price0);
}

export function companyValue(state: GameState, c: Company, t = state.tour): number {
  const prev = t > 1 ? state.market[t - 2].regime : 'normal';
  return normalEbe(c, t, state.priceLevel) * SECTORS[c.sector].multiple * MARKET_FACTOR[prev];
}

/** Ce que vaut la société pour le joueur : valeur moins dette (sans caution, jamais négatif). */
export function companyEquity(state: GameState, c: Company): number {
  const net = companyValue(state, c) + c.cash - c.debt;
  return c.caution ? net : Math.max(0, net);
}

/** Les 3 entreprises proposées à ce joueur ce tour. */
export function drawOffers(state: GameState, p: Player): Offer[] {
  const t = state.tour;
  const r = rng(state.config.seed, p.slot, t, 'offres');
  const ids = Object.keys(SECTORS) as SectorId[];
  const picked: SectorId[] = [];
  while (picked.length < 3) {
    const s = r.pick(ids);
    if (!picked.includes(s)) picked.push(s);
  }
  const prev = t > 1 ? state.market[t - 2].regime : 'normal';
  return picked.map((s) => {
    const sec = SECTORS[s];
    const size = 0.6 + 1.2 * r.next();
    const ebe = Math.round((sec.ebe * size * state.priceLevel) / 1000) * 1000;
    return { sector: s, name: r.pick(sec.names), ebe, price: Math.round((ebe * sec.multiple * MARKET_FACTOR[prev]) / 1000) * 1000 };
  });
}

/** Ce que le joueur toucherait en dirigeant lui-même la société une année normale (salaire seul). */
export const expectedSalary = (o: Offer) => o.ebe * SPLIT.salary * 0.9;

/** Montage du rachat : prêt bancaire, apport nécessaire, annuité. */
export function financing(o: Offer, caution: boolean) {
  const byPrice = o.price * (caution ? LBO.withCaution : LBO.noCaution);
  const byCoverage = (LBO.coverage * o.ebe * (1 - Math.pow(1 + LBO.rate, -LBO.years))) / LBO.rate;
  const loan = Math.round(Math.min(byPrice, byCoverage) / 1000) * 1000;
  const payment = annuity(loan, LBO.rate, LBO.years);
  // La banque finance aussi un coussin de trésorerie (6 mois d'échéances) pour passer un premier coup dur
  const buffer = Math.round(payment / 2 / 100) * 100;
  return { loan, apport: o.price - loan, payment, buffer };
}

/** Chance de réussir une candidature ou un concours. */
export function careerChance(p: Player, a: CareerAction): number {
  if (a.kind === 'postuler') {
    const next = RANKS[p.rank + 1];
    if (!next?.need) return 0;
    return Math.max(0.05, Math.min(0.85, 0.35 + 0.15 * (p.skills[next.need.skill] - next.need.level)));
  }
  if (a.kind === 'concours') {
    return Math.max(0.15, Math.min(0.85, 0.25 + 0.1 * (p.skills.fin + p.skills.tech)));
  }
  return 1;
}

export function careerActionsFor(p: Player, t: number): CareerAction['kind'][] {
  const out: CareerAction['kind'][] = ['formation'];
  if ((p.career === 'salarie' || p.career === 'fonctionnaire') && p.rank < RANKS.length - 1 && t - p.rankSince >= MIN_TOURS_IN_RANK) out.push('postuler');
  if (p.career !== 'fonctionnaire' && !(p.career === 'entrepreneur' && p.companies.length > 0)) out.push('concours');
  if (p.career !== 'entrepreneur') out.push('entreprendre');
  if (p.career === 'entrepreneur' && p.companies.length === 0) out.push('salariat');
  return out;
}

/** Progression des compétences selon le métier exercé. */
function learn(p: Player): void {
  const add = (k: SkillId, x: number) => { p.skills[k] = Math.min(5, p.skills[k] + x); };
  switch (p.career) {
    case 'salarie':
      if (p.rank === 0) add('tech', 0.3);
      else if (p.rank === 1) { add('tech', 0.2); add('mgmt', 0.15); }
      else { add('mgmt', 0.3); add('fin', 0.1); }
      break;
    case 'fonctionnaire': add('fin', 0.2); add('mgmt', 0.1); break;
    case 'independant': add('com', 0.3); add('tech', 0.1); break;
    case 'entrepreneur':
      if (p.companies.length) { add('mgmt', 0.2); add('com', 0.2); add('fin', 0.15); }
      break;
  }
}

/**
 * Début de tour (mode expert) : progression, vie des entreprises, salaire et dividendes du dirigeant.
 * Retourne le revenu du joueur tiré de ses entreprises.
 */
export function expertStartTurn(state: GameState, p: Player, log: TurnLog, makeDebt: (label: string, principal: number, rate: number, years: number, id: string) => Player['debts'][number]): number {
  const t = state.tour;
  learn(p);
  const prev = t > 1 ? state.market[t - 2].regime : 'normal';
  let income = 0;
  const bankrupt: NonNullable<TurnLog['bankrupt']> = [];
  for (const c of p.companies) {
    const sec = SECTORS[c.sector];
    const r = rng(state.config.seed, p.slot, t, c.id);
    const young = companyAge(c, t) < 2 ? 1.3 : 1;
    c.shock = r.next() < sec.shock * young;
    // Décollage : un gros client, un nouveau marché… le résultat normal grimpe durablement de 30 %
    c.boom = !c.shock && r.next() < BOOM_CHANCE[c.sector] * (c.self ? 1 + 0.1 * p.skills.com : 1);
    if (c.boom) c.ebe *= 1.3;
    const skill = c.self ? 0.85 + 0.05 * p.skills[sec.skill] : 0.9 + 0.03 * p.skills.mgmt;
    const result = normalEbe(c, t, state.priceLevel) * sec.cycle[prev] * skill * (c.shock ? SHOCK_RESULT : 1);
    c.lastResult = result;
    const salary = Math.max(0, result) * SPLIT.salary; // payée au joueur, ou au gérant
    c.lastSalary = c.self ? salary : 0;
    if (c.self) income += salary;
    // Le reste, après impôts et investissements, rembourse le crédit puis s'accumule dans la société
    const available = result > 0 ? result * (1 - SPLIT.salary) * (1 - SPLIT.tax) : result;
    const interest = c.debt * c.rate;
    const pay = c.debt > 0.5 ? Math.min(c.debt + interest, c.payment) : 0;
    c.debt = Math.max(0, c.debt + interest - pay);
    c.cash += available - pay;
    const reserve = Math.max(0, normalEbe(c, t, state.priceLevel)) * SPLIT.reserve;
    c.lastDividend = 0;
    if (c.cash > reserve) {
      const div = (c.cash - reserve) * (1 - SPLIT.flatTax);
      c.lastDividend = div;
      income += div;
      c.cash = reserve;
    }
    // En difficulté si la trésorerie passe sous −15 % du résultat normal ; faillite au 2e tour d'affilée
    c.red = c.cash < -0.15 * normalEbe(c, t, state.priceLevel) ? c.red + 1 : 0;
    if (c.red >= 2) bankrupt.push({ name: c.name, caution: c.caution, debt: c.debt - Math.min(0, c.cash) });
  }
  for (const b of bankrupt) {
    const c = p.companies.find((x) => x.name === b.name)!;
    p.companies = p.companies.filter((x) => x !== c);
    p.bonheur = Math.max(0, p.bonheur - (b.caution ? 10 : 6));
    if (b.caution && b.debt > 0.5) p.debts.push(makeDebt(`Caution : dette de ${b.name}`, b.debt, 0.06, 5, `f${t}-${c.id}`));
  }
  if (bankrupt.length) log.bankrupt = bankrupt;
  // Plus aucune société : retour à l'emploi salarié (allocation chômage le temps de retrouver un poste)
  if (bankrupt.length && p.career === 'entrepreneur' && p.companies.length === 0) {
    p.career = 'salarie'; p.careerSince = t; p.rankSince = t; p.rank = 0;
    income += RETURN_TO_WORK * state.priceLevel;
    log.backToWork = true;
  }
  // Diriger plusieurs entreprises soi-même use : stress − 1 par entreprise au-delà de la première
  const selfCount = p.companies.filter((c) => c.self).length;
  if (selfCount > 1) p.bonheur = Math.max(0, p.bonheur - (selfCount - 1));
  log.offers = drawOffers(state, p);
  return income;
}

/** Décisions du mode expert, appliquées avant les placements. */
export function expertDecide(state: GameState, p: Player, d: Decision, log: TurnLog, price: number): void {
  const t = state.tour;
  // Gestion directe ou gérant
  for (const [id, self] of Object.entries(d.manage ?? {})) {
    const c = p.companies.find((x) => x.id === id);
    if (c) c.self = self;
  }
  const cap = maxSelf(p);
  let n = 0;
  for (const c of p.companies) if (c.self && ++n > cap) c.self = false;
  // Renflouer une société
  for (const [id, amount] of Object.entries(d.inject ?? {})) {
    const c = p.companies.find((x) => x.id === id);
    const a = Math.min(Math.max(0, amount), Math.max(0, p.cash));
    if (c && a > 0) { c.cash += a; p.cash -= a; }
  }
  // Céder des sociétés
  for (const id of d.sellCompanies ?? []) {
    const c = p.companies.find((x) => x.id === id);
    if (!c) continue;
    p.cash += companySaleNet(state, c);
    p.companies = p.companies.filter((x) => x !== c);
  }
  // Action de carrière
  const a = d.careerAction;
  if (a && careerActionsFor(p, t).includes(a.kind)) {
    let ok = true;
    if (a.kind === 'formation') {
      const cost = FORMATION_COST * price;
      if (p.cash >= cost) { p.cash -= cost; p.skills[a.skill] = Math.min(5, p.skills[a.skill] + 1); p.bonheur -= 1; } else ok = false;
    } else if (a.kind === 'postuler') {
      ok = rng(state.config.seed, p.slot, t, 'postuler').next() < careerChance(p, a);
      if (ok) { p.rank += 1; p.rankSince = t; p.bonheur -= 1; } else p.bonheur -= 2;
    } else if (a.kind === 'concours') {
      const cost = CONCOURS_COST * price;
      p.cash -= Math.min(cost, Math.max(0, p.cash));
      ok = rng(state.config.seed, p.slot, t, 'concours').next() < careerChance(p, a);
      if (ok) { p.career = 'fonctionnaire'; p.careerSince = t; p.rankSince = t; } else p.bonheur -= 2;
    } else if (a.kind === 'entreprendre') {
      p.career = 'entrepreneur'; p.careerSince = t; p.rank = 0;
    } else if (a.kind === 'salariat') {
      p.career = 'salarie'; p.careerSince = t; p.rankSince = t; p.rank = Math.max(0, Math.min(p.rank, 1));
    }
    log.careerResult = { action: a, ok };
  }
  // Rachat d'une entreprise
  const b = d.buy;
  const o = b && log.offers?.[b.offer];
  if (b && o) {
    const f = financing(o, b.caution);
    if (f.apport <= p.cash + 1e-6) {
      p.cash -= f.apport;
      if (p.career !== 'entrepreneur') { p.career = 'entrepreneur'; p.careerSince = t; p.rank = 0; }
      const selfOk = b.self && p.companies.filter((c) => c.self).length < cap;
      p.companies.push({
        id: `c${t}-${p.companies.length}`, sector: o.sector, name: o.name, ebe: o.ebe, since: t, price0: state.priceLevel, self: selfOk,
        cash: f.buffer, red: 0, debt: f.loan + f.buffer, rate: LBO.rate, payment: f.payment, caution: b.caution,
        lastResult: 0, lastSalary: 0, lastDividend: 0, shock: false,
      });
      log.bought = o.name;
    }
  }
}

/** Ce que rapporte la cession d'une société, après frais et remboursement de sa dette. */
export function companySaleNet(state: GameState, c: Company): number {
  const net = companyValue(state, c) * (1 - SPLIT.saleFee) + c.cash - c.debt;
  return c.caution ? net : Math.max(0, net);
}

/** Valeur nette de toutes les sociétés du joueur. */
export function companiesEquity(state: GameState, p: Player): number {
  return p.companies.reduce((s, c) => s + companyEquity(state, c), 0);
}

export const careerLabel = (c: CareerId | undefined, rank: number) =>
  c === 'salarie' || c === 'fonctionnaire' ? `${c === 'salarie' ? 'Salarié' : 'Fonctionnaire'} · ${RANKS[rank].label}` : c === 'entrepreneur' ? 'Entrepreneur' : c === 'independant' ? 'Indépendant' : '';
