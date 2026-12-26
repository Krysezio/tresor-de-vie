import type { CareerId, Mode, PotId, Regime, RegimeId } from './types';

/** Régimes de marché — GDD section 3. Rendements annuels en %. */
export const REGIMES: Record<RegimeId, Regime> = {
  croissance: { id: 'croissance', proba: 0.35, inflation: 2, livret: 2.5, oblig: 3, actions: 18, immo: 3, pe: 18 },
  normal: { id: 'normal', proba: 0.25, inflation: 2, livret: 2, oblig: 3, actions: 9, immo: 2, pe: 10 },
  ralentissement: { id: 'ralentissement', proba: 0.15, inflation: 1.5, livret: 2, oblig: 5, actions: -5, immo: 0, pe: 0 },
  krach: { id: 'krach', proba: 0.08, inflation: 1, livret: 1.5, oblig: 6, actions: -30, immo: -5, pe: -20 },
  inflation: { id: 'inflation', proba: 0.1, inflation: 6, livret: 4, oblig: -8, actions: -2, immo: 5, pe: 5 },
  rebond: { id: 'rebond', proba: 0.07, inflation: 2, livret: 2, oblig: 4, actions: 25, immo: 4, pe: 20 },
};

/** Probabilité d'un rebond juste après un krach. */
export const REBOUND_AFTER_CRASH = 0.35;
/** Bruit commun ajouté aux actions et au private equity, en points. */
export const NOISE = 4;
/** Spéculatif : distribution annuelle (espérance légèrement négative). */
export const SPEC_OUTCOMES = [
  { p: 0.1, r: 300 },
  { p: 0.4, r: -80 },
  { p: 0.5, r: -5 },
];

export const LOYER_NET = 0.035;
export const IMMO_ENTRY_FEE = 0.08;
export const IMMO_EXIT_FEE = 0.05;

export const IMMO_POTS = ['immo', 'immoCourt', 'immoCom'] as const;
export const isImmo = (k: PotId) => (IMMO_POTS as readonly PotId[]).includes(k);

/**
 * Les trois façons de louer un bien. Loyer net en % de la valeur, valorisation selon le régime,
 * délai et frais de vente.
 */
export const IMMO_KINDS: Record<'immo' | 'immoCourt' | 'immoCom', {
  rent: number; rentCycle?: Record<RegimeId, number>; valo: Record<RegimeId, number> | 'immo'; exitFee: number; saleDelay: number;
}> = {
  immo: { rent: 0.035, valo: 'immo', exitFee: 0.05, saleDelay: 1 },
  immoCourt: {
    rent: 0.06, valo: 'immo', exitFee: 0.05, saleDelay: 1,
    rentCycle: { croissance: 1.15, normal: 1, ralentissement: 0.85, krach: 0.4, inflation: 0.95, rebond: 1.1 },
  },
  immoCom: {
    rent: 0.07, exitFee: 0.08, saleDelay: 2,
    valo: { croissance: 2, normal: 1, ralentissement: -2, krach: -10, inflation: 3, rebond: 3 },
  },
};

/** Réméré : vendre tout de suite à 70 % de la valeur, avec le droit de racheter pendant 3 tours (C. civ. art. 1659 et s.). */
export const REMERE = { share: 0.7, years: 3, premium: 0.08 };
/** Vente rapide en version enfant : 70 % tout de suite, sans rachat. */
export const QUICK_SALE = 0.7;

export type Liquidity = 'instant' | 'delay' | 'locked';
export function liquidity(k: PotId): Liquidity {
  if (k === 'pe') return 'locked';
  return isImmo(k) ? 'delay' : 'instant';
}
export const FORCED_SALE_FEE = 0.03;
/** Revenu durable que chaque placement peut verser chaque année sans s'épuiser (jauge Liberté). */
export const SUSTAINABLE_YIELD: Record<PotId, number> = {
  livret: 0.01, oblig: 0.025, actions: 0.04, immo: 0.035, immoCourt: 0.055, immoCom: 0.065, pe: 0.04, spec: 0,
};
export const REAL_WAGE_GROWTH = 0.01;
export const MORTGAGE = { rate: 0.04, years: 20, maxLtvMultiple: 4, maxDebtRatio: 0.35 };
export const RENEGO = { triggerShareOfIncome: 0.5, rate: 0.06, years: 6 };

