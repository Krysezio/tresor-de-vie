import type { Mode, Objective, TentationCard, VieCard } from './types';

const neutre = (id: string, title: string, text: string): VieCard => ({ id, title, text, effect: { type: 'neutre' } });

export const VIE_CARDS: Record<Mode, VieCard[]> = {
  adulte: [
    { id: 'panne', title: 'Panne', text: 'La voiture lâche : 3 000 € de réparation.', effect: { type: 'depense', amount: 3000 } },
    { id: 'degat', title: 'Dégât des eaux', text: 'Une fuite abîme ton logement : 2 500 €.', effect: { type: 'depense', amount: 2500, assurable: true } },
    { id: 'dentiste', title: 'Dentiste', text: 'Une couronne mal remboursée : 800 €.', effect: { type: 'depense', amount: 800 } },
    { id: 'mariage', title: 'Mariage d\u2019un ami', text: 'Témoin, costume, voyage : 1 200 €.', effect: { type: 'depense', amount: 1200 } },
    { id: 'demenagement', title: 'Déménagement', text: 'Camion, caution, cartons : 2 000 €.', effect: { type: 'depense', amount: 2000 } },
    { id: 'frigo', title: 'Électroménager', text: 'Le frigo et le lave-linge rendent l\u2019âme : 900 €.', effect: { type: 'depense', amount: 900 } },
    { id: 'toiture', title: 'Toiture', text: 'Tempête : 4 000 € de travaux.', effect: { type: 'depense', amount: 4000, assurable: true } },
    { id: 'veto', title: 'Vétérinaire', text: 'Ton chien se casse la patte : 700 €.', effect: { type: 'depense', amount: 700 } },
    { id: 'amende', title: 'Excès de vitesse', text: 'Flashé à 140 : 375 € d\u2019amende.', effect: { type: 'depense', amount: 375 } },
    { id: 'vol', title: 'Cambriolage', text: 'On t\u2019a volé ordinateur et vélo : 2 200 €.', effect: { type: 'depense', amount: 2200, assurable: true } },
    { id: 'chaudiere', title: 'Chaudière en panne', text: 'En plein hiver : 3 500 € pour la remplacer.', effect: { type: 'depense', amount: 3500 } },
    { id: 'telephone', title: 'Téléphone cassé', text: 'Écran explosé : 400 €.', effect: { type: 'depense', amount: 400 } },
    { id: 'accident', title: 'Accident', text: 'Arrêt de travail de 6 mois : la moitié de ton revenu disparaît l\u2019an prochain.', effect: { type: 'perte_revenu', share: 0.5, assurable: true } },
    { id: 'chomage', title: 'Licenciement', text: 'Ton entreprise supprime ton poste : 3 mois sans revenu l\u2019an prochain.', careers: ['salarie', 'fonctionnaire'], effect: { type: 'perte_revenu', share: 0.25, assurable: true } },
    { id: 'client-perdu', title: 'Gros client perdu', text: 'Ton principal client part chez un concurrent : − 40 % de revenu l\u2019an prochain.', careers: ['independant', 'entrepreneur'], effect: { type: 'perte_revenu', share: 0.4, assurable: true } },
    { id: 'impaye', title: 'Facture impayée', text: 'Un client fait faillite sans te payer : 6 000 € perdus.', careers: ['independant', 'entrepreneur'], effect: { type: 'depense', amount: 6000 } },
    { id: 'gros-contrat', title: 'Gros contrat signé', text: 'Tu décroches le marché de l\u2019année : + 12 000 €.', careers: ['independant', 'entrepreneur'], effect: { type: 'gain', amount: 12000 } },
    { id: 'controle', title: 'Contrôle fiscal', text: 'Une erreur dans ta comptabilité : 3 000 € de redressement.', careers: ['independant', 'entrepreneur'], effect: { type: 'depense', amount: 3000 } },
    { id: 'prime', title: 'Prime', text: 'Ton travail est récompensé : + 4 000 €.', careers: ['salarie', 'fonctionnaire'], effect: { type: 'gain', amount: 4000 } },
    { id: 'interessement', title: 'Intéressement', text: 'Ton entreprise a fait une belle année et partage ses bénéfices : + 2 500 €.', careers: ['salarie'], effect: { type: 'gain', amount: 2500 } },
    { id: 'heritage', title: 'Héritage', text: 'Une grand-tante te lègue 25 000 €.', effect: { type: 'gain', amount: 25000 } },
    { id: 'impots', title: 'Remboursement d\u2019impôts', text: 'Trop-perçu : + 1 000 €.', effect: { type: 'gain', amount: 1000 } },
    { id: 'vente', title: 'Vide-grenier', text: 'Tu vends ce qui dort au grenier : + 600 €.', effect: { type: 'gain', amount: 600 } },
    { id: 'loto', title: 'Petit gain au loto', text: 'Ton billet rapporte 800 €. (Sur la durée, la loterie coûte plus qu\u2019elle ne rapporte.)', effect: { type: 'gain', amount: 800 } },
    { id: 'vacance', title: 'Vacance locative', text: 'Le locataire de ta location longue durée est parti : pas de loyer cette année.', needsPot: 'immo', effect: { type: 'vacance' } },
    { id: 'reglementation', title: 'Nouvelle loi sur les meublés de tourisme', text: 'Ta ville limite les locations aux voyageurs : tes loyers de courte durée sont divisés par 2 pendant 3 ans.', needsPot: 'immoCourt', effect: { type: 'loyerChoc', pot: 'immoCourt', share: 0.5, turns: 3 } },
    { id: 'jo', title: 'Grand événement sportif', text: 'Ta ville accueille une compétition internationale : tes locations aux voyageurs affichent complet. + 4 000 €.', needsPot: 'immoCourt', effect: { type: 'gain', amount: 4000 } },
    { id: 'faillite-commercant', title: 'Ton commerçant fait faillite', text: 'Ton local commercial est vide : aucun loyer pendant 2 ans, le temps de trouver un nouveau locataire.', needsPot: 'immoCom', effect: { type: 'loyerChoc', pot: 'immoCom', share: 1, turns: 2 } },
    { id: 'mentor', title: 'Mentor', text: 'Une investisseuse expérimentée te prend sous son aile : tes achats immobiliers sans frais pendant 5 ans.', effect: { type: 'mentor' } },
    neutre('calme1', 'Année tranquille', 'Rien d\u2019imprévu cette année.'),
    neutre('calme2', 'Routine', 'Métro, boulot, dodo. Aucune surprise.'),
    neutre('calme3', 'Beau temps', 'Une année sans pépin.'),
    neutre('calme4', 'Année calme', 'Ni bonne ni mauvaise surprise.'),
  ],
  enfant: [
    { id: 'pneu', title: 'Pneu crevé', text: 'Ton vélo crève : 4 pièces pour la chambre à air.', effect: { type: 'depense', amount: 4 } },
    { id: 'lunettes', title: 'Lunettes cassées', text: 'Tu marches dessus : 6 pièces.', effect: { type: 'depense', amount: 6, assurable: true } },
    { id: 'cadeau', title: 'Anniversaire d\u2019un copain', text: 'Il faut un cadeau : 3 pièces.', effect: { type: 'depense', amount: 3 } },
    { id: 'sortie', title: 'Sortie scolaire', text: 'La classe va au zoo : 5 pièces.', effect: { type: 'depense', amount: 5 } },
    { id: 'trousse', title: 'Trousse perdue', text: 'Il faut tout racheter : 3 pièces.', effect: { type: 'depense', amount: 3 } },
    { id: 'fenetre', title: 'Ballon dans la fenêtre', text: 'Oups… 8 pièces pour la vitre du voisin.', effect: { type: 'depense', amount: 8, assurable: true } },
    { id: 'manette', title: 'Manette cassée', text: 'Elle est tombée par terre : 5 pièces.', effect: { type: 'depense', amount: 5 } },
    { id: 'livre-bib', title: 'Livre de la bibliothèque perdu', text: 'Il faut le rembourser : 4 pièces.', effect: { type: 'depense', amount: 4 } },
    { id: 'rhume', title: 'Gros rhume', text: 'Tu restes au lit : moitié moins d\u2019argent de poche au prochain tour.', effect: { type: 'perte_revenu', share: 0.5, assurable: true } },
    { id: 'souris', title: 'Petite souris', text: 'Une dent tombe : + 2 pièces.', effect: { type: 'gain', amount: 2 } },
    { id: 'mamie', title: 'Cadeau de mamie', text: 'Mamie te donne 15 pièces.', effect: { type: 'gain', amount: 15 } },
    { id: 'voisin', title: 'Coup de main', text: 'Tu aides le voisin à ranger son garage : + 8 pièces.', effect: { type: 'gain', amount: 8 } },
    { id: 'videgrenier', title: 'Vide-grenier', text: 'Tu vends tes vieux jouets : + 5 pièces.', effect: { type: 'gain', amount: 5 } },
    { id: 'bulletin', title: 'Super bulletin', text: 'Tes parents sont fiers de toi : + 4 pièces.', effect: { type: 'gain', amount: 4 } },
    { id: 'concours-dessin', title: 'Concours de dessin', text: 'Tu gagnes le 2e prix : + 6 pièces.', effect: { type: 'gain', amount: 6 } },
    { id: 'piece-trouvee', title: 'Trésor sous le canapé', text: 'Tu trouves 3 pièces en cherchant la télécommande.', effect: { type: 'gain', amount: 3 } },
    { id: 'maisonvide', title: 'Maison vide', text: 'Personne n\u2019habite ta maison cette année : pas de loyer.', needsPot: 'immo', effect: { type: 'vacance' } },
    { id: 'mentor', title: 'Un adulte t\u2019explique', text: 'Ta tante t\u2019explique la Maison : achats sans frais pendant 5 tours.', effect: { type: 'mentor' } },
    neutre('calme1', 'Journée tranquille', 'Rien de spécial ce tour-ci.'),
    neutre('calme2', 'Tout va bien', 'Pas de surprise.'),
    neutre('calme3', 'Calme plat', 'Il ne se passe rien.'),
  ],
};

