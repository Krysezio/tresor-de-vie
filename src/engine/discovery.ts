import type { Mode, PotId } from './types';

/** Fiche découverte d'un placement : ce qu'il est vraiment, comment il rapporte, son risque, quand l'utiliser. */
export interface Discovery {
  vrai: string;
  quoi: string;
  rapporte: string;
  risque: string;
  quand: string;
}

export const DISCOVERY: Record<PotId, Record<Mode, Discovery>> = {
  livret: {
    enfant: {
      vrai: 'Les grands appellent ça un livret d\u2019épargne, à la banque. Le plus connu s\u2019appelle le Livret A.',
      quoi: 'Une boîte très solide où tu ranges tes pièces. Tu peux les reprendre quand tu veux.',
      rapporte: 'Chaque année, la banque te donne un tout petit cadeau pour te remercier de lui confier ton argent. Ce cadeau s\u2019appelle les intérêts.',
      risque: 'Tu ne perds jamais de pièces. Mais quand tout devient plus cher, tes pièces achètent un peu moins de choses.',
      quand: 'Pour l\u2019argent dont tu peux avoir besoin vite : un pneu crevé, un cadeau à acheter bientôt.',
    },
    adulte: {
      vrai: 'Livret A, LDDS, fonds euros d\u2019assurance-vie.',
      quoi: 'Une épargne garantie, disponible à tout moment.',
      rapporte: 'Des intérêts versés chaque année, à un taux fixé par la banque ou par l\u2019État.',
      risque: 'Aucune perte possible en euros. Mais le rendement suit à peine l\u2019inflation : sur la durée, ton pouvoir d\u2019achat stagne.',
      quand: 'Épargne de précaution (3 à 6 mois de dépenses) et projets à moins de 2 ans.',
    },
  },
  oblig: {
    enfant: {
      vrai: 'Les grands appellent ça une obligation : on prête de l\u2019argent à une entreprise ou à un pays.',
      quoi: 'Tu prêtes tes pièces au voisin pour qu\u2019il construise sa cabane.',
      rapporte: 'Il te rend tes pièces plus tard, avec un petit merci en plus chaque année. Un peu plus que la Tirelire.',
      risque: 'Petit. Mais quand tout devient plus cher, le merci du voisin vaut moins. Tu peux récupérer tes pièces quand tu veux.',
      quand: 'Pour gagner un peu plus que la Tirelire, sans grosse tempête.',
    },
    adulte: {
      vrai: 'Obligations d\u2019États et d\u2019entreprises, fonds obligataires.',
      quoi: 'Tu prêtes à un État ou à une entreprise, qui te verse un intérêt fixe : le coupon.',
      rapporte: 'Le coupon chaque année, plus ou moins la variation de prix de l\u2019obligation, qui monte quand les taux baissent.',
      risque: 'Modéré. Les obligations perdent de la valeur quand l\u2019inflation et les taux montent : − 8 % dans le jeu.',
      quand: 'Pour amortir les krachs : elles montent souvent quand la Bourse baisse.',
    },
  },
  actions: {
    enfant: {
      vrai: 'Les grands appellent ça la Bourse. On y achète des petits morceaux d\u2019entreprises : des actions.',
      quoi: 'Chaque arbre est un petit morceau d\u2019une entreprise : une boulangerie, une usine de jouets, une marque de baskets…',
      rapporte: 'Quand les entreprises vendent beaucoup, tes arbres donnent plein de fruits et grandissent. C\u2019est un des pots qui pousse le plus.',
      risque: 'Certaines années, une tempête fait tomber les fruits : ton Verger peut perdre presque un tiers. Mais les arbres repoussent si tu attends.',
      quand: 'Pour l\u2019argent dont tu n\u2019as pas besoin avant longtemps. Plus tu attends, plus ça pousse.',
    },
    adulte: {
      vrai: 'Actions cotées en Bourse, ici via un ETF : un panier de milliers d\u2019entreprises du monde entier.',
      quoi: 'Tu deviens copropriétaire de milliers d\u2019entreprises.',
      rapporte: 'Les bénéfices des entreprises : dividendes et hausse de leur valeur. Environ 7 % par an sur longue période.',
      risque: 'Fort à court terme : − 30 % lors d\u2019un krach. Sur 15 ans et plus, les pertes ont historiquement été rattrapées.',
      quand: 'Pour l\u2019argent placé au moins 8 à 10 ans. C\u2019est le moteur de la croissance du patrimoine.',
    },
  },
  immo: {
    enfant: {
      vrai: 'Les grands appellent ça l\u2019immobilier locatif : acheter un logement pour le louer.',
      quoi: 'Une maison qui t\u2019appartient, mais où quelqu\u2019un d\u2019autre habite.',
      rapporte: 'Chaque année, le locataire te paie un loyer. Et la maison prend un peu de valeur avec le temps.',
      risque: 'Acheter coûte cher, il y a des frais. Parfois la maison reste vide. Et pour la revendre, il faut trouver un acheteur : l\u2019argent n\u2019arrive qu\u2019au tour suivant, sauf si tu acceptes de la vendre vite, moins cher.',
      quand: 'Pour longtemps, avec une somme assez grosse.',
    },
    adulte: {
      vrai: 'Immobilier locatif : appartement, maison, immeuble.',
      quoi: 'Un logement acheté pour être loué.',
      rapporte: 'Le loyer net (3,5 % par an dans le jeu) plus la valorisation du bien, environ 2 % par an.',
      risque: 'Frais d\u2019achat de 8 % et de revente de 5 %, vacance locative. Revente lente : l\u2019argent arrive au tour suivant. Besoin d\u2019argent tout de suite ? La vente à réméré paie 70 % de la valeur immédiatement, avec le droit de racheter le bien pendant 3 ans. Le crédit amplifie gains et pertes : c\u2019est l\u2019effet de levier.',
      quand: 'Pour un horizon long. C\u2019est le seul placement que la banque finance à crédit : ton apport travaille pour 4 ou 5.',
    },
  },
  immoCourt: {
    enfant: {
      vrai: 'La location saisonnière.', quoi: 'Une maison louée aux vacanciers.', rapporte: 'Plus qu\u2019une maison classique.',
      risque: 'Quand les touristes ne viennent pas, elle ne rapporte presque rien.', quand: 'Pour les grands.',
    },
    adulte: {
      vrai: 'Location meublée de courte durée : appartement loué à la nuit ou à la semaine sur une plateforme.',
      quoi: 'Le même bien qu\u2019en location classique, mais loué aux voyageurs.',
      rapporte: 'Environ 6 % net par an, presque deux fois une location longue durée, après ménage, conciergerie et commissions.',
      risque: 'Le loyer suit le tourisme : − 60 % pendant un krach. Une nouvelle loi peut aussi limiter les locations. Revente : argent au tour suivant, ou réméré.',
      quand: 'Pour aller chercher plus de rendement, en acceptant des revenus irréguliers et des règles qui changent.',
    },
  },
  immoCom: {
    enfant: {
      vrai: 'L\u2019immobilier commercial.', quoi: 'Une boutique louée à un commerçant.', rapporte: 'Beaucoup.',
      risque: 'Si le commerçant ferme, plus rien.', quand: 'Pour les grands.',
    },
    adulte: {
      vrai: 'Local commercial : boutique, bureau ou entrepôt loué à une entreprise, avec un bail de 9 ans (bail 3-6-9).',
      quoi: 'Des murs de commerce : tu es le propriétaire, un commerçant paie le loyer.',
      rapporte: 'Environ 7 % net par an, indexé sur l\u2019inflation. Le locataire paie souvent la taxe foncière et les travaux.',
      risque: 'Si le commerçant fait faillite, le local peut rester vide longtemps. Son prix chute en krach (− 10 %). Revente difficile : argent dans 2 tours et 8 % de frais.',
      quand: 'Pour un revenu élevé et stable, si tu peux supporter une longue période sans locataire.',
    },
  },
  pe: {
    enfant: {
      vrai: 'Les grands appellent ça le capital-investissement : mettre de l\u2019argent dans une entreprise qui n\u2019est pas en Bourse.',
      quoi: 'Tu aides la boutique du village à grandir : un nouveau four, une nouvelle vitrine.',
      rapporte: 'Si la boutique réussit, ta part vaut beaucoup plus qu\u2019au départ. C\u2019est le pot qui pousse le plus.',
      risque: 'Ton argent est bloqué 3 tours : impossible de le reprendre avant. Et certaines années, la boutique a du mal.',
      quand: 'Seulement avec l\u2019argent dont tu es sûr de ne pas avoir besoin bientôt.',
    },
    adulte: {
      vrai: 'Private equity : parts de PME non cotées, fonds de capital-investissement, reprise d\u2019entreprise.',
      quoi: 'Tu finances la croissance ou la transmission d\u2019entreprises qui ne sont pas en Bourse.',
      rapporte: 'Le rendement le plus élevé du jeu, environ 9 % par an : la prime pour accepter que l\u2019argent soit bloqué.',
      risque: 'Argent bloqué 5 ans : chaque mise a sa date de déblocage, affichée dans le jeu. Mise minimale, − 20 % lors d\u2019un krach.',
      quand: 'Pour une petite part du patrimoine, une fois l\u2019épargne de précaution et les projets proches couverts.',
    },
  },
  spec: {
    enfant: {
      vrai: 'La spéculation.',
      quoi: 'Un billet de loterie.',
      rapporte: 'Rarement.',
      risque: 'On perd souvent sa mise.',
      quand: 'Jamais avec l\u2019argent dont on a besoin.',
    },
    adulte: {
      vrai: 'Cryptomonnaies, actions « à la mode », paris sur un coup sûr.',
      quoi: 'Un actif sans revenu, dont le prix dépend seulement de l\u2019enthousiasme des acheteurs.',
      rapporte: 'Seulement si quelqu\u2019un rachète plus cher. Dans le jeu : 1 chance sur 10 de quadrupler dans l\u2019année.',
      risque: '4 chances sur 10 de perdre 80 % dans l\u2019année. En moyenne, on perd de l\u2019argent.',
      quand: 'Au mieux pour une très petite somme que tu acceptes de perdre. Le jeu te montre pourquoi.',
    },
  },
};