export interface ModeParams {
  turns: number;
  startAge: number;
  bonheurDecay: number;
  tentationEvery: number;
  insurancePremium: number;
  peLock: number;
  peTicket: number;
  unit: string;
  unitShort: string;
  stressThreshold: number; // % de baisse à partir duquel la pénalité de stress s'applique
}

export const MODE: Record<Mode, ModeParams> = {
  adulte: {
    turns: 30, startAge: 25, bonheurDecay: 2, tentationEvery: 2,
    insurancePremium: 300, peLock: 5, peTicket: 2000, unit: 'euros', unitShort: '€', stressThreshold: 25,
  },
  enfant: {
    turns: 15, startAge: 8, bonheurDecay: 2, tentationEvery: 2,
    insurancePremium: 1, peLock: 3, peTicket: 5, unit: 'pièces', unitShort: 'pièces', stressThreshold: 12,
  },
};

export interface PotMeta {
  id: PotId;
  adulte: string;
  enfant: string;
  /** Nom réel affiché sous le nom imagé (enfants de 10 ans et plus). */
  vrai: string;
  hint: { adulte: string; enfant: string };
}

export const POTS: PotMeta[] = [
  { id: 'livret', adulte: 'Livret', enfant: 'Tirelire', vrai: 'livret d\u2019épargne',
    hint: { adulte: 'Disponible, sans risque, suit à peu près l\u2019inflation.', enfant: 'Ton argent est en sécurité, mais il pousse très peu.' } },
  { id: 'oblig', adulte: 'Obligations', enfant: 'Prêt au voisin', vrai: 'obligations',
    hint: { adulte: 'Rendement modeste, souffre quand l\u2019inflation monte.', enfant: 'Le voisin te rend tes pièces plus tard, avec un petit merci en plus.' } },
  { id: 'actions', adulte: 'ETF Monde', enfant: 'Verger', vrai: 'la Bourse (actions)',
    hint: { adulte: 'Environ 7 % par an sur la durée, avec des chutes parfois fortes.', enfant: 'Tes arbres donnent beaucoup de fruits, mais certaines années gèlent.' } },
  { id: 'immo', adulte: 'Location longue durée', enfant: 'Maison qui rapporte', vrai: 'immobilier locatif',
    hint: { adulte: 'Loyer stable de 3,5 % + valorisation. 8 % de frais à l\u2019achat, 5 % à la vente.', enfant: 'Quelqu\u2019un paie pour y habiter. Acheter coûte un peu cher.' } },
  { id: 'immoCourt', adulte: 'Location courte durée', enfant: 'Maison de vacances', vrai: 'location saisonnière',
    hint: { adulte: 'Loyer d\u2019environ 6 %, qui suit le tourisme : il s\u2019effondre pendant un krach. Risque de nouvelle réglementation.', enfant: '' } },
  { id: 'immoCom', adulte: 'Local commercial', enfant: 'Boutique à louer', vrai: 'immobilier commercial',
    hint: { adulte: 'Loyer de 7 % avec un bail long, mais si le commerçant fait faillite, plus rien. Prix qui bouge peu, sauf en krach. Vente en 2 tours, 8 % de frais.', enfant: '' } },
  { id: 'pe', adulte: 'Private equity', enfant: 'Boutique du village', vrai: 'capital-investissement',
    hint: { adulte: 'Rendement élevé, mais l\u2019argent est bloqué 5 ans.', enfant: 'Tu aides une boutique à grandir. Ton argent est bloqué 3 tours.' } },
  { id: 'spec', adulte: 'Crypto / coup sûr', enfant: 'Billet de loterie', vrai: 'spéculation',
    hint: { adulte: 'Peut quadrupler… ou perdre 80 %. Espérance négative.', enfant: '' } },
];

/**
 * Déblocage progressif : le tour à partir duquel chaque placement est disponible.
 * Un nouveau placement à la fois, présenté par sa fiche découverte.
 */
export const UNLOCK: Record<'petit' | 'grand' | 'adulte', Partial<Record<PotId, number>>> = {
  petit: { livret: 1, actions: 2, immo: 4 },
  grand: { livret: 1, actions: 2, immo: 4, oblig: 6, pe: 8 },
  adulte: { livret: 1, actions: 1, immo: 1, oblig: 3, immoCourt: 4, pe: 5, immoCom: 6, spec: 7 },
};