export const TENTATIONS: Record<Mode, TentationCard[]> = {
  adulte: [
    { id: 'console', title: 'Console dernier cri', text: 'Tous tes amis l\u2019ont déjà.', cost: 550, bonheur: 2 },
    { id: 'voyage', title: 'Voyage au soleil', text: 'Deux semaines aux Canaries.', cost: 3000, bonheur: 5 },
    { id: 'resto', title: 'Restaurant étoilé', text: 'Une soirée inoubliable.', cost: 400, bonheur: 2 },
    { id: 'voiture', title: 'Voiture neuve à crédit', text: '25 000 € à 7 % sur 5 ans, rien à payer aujourd\u2019hui.', cost: 25000, bonheur: 6, credit: { rate: 0.07, years: 5 } },
    { id: 'smartphone', title: 'Nouveau smartphone', text: 'Le tien marche encore… mais celui-là est plus beau.', cost: 1100, bonheur: 2 },
    { id: 'concert', title: 'Festival', text: 'Trois jours de musique avec tes amis.', cost: 350, bonheur: 2 },
    { id: 'weekend', title: 'Week-end à Rome', text: 'Une escapade en amoureux.', cost: 700, bonheur: 3 },
    { id: 'montre', title: 'Montre de luxe', text: 'Elle brille au poignet.', cost: 2500, bonheur: 2 },
    { id: 'cuisine', title: 'Nouvelle cuisine', text: 'Celle de tes rêves.', cost: 8000, bonheur: 4 },
    { id: 'sport', title: 'Club de sport', text: 'Abonnement d\u2019un an.', cost: 450, bonheur: 3 },
    { id: 'velo-elec', title: 'Vélo électrique', text: 'Pour aller au travail sans transpirer.', cost: 2200, bonheur: 3 },
    { id: 'tele', title: 'Télé géante', text: '85 pouces pour la Coupe du monde.', cost: 1800, bonheur: 2 },
    { id: 'crypto-ami', title: 'Le tuyau du beau-frère', text: 'Il a doublé sa mise sur une crypto et te pousse à en acheter pour 3 000 €. Il n\u2019y a rien à gagner dans le jeu, à part le plaisir d\u2019avoir suivi la foule.', cost: 3000, bonheur: 1 },
    { id: 'ski', title: 'Semaine au ski', text: 'Location, forfaits, raclette.', cost: 2000, bonheur: 4 },
  ],
  enfant: [
    { id: 'console', title: 'Console', text: 'La même que ton meilleur ami.', cost: 12, bonheur: 4 },
    { id: 'bonbons', title: 'Sachet de bonbons', text: 'Juste un petit.', cost: 1, bonheur: 1 },
    { id: 'jeu', title: 'Jeu vidéo', text: 'Le nouveau dont tout le monde parle.', cost: 6, bonheur: 3 },
    { id: 'peluche', title: 'Peluche géante', text: 'Elle est trop mignonne.', cost: 4, bonheur: 2 },
    { id: 'trottinette', title: 'Trottinette', text: 'Pour aller plus vite à l\u2019école.', cost: 15, bonheur: 4 },
    { id: 'cinema', title: 'Cinéma', text: 'Avec du pop-corn.', cost: 3, bonheur: 2 },
    { id: 'figurine', title: 'Figurine', text: 'Il manque celle-là à ta collection.', cost: 5, bonheur: 2 },
    { id: 'parc', title: 'Parc d\u2019attractions', text: 'Une journée de manèges.', cost: 10, bonheur: 4 },
    { id: 'skin', title: 'Tenue dans un jeu vidéo', text: 'Elle ne sert à rien, mais elle est trop stylée.', cost: 3, bonheur: 1 },
    { id: 'baskets', title: 'Baskets à la mode', text: 'Les tiennes vont encore très bien…', cost: 14, bonheur: 3 },
    { id: 'glace', title: 'Glace trois boules', text: 'Avec la chantilly.', cost: 2, bonheur: 1 },
  ],
};

