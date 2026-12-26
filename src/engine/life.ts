import type { Carrefour, GameState, Mode, Player } from './types';

/**
 * Carrefours de vie : des choix qui changent le métier, la famille ou le train de vie.
 * Chaque option a des conséquences visibles avant de choisir. Les étiquettes (tags) servent aux bots.
 */
export interface CarrefourDef extends Carrefour {
  mode: Mode;
  /** Proposé seulement si la condition est vraie. */
  when?: (s: GameState, p: Player) => boolean;
  /** Proposé à ce tour précis, à tout le monde (prioritaire). */
  fixedTour?: number;
  /** Peut revenir plusieurs fois dans une partie. */
  repeat?: boolean;
}

const isCareer = (...c: string[]) => (_s: GameState, p: Player) => !!p.career && c.includes(p.career);

export const CARREFOURS: CarrefourDef[] = [
  // ——— Adulte : métier ———
  {
    id: 'promotion', mode: 'adulte', when: (s, p) => isCareer('salarie', 'fonctionnaire')(s, p) && p.salaryFactor < 1.3, repeat: true,
    title: 'On te propose une promotion',
    text: 'Ta cheffe te propose de devenir responsable d\u2019équipe. Plus d\u2019argent, plus de responsabilités.',
    options: [
      { label: 'J\u2019accepte', detail: 'Salaire + 15 %. Stress − 1 par an pendant 4 ans, le temps de prendre le poste.', tags: ['sage', 'audacieux'],
        effect: { salary: 1.15, temp: { label: 'Nouveau poste', turns: 4, bonheur: -1 } } },
      { label: 'Je reste à mon poste', detail: 'Rien ne change. Tu gardes ton équilibre : bonheur + 2.', tags: ['prudent', 'plaisir'],
        effect: { bonheur: 2 } },
    ],
  },
  {
    id: 'offre-concurrent', mode: 'adulte', when: (s, p) => isCareer('salarie')(s, p) && p.salaryFactor < 1.5,
    title: 'Une entreprise concurrente te veut',
    text: 'Elle t\u2019offre 12 % de plus. Mais il faut tout recommencer : nouveaux collègues, période d\u2019essai.',
    options: [
      { label: 'Je change d\u2019employeur', detail: 'Salaire + 12 %. Bonheur − 3 le temps de t\u2019adapter.', tags: ['sage', 'audacieux'],
        effect: { salary: 1.12, bonheur: -3 } },
      { label: 'Je reste', detail: 'Aucun changement.', tags: ['prudent', 'plaisir'], effect: {} },
    ],
  },
  {
    id: 'reconversion', mode: 'adulte', when: (s, p) => !!p.career && p.career !== 'entrepreneur' && s.tour <= 20 && p.salaryFactor < 1.5,
    title: 'Tu rêves d\u2019un autre métier',
    text: 'Une formation d\u2019un an te permettrait de changer de métier, mieux payé et qui te plaît plus.',
    options: [
      { label: 'Je me reconvertis', detail: 'Formation : 4 000 € et revenu divisé par 2 pendant 1 an. Ensuite salaire + 25 % et bonheur + 6.', tags: ['sage', 'audacieux'],
        effect: { cost: 4000, bonheur: 6, temp: { label: 'Formation', turns: 1, incomeShare: -0.5 }, salary: 1.25 } },
      { label: 'Je garde mon métier', detail: 'Pas de risque. Bonheur − 2 : le regret.', tags: ['prudent'], effect: { bonheur: -2 } },
    ],
  },
  {
    id: 'creer-entreprise', mode: 'adulte', when: (s, p) => p.career !== 'entrepreneur' && s.tour <= 22,
    title: 'Tu as une idée d\u2019entreprise',
    text: 'Tu pourrais créer ta propre société, ou commencer à ton compte sans structure.',
    options: [
      { label: 'Je crée ma société', detail: 'Apport de 10 000 €. Tu deviens entrepreneur : revenu × 1,3 en moyenne mais très variable, stress − 1,5 par an. Ta société prend de la valeur.', tags: ['audacieux'],
        effect: { cost: 10000, career: 'entrepreneur', business: { value: 10000 } } },
      { label: 'Je me lance en indépendant', detail: '2 000 € de matériel. Revenu + 15 % en moyenne, qui baisse les mauvaises années. Plus de chômage.', tags: [],
        effect: { cost: 2000, career: 'independant' } },
      { label: 'Je reste comme je suis', detail: 'Aucun changement.', tags: ['sage', 'prudent', 'plaisir'], effect: {} },
    ],
  },
  {
    id: 'concours', mode: 'adulte', when: isCareer('salarie', 'independant'),
    title: 'Le concours de la fonction publique',
    text: 'Tu peux passer un concours pour devenir fonctionnaire.',
    options: [
      { label: 'Je passe le concours', detail: '1 000 € de préparation. Salaire − 10 %, mais emploi garanti et sérénité + 1,5 par an.', tags: ['prudent'],
        effect: { cost: 1000, career: 'fonctionnaire' } },
      { label: 'Non merci', detail: 'Aucun changement.', tags: ['sage', 'audacieux', 'plaisir'], effect: {} },
    ],
  },
  {
    id: 'paris', mode: 'adulte', when: isCareer('salarie', 'independant'),
    title: 'Un poste à Paris',
    text: 'On te propose un poste mieux payé à Paris. Mais la vie y est plus chère, et tu quittes tes proches.',
    options: [
      { label: 'Je pars', detail: 'Salaire + 25 %, dépenses de vie + 20 %, bonheur − 4.', tags: ['audacieux'],
        effect: { salary: 1.25, expenseMult: 1.2, bonheur: -4 } },
      { label: 'Je reste près des miens', detail: 'Bonheur + 2.', tags: ['sage', 'prudent', 'plaisir'], effect: { bonheur: 2 } },
    ],
  },
  {
    id: 'quatre-jours', mode: 'adulte', when: isCareer('salarie', 'fonctionnaire'),
    title: 'Passer à 4 jours par semaine',
    text: 'Ton employeur accepte que tu travailles 4 jours au lieu de 5.',
    options: [
      { label: 'Je passe à 4 jours', detail: 'Salaire − 20 %. Bonheur + 2 par an, pour toujours.', tags: ['plaisir'],
        effect: { salary: 0.8, temp: { label: 'Semaine de 4 jours', turns: 99, bonheur: 2 } } },
      { label: 'Je reste à 5 jours', detail: 'Aucun changement.', tags: ['sage', 'prudent', 'audacieux'], effect: {} },
    ],
  },
  {
    id: 'sabbatique', mode: 'adulte', when: (_s, p) => !!p.career && p.career !== 'entrepreneur',
    title: 'Une année sabbatique',
    text: 'Partir un an faire le tour de l\u2019Asie avec un sac à dos.',
    options: [
      { label: 'Je pars', detail: 'Pas de revenu pendant 1 an, 5 000 € de voyage. Bonheur + 12.', tags: ['plaisir'],
        effect: { cost: 5000, bonheur: 12, temp: { label: 'Année sabbatique', turns: 1, incomeShare: -1 } } },
      { label: 'Une autre fois', detail: 'Aucun changement.', tags: ['sage', 'prudent', 'audacieux'], effect: {} },
    ],
  },
  // ——— Adulte : entreprise ———
  {
    id: 'embaucher', mode: 'adulte', when: (s, p) => p.career === 'entrepreneur' && s.tour - p.careerSince >= 2,
    title: 'Embaucher pour grandir',
    text: 'Ton entreprise croule sous les commandes. Tu peux recruter deux personnes.',
    options: [
      { label: 'J\u2019embauche', detail: '8 000 € de recrutement et d\u2019équipement. Revenu + 25 %, valeur de la société + 20 000 €. Stress − 1 par an pendant 3 ans.', tags: ['sage', 'audacieux'],
        effect: { cost: 8000, salary: 1.25, business: { value: 20000 }, temp: { label: 'Manager une équipe', turns: 3, bonheur: -1 } } },
      { label: 'Je reste petit', detail: 'Aucun changement.', tags: ['prudent', 'plaisir'], effect: {} },
    ],
  },
  {
    id: 'vendre-societe', mode: 'adulte', when: (s, p) => p.career === 'entrepreneur' && p.business > 0 && s.tour - p.careerSince >= 4,
    title: 'Un repreneur veut racheter ta société',
    text: 'Il propose 1,5 fois sa valeur. Tu redeviendrais salarié.',
    options: [
      { label: 'Je vends', detail: 'Tu encaisses 1,5 × la valeur de ta société et tu redeviens salarié. Bonheur + 5.', tags: ['sage', 'prudent'],
        effect: { sellBusiness: 1.5, career: 'salarie', bonheur: 5 } },
      { label: 'Je garde mon entreprise', detail: 'Elle continue de grandir… ou pas.', tags: ['audacieux', 'plaisir'], effect: {} },
    ],
  },
  {
    id: 'reprise', mode: 'adulte', when: (s, p) => p.career !== 'entrepreneur' && s.tour >= 6 && s.tour <= 22,
    title: 'Racheter la boulangerie du quartier',
    text: 'Le boulanger part à la retraite et vend sa boutique 120 000 €. La banque peut prêter l\u2019essentiel : c\u2019est une reprise d\u2019entreprise.',
    options: [
      { label: 'Je rachète', detail: 'Apport de 25 000 €, crédit de 95 000 € à 5 % sur 7 ans. Tu deviens entrepreneur et possèdes une société de 120 000 €.', tags: ['audacieux'],
        effect: { cost: 25000, career: 'entrepreneur', business: { value: 120000, debt: { principal: 95000, rate: 0.05, years: 7 } } } },
      { label: 'Je laisse passer', detail: 'Aucun changement.', tags: ['sage', 'prudent', 'plaisir'], effect: {} },
    ],
  },
  // ——— Adulte : famille ———
  {
    id: 'couple', mode: 'adulte', when: (_s, p) => !p.couple && p.children === 0,
    title: 'Vivre à deux',
    text: 'Tu rencontres quelqu\u2019un. Vous pourriez emménager ensemble.',
    options: [
      { label: 'On s\u2019installe ensemble', detail: '2 000 € de déménagement. Les dépenses se partagent : − 20 %. Bonheur + 6.', tags: ['sage', 'plaisir'],
        effect: { cost: 2000, expenseMult: 0.8, bonheur: 6, couple: true } },
      { label: 'Je garde mon indépendance', detail: 'Aucun changement.', tags: ['prudent', 'audacieux'], effect: {} },
    ],
  },
  {
    id: 'enfant', mode: 'adulte', when: (s, p) => p.children < 3 && s.tour <= 18, repeat: true,
    title: 'Agrandir la famille',
    text: 'Vous parlez d\u2019avoir un enfant.',
    options: [
      { label: 'Un enfant arrive', detail: 'Bonheur + 8 tout de suite, puis + 1 par an pour la vie de famille. Dépenses + 3 500 € par an (une fois les allocations déduites).', tags: ['sage', 'plaisir'],
        effect: { child: true, bonheur: 8 } },
      { label: 'Pas maintenant', detail: 'Aucun changement.', tags: ['prudent', 'audacieux'], effect: {} },
    ],
  },
  {
    id: 'parents', mode: 'adulte', when: (s) => s.tour >= 12,
    title: 'Tes parents ont besoin d\u2019aide',
    text: 'Leur retraite ne suffit plus à payer leur maison de repos.',
    options: [
      { label: 'Je les aide', detail: '3 000 € par an pendant 5 ans. Bonheur + 4.', tags: ['sage', 'plaisir'],
        effect: { bonheur: 4, temp: { label: 'Aide à tes parents', turns: 5, expenses: 3000 } } },
      { label: 'Je ne peux pas', detail: 'Bonheur − 4.', tags: ['prudent', 'audacieux'], effect: { bonheur: -4 } },
    ],
  },

  // ——— Enfant ———
  {
    id: 'chat-voisine', mode: 'enfant',
    title: 'Garder le chat de la voisine',
    text: 'Elle te propose de nourrir son chat tous les jours pendant ses vacances, contre des pièces.',
    options: [
      { label: 'J\u2019accepte', detail: '+ 2 pièces par tour pendant 4 tours. Moins de temps pour jouer : bonheur − 1 par tour.', tags: ['sage', 'prudent', 'audacieux'],
        effect: { temp: { label: 'Garder le chat', turns: 4, income: 2, bonheur: -1 } } },
      { label: 'Non merci', detail: 'Aucun changement.', tags: ['plaisir'], effect: {} },
    ],
  },
  {
    id: 'animal', mode: 'enfant', when: (_s, p) => !p.seen.includes('animal'),
    title: 'Adopter un chaton',
    text: 'Un chaton cherche une famille. Il faut acheter ses croquettes avec ton argent de poche.',
    options: [
      { label: 'Je l\u2019adopte', detail: 'Bonheur + 6, puis + 1 par tour. Croquettes : 1 pièce par tour.', tags: ['sage', 'plaisir'],
        effect: { bonheur: 6, temp: { label: 'Ton chaton', turns: 99, expenses: 1, bonheur: 1 } } },
      { label: 'Pas maintenant', detail: 'Aucun changement.', tags: ['prudent', 'audacieux'], effect: {} },
    ],
  },
  {
    id: 'bracelets', mode: 'enfant', when: (s) => s.tour <= 10,
    title: 'Vendre des bracelets à la récré',
    text: 'Tu sais fabriquer de beaux bracelets. Tu pourrais les vendre : c\u2019est ta petite entreprise !',
    options: [
      { label: 'Je me lance', detail: 'Perles : 5 pièces. Chaque tour, tu gagnes selon la saison : beaucoup quand tout va bien, rien pendant une tempête. Pendant 5 tours.', tags: ['audacieux', 'sage'],
        effect: { cost: 5, temp: { label: 'Bracelets', turns: 5, income: 3, regime: true } } },
      { label: 'Non', detail: 'Aucun changement.', tags: ['prudent', 'plaisir'], effect: {} },
    ],
  },
  {
    id: 'club', mode: 'enfant',
    title: 'S\u2019inscrire au club de foot',
    text: 'Tes copains y vont tous. La cotisation se paie avec ton argent de poche.',
    options: [
      { label: 'Je m\u2019inscris', detail: '2 pièces par tour pendant 4 tours. Bonheur + 2 par tour.', tags: ['plaisir', 'sage'],
        effect: { temp: { label: 'Club de foot', turns: 4, expenses: 2, bonheur: 2 } } },
      { label: 'Non', detail: 'Aucun changement.', tags: ['prudent', 'audacieux'], effect: {} },
    ],
  },
  {
    id: 'pret-copain', mode: 'enfant',
    title: 'Un copain te demande un prêt',
    text: 'Il veut 5 pièces pour un jeu. Il promet de t\u2019en rendre 7 dans 3 tours.',
    options: [
      { label: 'Je lui prête', detail: '− 5 pièces maintenant, + 7 dans 3 tours. C\u2019est comme une obligation.', tags: ['sage', 'audacieux'],
        effect: { cost: 5, temp: { label: 'Prêt au copain', turns: 1, delay: 3, income: 7 } } },
      { label: 'Je refuse', detail: 'Aucun changement.', tags: ['prudent', 'plaisir'], effect: {} },
    ],
  },
  {
    id: 'vide-grenier', mode: 'enfant',
    title: 'Faire le tri dans tes jouets',
    text: 'Maman organise un vide-grenier. Tu peux vendre les jouets avec lesquels tu ne joues plus.',
    options: [
      { label: 'Je vends', detail: '+ 6 pièces, mais tu te sépares de souvenirs : bonheur − 2.', tags: ['sage', 'prudent', 'audacieux'],
        effect: { gain: 6, bonheur: -2 } },
      { label: 'Je garde tout', detail: 'Bonheur + 1.', tags: ['plaisir'], effect: { bonheur: 1 } },
    ],
  },
  {
    id: 'orientation', mode: 'enfant', fixedTour: 9,
    title: 'Tu as 16 ans : que fais-tu ?',
    text: 'C\u2019est le moment de choisir ta voie après le collège.',
    options: [
      { label: 'Un apprentissage', detail: 'Tu apprends un métier en étant payé : + 5 pièces par tour dès maintenant.', tags: ['prudent'],
        effect: { temp: { label: 'Apprenti', turns: 99, income: 5 } } },
      { label: 'Des études longues', detail: 'Rien de plus pendant 3 tours, puis + 10 pièces par tour avec ton premier emploi.', tags: ['sage', 'audacieux'],
        effect: { temp: { label: 'Études puis premier emploi', turns: 99, delay: 3, income: 10 } } },
      { label: 'Le lycée et un job d\u2019été', detail: '+ 3 pièces par tour, mais moins de vacances : bonheur − 1 par tour.', tags: ['plaisir'],
        effect: { temp: { label: 'Job d\u2019été', turns: 99, income: 3, bonheur: -1 } } },
    ],
  },
];

/** En mode expert, la carrière et les entreprises se gèrent dans leurs propres panneaux. */
export const EXPERT_REPLACED = ['promotion', 'concours', 'creer-entreprise', 'reprise', 'embaucher', 'vendre-societe'];

/** Le carrefour proposé à ce joueur à ce tour, ou aucun. */
export function carrefourFor(state: GameState, p: Player, pick: <T>(a: readonly T[]) => T, every: { first: number; every: number }): Carrefour | undefined {
  const { mode } = state.config;
  const t = state.tour;
  const fixed = CARREFOURS.find((c) => c.mode === mode && c.fixedTour === t);
  if (fixed) return fixed;
  if (t >= state.turns || t < every.first || (t - every.first) % every.every !== 0) return undefined;
  const pool = CARREFOURS.filter((c) => c.mode === mode && !c.fixedTour
    && !(state.config.expert && EXPERT_REPLACED.includes(c.id))
    && (c.repeat || !p.seen.includes(c.id)) && (!c.when || c.when(state, p)));
  return pool.length ? pick(pool) : undefined;
}
