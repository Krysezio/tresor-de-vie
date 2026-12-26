export type Mode = 'enfant' | 'adulte';
export type PotId = 'livret' | 'oblig' | 'actions' | 'immo' | 'immoCourt' | 'immoCom' | 'pe' | 'spec';
export type RegimeId = 'croissance' | 'normal' | 'ralentissement' | 'krach' | 'inflation' | 'rebond';
export type StrategyId = 'livret' | 'equilibre' | 'actions' | 'speculateur' | 'paniqueur' | 'cigale';
export type CareerId = 'salarie' | 'fonctionnaire' | 'independant' | 'entrepreneur';
export type SkillId = 'tech' | 'mgmt' | 'com' | 'fin';
export type SectorId = 'boulangerie' | 'btp' | 'web' | 'transport' | 'compta' | 'ecommerce' | 'coiffure' | 'restaurant';

/** Mode expert : une entreprise possédée par le joueur. */
export interface Company {
  id: string;
  sector: SectorId;
  name: string;
  ebe: number; // résultat normal annuel avant rémunération du dirigeant, au moment du rachat (euros courants)
  since: number;
  price0: number; // niveau des prix au rachat : les résultats suivent l'inflation
  self: boolean; // dirigée par le joueur (sinon par un gérant)
  cash: number; // trésorerie de la société
  red: number; // tours consécutifs avec une trésorerie négative
  debt: number; // capital restant du crédit de reprise
  rate: number;
  payment: number;
  caution: boolean; // le joueur s'est porté caution personnelle du crédit
  lastResult: number;
  lastSalary: number;
  lastDividend: number;
  shock: boolean;
  boom?: boolean;
}

/** Mode expert : une entreprise à racheter, proposée ce tour. */
export interface Offer {
  sector: SectorId;
  name: string;
  ebe: number;
  price: number;
}

export type CareerAction =
  | { kind: 'formation'; skill: SkillId }
  | { kind: 'postuler' }
  | { kind: 'concours' }
  | { kind: 'entreprendre' }
  | { kind: 'salariat' };

/** Effet d'un choix de vie. Montants en valeur d'aujourd'hui (indexés sur l'inflation). */
export interface LifeEffect {
  cost?: number; // payé tout de suite
  gain?: number; // reçu tout de suite
  bonheur?: number; // tout de suite
  career?: CareerId;
  salary?: number; // multiplie le salaire (1.15 = +15 %)
  expenseMult?: number; // multiplie les dépenses de vie
  child?: boolean;
  couple?: boolean;
  business?: { value: number; debt?: { principal: number; rate: number; years: number } };
  sellBusiness?: number; // multiple de la valeur de l'entreprise
  temp?: TempEffect;
}

export interface TempEffect {
  label: string;
  turns: number; // durée, en tours
  delay?: number; // commence après n tours
  income?: number; // par tour
  incomeShare?: number; // part du revenu en plus ou en moins (−0,5 = moitié)
  expenses?: number; // par tour
  bonheur?: number; // par tour
  regime?: boolean; // le revenu suit la conjoncture, comme une entreprise
}

export interface ActiveEffect extends TempEffect {
  from: number;
  to: number;
}

export type BotTag = 'sage' | 'prudent' | 'audacieux' | 'plaisir';

export interface LifeOption {
  label: string;
  detail: string;
  effect: LifeEffect;
  tags?: BotTag[];
}

export interface Carrefour {
  id: string;
  title: string;
  text: string;
  options: LifeOption[];
}

export interface Regime {
  id: RegimeId;
  proba: number;
  inflation: number; // % annuel
  livret: number;
  oblig: number;
  actions: number;
  immo: number; // valorisation, hors loyer
  pe: number;
}

export interface MarketYear {
  regime: RegimeId;
  noise: number; // points de %, commun actions + PE
  spec: number; // rendement du spéculatif cette année, en %
  story: number; // index du récit dans la liste du régime
}

export interface Debt {
  id: string;
  label: string;
  principal: number;
  rate: number; // décimal
  payment: number; // annuité
}

export interface PeLot {
  amount: number;
  unlock: number; // tour à partir duquel le lot est vendable
}

export type ObjectiveKind = 'depense' | 'patrimoine' | 'liberte';

export interface Objective {
  id: string;
  label: string;
  tour: number;
  kind: ObjectiveKind;
  amount: number; // € / pièces, ou % pour liberte
  becomesHome?: boolean;
}

export interface ObjectiveResult {
  ratio: number;
  points: number;
  done: boolean;
}

export interface VieCard {
  id: string;
  title: string;
  text: string;
  /** Seulement pour ces métiers (adulte). */
  careers?: CareerId[];
  /** Seulement si le joueur possède ce placement. */
  needsPot?: PotId;
  effect:
    | { type: 'depense'; amount: number; assurable?: boolean }
    | { type: 'gain'; amount: number }
    | { type: 'perte_revenu'; share: number; assurable: true }
    | { type: 'vacance' }
    | { type: 'loyerChoc'; pot: PotId; share: number; turns: number }
    | { type: 'mentor' }
    | { type: 'neutre' };
}