export interface ObjectiveTemplate {
  id: string;
  label: string;
  tour: number;
  kind: Objective['kind'];
  amount: number;
  becomesHome?: boolean;
  scaled: boolean;
  notFor?: string[];
}

/** Trois paniers : un objectif proche, un intermédiaire, un de fin de partie. */
export const OBJECTIVES: Record<Mode, ObjectiveTemplate[][]> = {
  adulte: [
    [
      { id: 'voiture', label: 'Acheter une voiture familiale comptant', tour: 8, kind: 'depense', amount: 12000, scaled: true },
      { id: 'formation', label: 'Financer une formation de reconversion', tour: 10, kind: 'depense', amount: 15000, scaled: true },
      { id: 'mariage', label: 'Organiser ton mariage', tour: 12, kind: 'depense', amount: 18000, scaled: true },
      { id: 'van', label: 'T\u2019offrir un van aménagé pour voyager', tour: 9, kind: 'depense', amount: 16000, scaled: true },
    ],
    [
      { id: 'apport', label: 'Apport pour ta résidence principale', tour: 15, kind: 'depense', amount: 50000, becomesHome: true, scaled: true, notFor: ['proprietaire'] },
      { id: 'proche', label: 'Aider un proche à créer son entreprise', tour: 18, kind: 'depense', amount: 35000, scaled: true },
      { id: 'tourdumonde', label: 'Faire le tour du monde en famille', tour: 20, kind: 'depense', amount: 40000, scaled: true },
      { id: 'etudes', label: 'Payer les études de tes enfants', tour: 22, kind: 'depense', amount: 60000, scaled: true },
    ],
    [
      { id: 'liberte', label: 'Atteindre l\u2019indépendance financière', tour: 30, kind: 'liberte', amount: 100, scaled: false },
      { id: 'patrimoine', label: 'Bâtir un patrimoine net de 600 000 € (en euros d\u2019aujourd\u2019hui)', tour: 30, kind: 'patrimoine', amount: 600000, scaled: true },
      { id: 'transmettre', label: 'Pouvoir transmettre 400 000 € à tes enfants', tour: 30, kind: 'patrimoine', amount: 400000, scaled: true },
    ],
  ],
  enfant: [
    [
      { id: 'fetemeres', label: 'Un beau cadeau pour la fête des mères', tour: 5, kind: 'depense', amount: 10, scaled: false },
      { id: 'velofrere', label: 'Offrir un vélo à ton petit frère', tour: 6, kind: 'depense', amount: 15, scaled: false },
      { id: 'console', label: 'T\u2019acheter la console de tes rêves', tour: 7, kind: 'depense', amount: 25, scaled: false },
    ],
    [
      { id: 'skate', label: 'T\u2019acheter un skate électrique', tour: 9, kind: 'depense', amount: 30, scaled: false },
      { id: 'colo', label: 'Partir en colonie de vacances', tour: 10, kind: 'depense', amount: 35, scaled: false },
      { id: 'permis', label: 'Payer ton permis de conduire', tour: 12, kind: 'depense', amount: 50, scaled: false },
    ],
    [
      { id: 'tresor', label: 'Avoir un trésor de 120 pièces', tour: 15, kind: 'patrimoine', amount: 120, scaled: false },
      { id: 'liberte', label: 'Faire travailler ton argent à 80 %', tour: 15, kind: 'liberte', amount: 80, scaled: false },
      { id: 'studio', label: 'Avoir de quoi payer ton premier appartement : 90 pièces', tour: 15, kind: 'patrimoine', amount: 90, scaled: false },
    ],
  ],
};

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  why: string;
}