export const unlockKey = (mode: Mode, smallKid?: boolean) => (mode === 'adulte' ? 'adulte' : smallKid ? 'petit' : 'grand');

/** Placements du mode, dans l'ordre d'affichage. */
export function allPotsFor(mode: Mode, smallKid?: boolean): PotId[] {
  if (mode === 'adulte') return ['livret', 'oblig', 'actions', 'spec', 'immo', 'immoCourt', 'immoCom', 'pe'];
  return smallKid ? ['livret', 'actions', 'immo'] : ['livret', 'oblig', 'actions', 'immo', 'pe'];
}

/** Placements ouverts au tour donné (tous si aucun tour n'est précisé). */
export function potsFor(mode: Mode, smallKid?: boolean, tour = Infinity): PotId[] {
  const u = UNLOCK[unlockKey(mode, smallKid)];
  return allPotsFor(mode, smallKid).filter((k) => (u[k] ?? 1) <= tour);
}

/** Placements qui s'ouvrent exactement à ce tour. */
export function newPotsAt(mode: Mode, smallKid: boolean | undefined, tour: number): PotId[] {
  const u = UNLOCK[unlockKey(mode, smallKid)];
  return allPotsFor(mode, smallKid).filter((k) => (u[k] ?? 1) === tour);
}

export function unlockTour(mode: Mode, smallKid: boolean | undefined, k: PotId): number {
  return UNLOCK[unlockKey(mode, smallKid)][k] ?? 1;
}

/** Rendement annuel moyen d'un placement, en %, calculé à partir des régimes. */
export function expectedReturn(k: PotId): number {
  const rs = Object.values(REGIMES);
  if (k === 'spec') return SPEC_OUTCOMES.reduce((s, o) => s + o.p * o.r, 0);
  if (isImmo(k)) {
    const kind = IMMO_KINDS[k as 'immo'];
    const valo = rs.reduce((s, r) => s + r.proba * (kind.valo === 'immo' ? r.immo : kind.valo[r.id]), 0);
    const rent = rs.reduce((s, r) => s + r.proba * kind.rent * (kind.rentCycle?.[r.id] ?? 1), 0) * 100;
    return valo + rent;
  }
  return rs.reduce((s, r) => s + r.proba * r[k as 'livret'], 0);
}

/** Pire année possible d'un placement, en %. */
export function worstYear(k: PotId): number {
  const rs = Object.values(REGIMES);
  if (k === 'spec') return Math.min(...SPEC_OUTCOMES.map((o) => o.r));
  if (isImmo(k)) {
    const kind = IMMO_KINDS[k as 'immo'];
    return Math.min(...rs.map((r) => kind.valo === 'immo' ? r.immo : kind.valo[r.id]));
  }
  const noise = k === 'actions' || k === 'pe' ? NOISE : 0;
  return Math.min(...rs.map((r) => r[k as 'livret'])) - noise;
}

export const REGIME_LABEL: Record<RegimeId, { adulte: string; enfant: string }> = {
  croissance: { adulte: 'Croissance', enfant: 'Belle saison' },
  normal: { adulte: 'Année normale', enfant: 'Saison tranquille' },
  ralentissement: { adulte: 'Ralentissement', enfant: 'Saison grise' },
  krach: { adulte: 'Krach', enfant: 'Grosse tempête' },
  inflation: { adulte: 'Inflation', enfant: 'Tout devient plus cher' },
  rebond: { adulte: 'Rebond', enfant: 'Le soleil revient' },
};