export interface TentationCard {
  id: string;
  title: string;
  text: string;
  cost: number;
  bonheur: number;
  credit?: { rate: number; years: number };
}

export interface Decision {
  sell: Partial<Record<PotId, number>>;
  invest: Partial<Record<PotId, number>>;
  immoCredit: number; // emprunt ajouté à l'achat en location longue durée (adulte)
  /** Emprunt par type de bien (adulte). */
  immoCredits?: Partial<Record<PotId, number>>;
  repay: number;
  /** Immobilier vendu en réméré : argent tout de suite, avec une décote. */
  remere?: Partial<Record<PotId, number>>;
  /** Réméré à racheter (index dans player.remeres). */
  buyback?: number[];
  acceptTentation: boolean;
  insured: boolean;
  carrefourChoice?: number;
  /** Mode expert */
  careerAction?: CareerAction;
  buy?: { offer: number; caution: boolean; self: boolean };
  sellCompanies?: string[];
  inject?: Record<string, number>;
  manage?: Record<string, boolean>; // true = dirigée par le joueur
}

export interface TurnLog {
  tour: number;
  income: number;
  expenses: number;
  debtService: number;
  vie?: VieCard;
  vieCost: number;
  forcedSale: number;
  tentation?: TentationCard;
  tentationAccepted: boolean;
  portfolioReturn: number | null; // %
  gain: number; // variation de valeur liée au marché + loyers
  objectivesDue: { objective: Objective; result: ObjectiveResult }[];
  panicSold: number;
  saleIn: number; // argent d'une vente immobilière arrivé ce tour
  remereLost: number; // biens perdus faute de rachat à temps
  burnout: boolean;
  quizBonus: number;
  carrefour?: Carrefour;
  carrefourChoice?: number;
  incomeNote?: 'boom' | 'bust' | 'protected';
  /** Mode expert */
  offers?: Offer[];
  careerResult?: { action: CareerAction; ok: boolean };
  backToWork?: boolean;
  bankrupt?: { name: string; caution: boolean; debt: number }[];
  bought?: string;
  why: string;
}

export interface Snapshot {
  tour: number;
  netWorth: number;
  investi: number;
}

export interface Player {
  slot: number;
  name: string;
  isBot: boolean;
  strategy: StrategyId;
  profileId: string;
  cash: number;
  pots: Record<PotId, number>; // pe = somme des lots
  peLots: PeLot[];
  home: number; // résidence principale (hors placements)
  debts: Debt[];
  bonheur: number;
  insured: boolean;
  mentorUntil: number;
  objectives: Objective[];
  results: Record<string, ObjectiveResult>;
  index: number;
  peak: number;
  maxDD: number; // %
  currentDD: number; // %
  burnoutNext: boolean;
  pendingLoss: number; // part de revenu perdue au prochain tour
  vacance: boolean;
  log: TurnLog[];
  history: Snapshot[];
  current?: TurnLog;
  panicTour?: number;
  career?: CareerId; // absent en version enfant
  careerSince: number;
  salaryFactor: number;
  expenseFactor: number;
  children: number;
  couple: boolean;
  business: number; // valeur de l'entreprise possédée
  effects: ActiveEffect[];
  /** Ventes immobilières en cours : l'argent arrive au tour indiqué. */
  pendingSales: { pot: PotId; amount: number; arrive: number }[];
  /** Biens vendus en réméré, rachetables jusqu'à la date limite. */
  remeres: { pot: PotId; value: number; price: number; deadline: number; since: number }[];
  /** Baisses temporaires de loyer (réglementation, commerçant en faillite). */
  rentShocks: { pot: PotId; share: number; to: number }[];
  /** Mode expert */
  skills: Record<SkillId, number>;
  rank: number; // échelon de salarié ou de fonctionnaire : 0 à 3
  rankSince: number;
  companies: Company[];
  seen: string[]; // carrefours déjà proposés
}

export interface PlayerConfig {
  name: string;
  isBot: boolean;
  strategy?: StrategyId;
  profileId?: string;
  /** Personnage choisi (affichage seulement, ignoré par le moteur). */
  avatar?: string;
}

export interface GameConfig {
  mode: Mode;
  smallKid?: boolean; // 3 pots seulement
  seed: number;
  fairStart: boolean;
  /** Mode expert (adulte) : carrière à la demande, rachat d'entreprises. */
  expert?: boolean;
  players: PlayerConfig[];
}

export interface GameState {
  config: GameConfig;
  tour: number; // 0 = pas commencé
  turns: number;
  market: MarketYear[]; // index 0 = tour 1
  priceLevel: number; // indice des prix, 1 au départ
  players: Player[];
  phase: 'decisions' | 'resolved' | 'over';
}

export interface Score {
  objectivePoints: number;
  liberte: number;
  bonheurPoints: number;
  multiplier: number;
  bonheurFactor: number;
  stressPenalty: number;
  total: number;
}