export const QUIZ: Record<Mode, QuizQuestion[]> = {
  enfant: [
    { q: 'Les prix montent. Que devient l\u2019argent qui dort dans la tirelire ?', options: ['Il achète moins de choses', 'Il achète plus de choses', 'Rien ne change'], answer: 0, why: 'Quand les prix montent, la même pièce achète moins de glaces.' },
    { q: 'Une tempête fait chuter ton Verger. Que faire ?', options: ['Tout vendre vite', 'Attendre que ça repousse', 'Pleurer'], answer: 1, why: 'Après la tempête, les arbres repoussent. Vendre, c\u2019est rendre la perte définitive.' },
    { q: 'Pourquoi garder des pièces dans la tirelire ?', options: ['Pour les imprévus', 'Parce que ça rapporte beaucoup', 'Pour rien'], answer: 0, why: 'Si ton vélo crève, tu paies sans vendre tes arbres.' },
    { q: 'Mettre tous ses œufs dans le même panier, c\u2019est…', options: ['Malin', 'Risqué', 'Obligatoire'], answer: 1, why: 'Si le panier tombe, tout se casse. Mieux vaut plusieurs pots.' },
    { q: 'Que fait la Maison qui rapporte chaque tour ?', options: ['Elle coûte', 'Elle verse un loyer', 'Elle disparaît'], answer: 1, why: 'Quelqu\u2019un paie pour y habiter : c\u2019est un loyer.' },
    { q: 'Ton argent pousse plus vite si…', options: ['Tu le laisses longtemps', 'Tu le changes de pot chaque tour', 'Tu le caches'], answer: 0, why: 'Les fruits donnent de nouveaux arbres : c\u2019est la magie du temps.' },
    { q: 'L\u2019argent de la Boutique du village est…', options: ['Bloqué quelques tours', 'Disponible tout de suite', 'Perdu'], answer: 0, why: 'Il faut laisser à la boutique le temps de grandir.' },
    { q: 'Tu reçois 15 pièces de mamie. Le plus malin ?', options: ['Tout dépenser', 'En garder et en placer une partie', 'Les cacher sous le lit'], answer: 1, why: 'Se faire plaisir un peu et faire pousser le reste.' },
    { q: 'Le Verger, en vrai, les grands l\u2019appellent…', options: ['La Bourse', 'La banque', 'Le marché aux fruits'], answer: 0, why: 'Chaque arbre est un petit morceau d\u2019entreprise : une action, achetée en Bourse.' },
    { q: 'Les intérêts, c\u2019est…', options: ['Une punition de la banque', 'Le petit cadeau que rapporte ton épargne', 'Un jeu de cartes'], answer: 1, why: 'La banque te remercie de lui confier ton argent.' },
    { q: 'Un ami dit qu\u2019un billet de loterie rend riche. Vrai ?', options: ['Oui, toujours', 'Rarement, on perd souvent', 'Personne ne gagne jamais'], answer: 1, why: 'Quelques-uns gagnent, la plupart perdent leur mise.' },
    { q: 'Tu veux un vélo qui coûte 60 pièces. Le mieux ?', options: ['Économiser un peu chaque tour', 'L\u2019acheter à crédit', 'Attendre qu\u2019il tombe du ciel'], answer: 0, why: 'Mettre de côté régulièrement, c\u2019est la façon la plus sûre d\u2019y arriver.' },
    { q: 'Envie ou besoin : des chaussures pour l\u2019école ?', options: ['Un besoin', 'Une envie'], answer: 0, why: 'On en a besoin pour vivre. Une 3e paire de baskets à la mode, c\u2019est une envie.' },
    { q: 'Envie ou besoin : un sachet de bonbons ?', options: ['Un besoin', 'Une envie'], answer: 1, why: 'Ça fait plaisir, mais on peut s\u2019en passer.' },
    { q: 'Prêter 5 pièces et en récupérer 7, c\u2019est comme…', options: ['Une obligation', 'Une tempête', 'Une tentation'], answer: 0, why: 'Une obligation, c\u2019est un prêt qui rapporte un petit merci.' },
    { q: 'Vendre des bracelets à la récré, c\u2019est…', options: ['Être entrepreneur', 'Être fonctionnaire', 'Être en vacances'], answer: 0, why: 'Tu crées ton affaire : tu gagnes plus quand ça marche, moins quand ça va mal.' },
    { q: 'Un apprenti, c\u2019est quelqu\u2019un qui…', options: ['Apprend un métier en étant payé', 'Ne travaille jamais', 'Est toujours en vacances'], answer: 0, why: 'Il partage son temps entre l\u2019école et une entreprise qui le paie.' },
    { q: 'Avoir un chaton…', options: ['Ne coûte rien', 'Rend heureux mais coûte chaque mois', 'Rapporte de l\u2019argent'], answer: 1, why: 'Croquettes, vétérinaire : le bonheur a aussi un coût.' },
    { q: 'Pourquoi une assurance ?', options: ['Pour payer moins si un malheur arrive', 'Pour gagner de l\u2019argent', 'C\u2019est inutile'], answer: 0, why: 'On paie un peu chaque tour pour ne pas payer très cher en cas de pépin.' },
    { q: 'Ton Verger a gagné 3 pièces. Tu les laisses dedans. L\u2019année suivante…', options: ['Elles poussent aussi', 'Elles disparaissent', 'Rien ne change'], answer: 0, why: 'Les fruits replantés donnent de nouveaux arbres : ce sont les intérêts composés.' },
    { q: 'Qui gagne la partie ?', options: ['Le plus riche', 'Celui qui réussit ses objectifs en restant heureux', 'Celui qui va le plus vite'], answer: 1, why: 'L\u2019argent sert à réaliser ses projets, pas à être compté.' },
    { q: 'Acheter une maison pour la louer coûte…', options: ['Des frais en plus du prix', 'Exactement son prix', 'Rien'], answer: 0, why: 'Il y a des frais à l\u2019achat : il vaut mieux la garder longtemps.' },
    { q: 'Tout le monde dit qu\u2019il faut tout vendre. Tu…', options: ['Fais comme tout le monde', 'Réfléchis avant de décider', 'Pleures'], answer: 1, why: 'La foule a souvent tort quand elle a peur.' },
    { q: 'Faire des études longues, c\u2019est…', options: ['Gagner moins au début, plus ensuite', 'Gagner plus tout de suite', 'Ne jamais travailler'], answer: 0, why: 'On investit du temps maintenant pour un meilleur salaire plus tard.' },
  ],
  adulte: [
    { q: 'Inflation à 6 %, livret à 4 %. Ton pouvoir d\u2019achat…', options: ['Augmente de 4 %', 'Baisse d\u2019environ 2 %', 'Ne bouge pas'], answer: 1, why: 'Le rendement réel = rendement nominal − inflation.' },
    { q: 'Les marchés perdent 30 %. Historiquement, le pire réflexe est…', options: ['Ne rien faire', 'Tout vendre', 'Continuer à investir'], answer: 1, why: 'Vendre au plus bas transforme une baisse temporaire en perte définitive.' },
    { q: 'Quelle dette rembourser en priorité ?', options: ['Prêt étudiant à 2 %', 'Crédit conso à 15 %', 'Crédit immobilier à 3,5 %'], answer: 1, why: 'Rembourser un crédit à 15 %, c\u2019est un placement garanti à 15 %.' },
    { q: '2 % de frais annuels sur 30 ans coûtent environ…', options: ['2 % du capital final', '15 %', '40 %'], answer: 2, why: 'Les frais se composent comme les rendements, mais contre toi.' },
    { q: 'Une épargne de précaution, c\u2019est en général…', options: ['1 semaine de dépenses', '3 à 6 mois de dépenses', '5 ans de salaire'], answer: 1, why: 'Assez pour encaisser un imprévu sans vendre au mauvais moment.' },
    { q: 'L\u2019effet de levier immobilier…', options: ['Augmente gains et pertes', 'Supprime le risque', 'N\u2019a aucun effet'], answer: 0, why: 'Emprunter amplifie le rendement de ton apport, dans les deux sens.' },
    { q: 'Le private equity rapporte plus car…', options: ['Il est garanti', 'Ton argent est bloqué plusieurs années', 'Il n\u2019a aucun frais'], answer: 1, why: 'La prime d\u2019illiquidité rémunère l\u2019argent immobilisé.' },
    { q: 'La règle des 4 % sert à estimer…', options: ['Les frais bancaires', 'Ce qu\u2019on peut retirer chaque année sans épuiser son capital', 'Le taux du livret'], answer: 1, why: 'Retirer environ 4 % par an d\u2019un portefeuille diversifié est jugé soutenable.' },
    { q: 'Ton beau-frère a doublé sa mise en crypto. Tu…', options: ['Mets tout dedans', 'Gardes ton allocation', 'Empruntes pour en acheter'], answer: 1, why: 'Un gain passé raconté après coup n\u2019est pas une stratégie.' },
    { q: 'Un entrepreneur a besoin d\u2019une épargne de précaution…', options: ['Plus grosse qu\u2019un salarié', 'Plus petite', 'Identique'], answer: 0, why: 'Son revenu varie beaucoup et il n\u2019a pas de chômage : 6 à 12 mois de dépenses.' },
    { q: 'Un fonctionnaire gagne un peu moins mais…', options: ['Ne peut pas être licencié', 'Ne paie pas d\u2019impôts', 'Travaille moins'], answer: 0, why: 'La sécurité de l\u2019emploi a une valeur : on peut prendre plus de risque sur ses placements.' },
    { q: 'Ton revenu est très stable. Tes placements peuvent être…', options: ['Plus risqués', 'Seulement en livret', 'Inutiles'], answer: 0, why: 'Un revenu sûr joue le rôle d\u2019une obligation : le reste peut aller vers les actions.' },
    { q: 'Racheter une entreprise avec un crédit, c\u2019est…', options: ['Une reprise avec effet de levier (LBO)', 'Une donation', 'Un placement garanti'], answer: 0, why: 'Les bénéfices de l\u2019entreprise remboursent la dette : ton apport travaille pour beaucoup plus.' },
    { q: 'Un enfant coûte en moyenne…', options: ['Rien', 'Quelques centaines d\u2019euros par mois', '10 000 € par mois'], answer: 1, why: 'Logement, alimentation, loisirs : il faut l\u2019intégrer à son budget.' },
    { q: 'Vivre en couple réduit souvent…', options: ['Les dépenses par personne', 'Le bonheur', 'Le salaire'], answer: 0, why: 'Un seul loyer, une seule facture d\u2019énergie : les charges se partagent.' },
    { q: 'Un poste à Paris paie 25 % de plus, mais la vie coûte 20 % de plus. Au bout du compte…', options: ['On gagne toujours beaucoup plus', 'Le gain réel est plus faible qu\u2019il n\u2019y paraît', 'On perd forcément'], answer: 1, why: 'C\u2019est le revenu après dépenses qui compte, et le bonheur aussi.' },
    { q: 'L\u2019intérêt composé, c\u2019est…', options: ['Des intérêts sur les intérêts', 'Un intérêt fixe', 'Une taxe'], answer: 0, why: 'Tes gains produisent à leur tour des gains : l\u2019effet boule de neige.' },
    { q: 'Avec 7 % par an, ton capital double en environ…', options: ['5 ans', '10 ans', '25 ans'], answer: 1, why: 'Règle de 72 : 72 ÷ 7 ≈ 10 ans.' },
    { q: 'Un ETF Monde, c\u2019est…', options: ['Un panier de milliers d\u2019entreprises', 'Une seule action', 'Un compte épargne'], answer: 0, why: 'Une diversification immédiate pour des frais très faibles.' },
    { q: 'Diversifier, c\u2019est…', options: ['Répartir sur plusieurs placements', 'Tout mettre sur le meilleur', 'Changer souvent'], answer: 0, why: 'Les placements ne baissent pas tous en même temps.' },
    { q: 'Les obligations perdent de la valeur quand…', options: ['Les taux montent', 'Les taux baissent', 'Il fait beau'], answer: 0, why: 'Les nouvelles obligations rapportent plus : les anciennes valent moins.' },
    { q: 'Une voiture neuve à crédit à 7 %…', options: ['Est un investissement', 'Coûte bien plus que son prix', 'Ne coûte rien'], answer: 1, why: 'Elle perd de la valeur chaque année et les intérêts s\u2019ajoutent.' },
    { q: 'Le meilleur moment pour commencer à investir ?', options: ['Le plus tôt possible', 'À la retraite', 'Après un krach seulement'], answer: 0, why: 'Le temps est le premier moteur des intérêts composés.' },
    { q: 'Une année sabbatique coûte surtout…', options: ['Le revenu non gagné et non placé', 'Rien', 'Le billet d\u2019avion'], answer: 0, why: 'Le coût d\u2019opportunité : ce que cet argent aurait rapporté. Le bonheur, lui, compte aussi.' },
    { q: 'Vendre son entreprise 1,5 fois sa valeur…', options: ['Transforme du risque en capital sûr', 'Est toujours une erreur', 'Ne change rien'], answer: 0, why: 'Tu sécurises la valeur créée et retrouves un revenu régulier.' },
    { q: 'Un loyer net de 3,5 % sur 200 000 € rapporte…', options: ['700 € par an', '7 000 € par an', '70 000 € par an'], answer: 1, why: '200 000 × 3,5 % = 7 000 €.' },
    { q: 'L\u2019assurance perte de revenu sert surtout à…', options: ['Ne pas vendre ses placements après un accident', 'Gagner plus', 'Payer moins d\u2019impôts'], answer: 0, why: 'Elle remplace le revenu perdu : ton épargne reste investie.' },
    { q: 'Pourquoi le score tient compte du bonheur ?', options: ['L\u2019argent est un moyen, pas un but', 'Par hasard', 'Pour faire joli'], answer: 0, why: 'Une vie réussie, c\u2019est des projets réalisés et du bonheur, pas seulement un gros patrimoine.' },
  ],
};
