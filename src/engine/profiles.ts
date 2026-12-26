import type { CareerId, Mode, RegimeId } from './types';

export interface ProfileDebt {
  label: string;
  principal: number;
  rate: number;
  years: number;
}

/** Les multiplicateurs sont calibrés par simulation (scripts/calibrate-multipliers.ts) :
 *  un même bon jeu donne le même score attendu quel que soit le départ. */
export interface Profile {
  id: string;
  mode: Mode;
  name: string;
  story: string;
  capital: number;
  debts: ProfileDebt[];
  baseIncome: number; // revenu net annuel de référence (ou argent de poche par tour)
  expenses: number; // dépenses de vie annuelles (0 pour les enfants)
  home?: { value: number; label: string };
  immo?: number; // placement locatif de départ
  multiplier: number;
  extraTentation?: boolean;
  /** Revenu nominal hors inflation pour un tour donné (avant indexation). */
  income?: (tour: number, prevRegime: RegimeId | null) => number;
  sideGigs?: boolean;
  /** Métier de départ (adulte). Salarié par défaut. */
  career?: CareerId;
  /** Valeur de l'entreprise possédée au départ. */
  business?: number;
}

export const PROFILES: Profile[] = [
  // ——— Adulte ———
  { id: 'batisseur', mode: 'adulte', name: 'Le Bâtisseur', multiplier: 1.1,
    story: 'Tu pars de zéro, avec un crédit à la consommation à rembourser.',
    capital: 0, baseIncome: 22000, expenses: 18000,
    debts: [{ label: 'Crédit conso', principal: 8000, rate: 0.15, years: 5 }] },
  { id: 'etudiant', mode: 'adulte', name: 'L\u2019Étudiant', multiplier: 0.95,
    story: 'Tu finis tes études avec un prêt étudiant pas cher. Ton salaire décolle au tour 3.',
    capital: 2000, baseIncome: 34000, expenses: 20000,
    debts: [{ label: 'Prêt étudiant', principal: 15000, rate: 0.02, years: 10 }],
    income: (t) => (t <= 2 ? 20000 : 34000) },
  { id: 'apprenti', mode: 'adulte', name: 'L\u2019Apprenti', multiplier: 0.95,
    story: 'Tu as un métier en main : ton salaire progresse de 2 % par an en plus de l\u2019inflation.',
    capital: 1000, baseIncome: 24000, expenses: 19500, debts: [],
    income: (t) => 24000 * Math.pow(1.02, Math.min(t, 20) - 1) },
  { id: 'entrepreneur', mode: 'adulte', name: 'L\u2019Entrepreneur', multiplier: 1.0,
    story: 'Tu diriges ta petite société : revenu excellent les bonnes années, maigre les mauvaises.',
    capital: 5000, baseIncome: 26000, expenses: 22000, career: 'entrepreneur', business: 20000,
    debts: [{ label: 'Prêt professionnel', principal: 20000, rate: 0.05, years: 7 }] },
  { id: 'salarie', mode: 'adulte', name: 'Le Salarié', multiplier: 1.0,
    story: 'Un salaire stable, un peu d\u2019épargne, aucune dette.',
    capital: 8000, baseIncome: 30000, expenses: 24500, debts: [] },
  { id: 'proprietaire', mode: 'adulte', name: 'Le Propriétaire', multiplier: 0.95,
    story: 'Tu as déjà acheté ta résidence principale, avec un gros crédit immobilier.',
    capital: 3000, baseIncome: 32000, expenses: 17000,
    home: { value: 200000, label: 'Résidence principale' },
    debts: [{ label: 'Crédit immobilier', principal: 160000, rate: 0.035, years: 20 }] },
  { id: 'heritier', mode: 'adulte', name: 'L\u2019Héritier', multiplier: 1.0, extraTentation: true,
    story: 'Tu reçois 30 000 € de départ… et beaucoup de tentations.',
    capital: 30000, baseIncome: 25000, expenses: 21000, debts: [] },
  { id: 'rentier', mode: 'adulte', name: 'Le Rentier junior', multiplier: 0.95,
    story: 'Tu possèdes déjà un studio loué, qui te verse un loyer chaque année.',
    capital: 10000, baseIncome: 28000, expenses: 23000, immo: 90000, debts: [] },

  // ——— Enfant ——— (montants en pièces, revenu = argent de poche par tour)
  { id: 'debrouillard', mode: 'enfant', name: 'Le Débrouillard', multiplier: 0.9, sideGigs: true,
    story: 'Tu pars avec 0 pièce, mais tu fais des petits boulots un tour sur deux.',
    capital: 0, baseIncome: 5, expenses: 0, debts: [] },
  { id: 'velo', mode: 'enfant', name: 'Le Vélo à rembourser', multiplier: 1.15,
    story: 'Mamie t\u2019a avancé 10 pièces pour ton vélo. Tu la rembourses sans intérêt.',
    capital: 3, baseIncome: 6, expenses: 0,
    debts: [{ label: 'Vélo à rendre à mamie', principal: 10, rate: 0, years: 5 }] },
  { id: 'econome', mode: 'enfant', name: 'L\u2019Économe', multiplier: 1.0,
    story: 'Tu as mis 10 pièces de côté.',
    capital: 10, baseIncome: 5, expenses: 0, debts: [] },
  { id: 'anniversaire', mode: 'enfant', name: 'L\u2019Anniversaire', multiplier: 0.9,
    story: 'Tu viens de recevoir 20 pièces pour ton anniversaire.',
    capital: 20, baseIncome: 5, expenses: 0, debts: [] },
  { id: 'collectionneur', mode: 'enfant', name: 'Le Collectionneur', multiplier: 0.95,
    story: 'Tu as une collection de cartes qui vaut 10 pièces. Sa valeur peut monter ou baisser.',
    capital: 5, baseIncome: 6, expenses: 0, home: { value: 10, label: 'Collection' }, debts: [] },
  { id: 'gate', mode: 'enfant', name: 'Le Gâté', multiplier: 0.8, extraTentation: true,
    story: 'Tu as 30 pièces et beaucoup d\u2019argent de poche… mais deux fois plus de tentations.',
    capital: 30, baseIncome: 7, expenses: 0, debts: [] },
];

export const FAIR_PROFILE: Record<Mode, string> = { adulte: 'salarie', enfant: 'econome' };

export function profilesFor(mode: Mode): Profile[] {
  return PROFILES.filter((p) => p.mode === mode);
}

export function getProfile(id: string): Profile {
  const p = PROFILES.find((x) => x.id === id);
  if (!p) throw new Error(`Profil inconnu : ${id}`);
  return p;
}

/** Facteur d'échelle des objectifs : un objectif est calibré sur le revenu du profil. */
export function objectiveScale(p: Profile): number {
  if (p.mode === 'enfant') return 1;
  return Math.min(1.3, Math.max(0.75, p.baseIncome / 30000));
}

export function annuity(principal: number, rate: number, years: number): number {
  if (rate === 0) return principal / years;
  return (principal * rate) / (1 - Math.pow(1 + rate, -years));
}
