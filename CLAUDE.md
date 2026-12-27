# Trésor de Vie — consignes pour Claude Code

Jeu d'éducation financière : allocation d'actifs sur une vie entière, mode Enfant (8-12 ans, 15 tours) et mode Adulte (30 tours), jouable en famille sur un même écran. Les règles de référence sont dans `docs/GDD.md`. Le document de conception vivant (V1) est dans Claude Docs ; en cas d'écart, **le code et `docs/GDD.md` font foi**.

## Commandes

```bash
npm install
npm run dev        # prototype en local (Vite)
npm test           # tests du moteur (vitest) — doivent rester verts
npm run simulate   # 10 000 parties par mode, compare les stratégies
npx tsx scripts/calibrate-multipliers.ts 3000   # recalcule les multiplicateurs de profils
npx tsx scripts/profiles.ts 1000                # équilibre des profils
npm run build      # build monofichier : dist/index.html (jouable hors ligne, publiable tel quel)
```

## Architecture

```
src/engine/   moteur pur TypeScript, aucune dépendance UI — c'est le cœur du produit
  types.ts      types du jeu (GameState, Player, Decision…)
  params.ts     régimes de marché, frais, constantes par mode, libellés des pots, déblocage (UNLOCK), métiers (CAREERS), famille
  profiles.ts   cartes Point de départ + multiplicateurs calibrés
  cards.ts      cartes Vie (certaines propres à un métier), Tentation, Objectifs, Quiz
  life.ts       carrefours de vie : métier, entreprise, famille (choix à options)
  discovery.ts  fiches découverte de chaque placement (enfant / adulte)
  game.ts       createGame → startTurn → applyDecision → resolveTurn → (applyPanic) → nextTurn ; score()
  bots.ts       stratégies automatiques (bots et mode Miroir)
  explain.ts    phrase « Pourquoi ? » de fin de tour
  index.ts      playOut() (partie complète automatique) et mirror()
src/ui/       écrans React
  Setup.tsx     choix des personnages, de la version, des bots
  Goals.tsx     chaque joueur choisit ses 3 objectifs de vie
  Turn.tsx      tour d'un joueur (cartes, carrefour, dettes, assurance)
  Portfolio.tsx répartition : curseur achat/vente, liquidité, vente classique ou réméré, rachat, lots de PE
  Reveal.tsx    carte Marché, résultats, bouton panique, quiz
  End.tsx       classement, courbe, mode Miroir
  shared.tsx    jauges, objectifs, avatar, fiche découverte
  characters.ts personnages de la famille (images dans src/assets/persos)
  speech.tsx    lecture à voix haute (voix française du navigateur)
scripts/      simulations et calibrage
docs/         GDD de référence et derniers résultats de simulation
```

## Règles non négociables