export const REGIME_STORIES: Record<RegimeId, { adulte: string[]; enfant: string[] }> = {
  croissance: {
    adulte: ['Les entreprises embauchent et les bénéfices montent.', 'Une vague d\u2019innovations dope les marchés.', 'La confiance revient : les consommateurs dépensent.'],
    enfant: ['Il fait beau, les arbres du Verger débordent de fruits.', 'Les boutiques du village ont plein de clients.'],
  },
  normal: {
    adulte: ['Une année sans histoire : l\u2019économie avance doucement.', 'Les marchés progressent sans éclat.'],
    enfant: ['Une saison calme. Les fruits poussent normalement.', 'Rien de spécial au village cette année.'],
  },
  ralentissement: {
    adulte: ['Les commandes ralentissent, les entreprises prudentes.', 'Les banques prêtent moins, l\u2019activité freine.'],
    enfant: ['Un été pluvieux : moins de fruits que prévu.', 'Les clients se font rares dans les boutiques.'],
  },
  krach: {
    adulte: ['La bulle éclate : tout le monde vend en même temps.', 'Les banques vacillent ; même l\u2019immobilier baisse.', 'Une pandémie met l\u2019économie à l\u2019arrêt.'],
    enfant: ['Une grosse tempête casse des branches du Verger.', 'La grêle tombe sur le village : tout le monde a peur.'],
  },
  inflation: {
    adulte: ['L\u2019énergie double : la baguette passe de 1,20 € à 1,40 €.', 'Les prix flambent, les taux d\u2019intérêt montent.'],
    enfant: ['Tout coûte plus cher : la glace passe de 2 à 3 pièces.', 'Le boulanger augmente ses prix.'],
  },
  rebond: {
    adulte: ['La reprise : ceux qui n\u2019ont pas vendu récupèrent leurs pertes.', 'Les marchés repartent plus vite que prévu.'],
    enfant: ['Le soleil revient : les arbres repoussent plus forts.', 'Après la tempête, le Verger refleurit.'],
  },
};

/** Panier de courses : prix de départ, indexés sur l'inflation cumulée. */
export const BASKET: Record<Mode, { label: string; price: number }[]> = {
  adulte: [
    { label: 'Baguette', price: 1.2 },
    { label: 'Place de cinéma', price: 11 },
    { label: 'Plein d\u2019essence', price: 75 },
    { label: 'Vélo', price: 400 },
  ],
  enfant: [
    { label: 'Glace', price: 2 },
    { label: 'Livre', price: 8 },
    { label: 'Ballon', price: 15 },
    { label: 'Vélo', price: 60 },
  ],
};

/** Métiers (version adulte) : revenu, sensibilité à la conjoncture, sérénité. */
export interface Career {
  id: CareerId;
  label: string;
  incomeMult: number;
  /** Multiplicateur du revenu selon le régime de l'année précédente (absent = revenu stable). */
  cycle?: Record<RegimeId, number>;
  bonheur: number; // par tour : + sérénité, − stress
  growth: number; // progression réelle annuelle
  protectedJob?: boolean;
  pitch: string;
}

export const CAREERS: Record<CareerId, Career> = {
  salarie: { id: 'salarie', label: 'Salarié', incomeMult: 1, bonheur: 1, growth: 0.01,
    pitch: 'Salaire régulier, congés payés, chômage en cas de licenciement. Sérénité + 1 par an.' },
  fonctionnaire: { id: 'fonctionnaire', label: 'Fonctionnaire', incomeMult: 0.9, bonheur: 1.5, growth: 0.005, protectedJob: true,
    pitch: 'Salaire un peu plus bas, mais emploi garanti : jamais licencié. Sérénité + 1,5 par an.' },
  independant: { id: 'independant', label: 'Indépendant', incomeMult: 1.15, bonheur: 0, growth: 0.01,
    cycle: { croissance: 1.2, normal: 1, ralentissement: 0.8, krach: 0.6, inflation: 0.9, rebond: 1.1 },
    pitch: 'Tu factures tes clients : environ 15 % de plus qu\u2019un salarié, mais moins les mauvaises années. Pas de chômage.' },
  entrepreneur: { id: 'entrepreneur', label: 'Entrepreneur', incomeMult: 1.3, bonheur: -1.5, growth: 0.02,
    cycle: { croissance: 1.6, normal: 1.1, ralentissement: 0.6, krach: 0.25, inflation: 0.85, rebond: 1.4 },
    pitch: 'Revenu très variable : jusqu\u2019à 2 fois un salaire les bonnes années, presque rien pendant un krach. Ton entreprise prend de la valeur. Stress − 1,5 par an.' },
};

/** Coût annuel d'un enfant (adulte, en euros d'aujourd'hui) et bonheur d'une vie de famille. */
export const CHILD_COST = 3500;
export const FAMILY_BONHEUR = 1;
/** Tours où un carrefour de vie est proposé. */
export const CARREFOUR_EVERY: Record<Mode, { first: number; every: number }> = {
  adulte: { first: 2, every: 3 },
  enfant: { first: 3, every: 3 },
};