1. **Le moteur reste pur et déterministe.** Tout aléa passe par `rng(seed, …)` (`src/engine/rng.ts`). Jamais de `Math.random()` ni de date dans `src/engine/`. Le marché est pré-tiré pour toute la partie. Les cartes Vie et les carrefours sont tirés avec `(seed, slot, tour)` parmi ceux qui correspondent à la situation du joueur (métier, famille) : même situation, même carte.
2. **Toute modification de paramètre, de calendrier de déblocage ou de règle de score se valide par simulation.** Après changement, lancer `npm run simulate` et vérifier : en adulte, la stratégie équilibrée bat chaque stratégie extrême dans au moins 70 % des parties. Si un profil change, relancer `calibrate-multipliers.ts` et reporter les valeurs dans `profiles.ts`. Mettre à jour `docs/simulation-10000.txt`.
3. **Chaque option de carrefour affiche ses conséquences chiffrées avant le choix**, et porte des étiquettes (`sage`, `prudent`, `audacieux`, `plaisir`) pour les bots. **Un placement n'apparaît jamais sans sa fiche découverte.** Tout nouveau pot ajoute son entrée dans `discovery.ts` (versions enfant et adulte), son tour dans `UNLOCK` et son nom réel dans `POTS.vrai`.
4. **Le dépôt et le site sont publics : rien de la famille en clair.** Les personnages publics sont les 7 neutres de `src/ui/generic.ts`. Ceux de la famille (prénoms, rôles, images) ne vivent que dans `famille/` (ignoré par git, fourni à part) et dans `src/family-pack.ts`, chiffré (PBKDF2 250 000 tours + AES-GCM) et ouvert par le code famille. La famille l'ouvre sans rien taper avec le lien familial `…/tresor-de-vie/#famille=CODE` (le fragment n'est jamais envoyé au serveur ; le code est ensuite retenu sur l'appareil et repart dans les liens d'invitation). Pour le régénérer : `FAMILY_CODE=… node scripts/family-pack.mjs` (le code est dans `.env`, ignoré). Jamais de prénom de la famille dans le code, les tests ou les docs. Si une ancienne historique git contient les images, ne pas la pousser : publier une historique neuve. Aucune donnée personnelle d'enfant dans une version diffusée : pas de compte enfant, pas d'âge, pas de traceur, pas de pub (RGPD art. 8 ; loi 78-17 art. 45 ; droit à l'image, C. civ. art. 9).
5. **Aucun titre, émetteur ou marque réels.** Univers fictif (risque de requalification en conseil en investissement, C. mon. fin. L.541-1).
6. **Aucune mécanique d'argent réel** : pas d'achat pour progresser, pas de monnaie convertible, pas de tirage payant.
7. **Textes en français, ton direct.** Version Enfant : pas de pourcentages affichés, vocabulaire concret (Tirelire, Verger, Maison), vrai nom affiché à partir de 10 ans. Tout texte à lire a son bouton « Écouter ».
8. Ajouter un test dans `src/engine/engine.test.ts` pour toute nouvelle règle du moteur.

## Parties en ligne et appli

- `src/net/relay.ts` : relais MQTT public (HiveMQ, EMQX, Mosquitto en secours), messages compressés et chiffrés avec le code de partie (AES-GCM) ; l'état est « retenu » pour les retours. `?broker=ws://localhost:8888` force un serveur local (tests).
- `src/net/room.ts` : état partagé, l'hôte fait foi ; réducteur pur, testé dans `room.test.ts`. Les actions des invités portent un numéro et sont renvoyées toutes les 4 s jusqu'à l'accusé de réception (`acks`).
- `src/net/online.ts` (contrôleur, sauvegarde locale pour reprendre), `src/net/OnlineGame.tsx` (écrans).
- Limite : tout le monde doit être connecté en même temps ; si l'hôte ferme l'appli, la partie est en pause jusqu'à ce qu'il la reprenne.
- Appli : `public/manifest.webmanifest` + `public/sw.js` (installable, hors ligne) ; `android/` (Capacitor 8) ; `.github/workflows/publier.yml` publie le site sur GitHub Pages et l'APK en « release » à chaque push sur main.
- Test à plusieurs appareils : broker local `aedes` + `websocket-stream` sur le port 8888, deux contextes Playwright.

## Mode expert

- `src/engine/expert.ts` : compétences, échelons, secteurs, offres, financement, vie des sociétés, faillite. Branché dans `game.ts` (startTurn : revenu ; applyDecision : avant les placements ; netWorth via `p.business`).
- `src/ui/Expert.tsx` : panneaux Ma carrière, Mes entreprises, Entreprises à reprendre. Son coût s'ajoute au budget de `Turn.tsx`.
- Équilibrage : `scripts/expert-sim.ts`, résultats dans `docs/simulation-expert.txt` et GDD §10.

## Feuille de route

- **Fait** : liquidité visible (vente immédiate, différée, bloquée), réméré avec rachat, location courte durée et local commercial ; métiers (salarié, fonctionnaire, indépendant, entrepreneur), 22 carrefours de vie, famille, entreprise à créer, racheter ou revendre, objectifs choisis au départ, bonheur dans le score, 52 questions de quiz sans répétition ; moteur, 6 pots débloqués progressivement avec fiche découverte, 8 profils adultes et 6 enfants, cartes Vie / Tentation / Objectifs / Quiz, 4 jauges, bouton panique, Pourquoi, quiz tous les 5 tours, crédit immobilier plafonné à 35 % d'endettement, 7 personnages de la famille, multijoueur sur un même écran (jusqu'à 9 joueurs), 2 bots, lecture à voix haute, bilan avec courbe et mode Miroir.
- **Prochaine étape** : test en famille, puis
  1. Aperçu « Et si… » avant de valider (gain d'une belle saison, perte d'une tempête pour la répartition choisie).
  2. Personnage guide au premier tour (4 bulles).
  3. Carnet des mots appris, relu en fin de partie.
  4. Version par joueur (enfant / adulte) dans une même partie familiale : demande un moteur multi-mode.
  5. Étoffer encore le deck (aujourd'hui 51 cartes Vie, 26 récits Marché, 25 Tentation, 19 Objectifs, 22 carrefours, 52 questions de quiz).
  6. Valeur du droit de rachat d'un réméré dans le patrimoine (aujourd'hui non comptée).
  7. Carrefours à issue incertaine (période d'essai ratée, entreprise qui fait faillite) tirés par `rng`.
  6. PWA installable et sauvegarde locale de la partie en cours.
- **V1** : frais visibles (fonds à 0,3 % contre 2 %), tableau de bord parent, actions en direct (volatilité × 1,5).
- **V2** : mode Histoire (séquence réelle 1995-2025 anonymisée), enveloppes fiscales simplifiées, marque blanche.
- **V3** : mode Dynastie, multijoueur en ligne.

## Points de vigilance connus

- Mode expert : les ordinateurs restent salariés (ils grimpent les échelons) ; ils ne rachètent pas d'entreprises.

- En mode Enfant, « tout en actions » fait jeu égal avec l'équilibrée (≈ 50 %) : sur 15 ans, c'est économiquement cohérent. Le mode Enfant enseigne surtout l'épargne, la patience et la résistance à la panique ; la diversification se joue en Adulte.
- Le score adulte plafonne souvent à 400 pour un bon joueur : le départage se fait au patrimoine net. Pour plus de discrimination, élargir la jauge Liberté au-delà de 100 % plutôt que durcir les objectifs.
- Un des portraits de la famille est une retouche (crâne presque chauve, barbe fournie) de l'image du jeu d'aventure. Pour une meilleure qualité, régénérer l'image source et relancer le découpage des avatars.
- La lecture à voix haute dépend des voix installées sur l'appareil ; sans voix française, le bouton lit avec la voix par défaut.
