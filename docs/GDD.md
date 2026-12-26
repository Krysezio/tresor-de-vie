# Trésor de Vie — Game Design Document de référence (V1.4, état implémenté)

Version alignée sur le code au 23 décembre 2026 (soir), après calibrage sur 10 000 parties par mode. Elle remplace les valeurs provisoires du GDD V1 (Claude Docs) partout où elles diffèrent.

**Nouveautés de la V1.4 :** vente rendue évidente (un curseur par placement, à gauche pour vendre, à droite pour acheter), liquidité affichée pour chaque actif, vente immobilière différée, vente à réméré avec droit de rachat, location courte durée et local commercial.

**V1.3 :** métiers avec bonus et malus, carrefours de vie à choisir, famille, entreprise à créer, racheter ou revendre, objectifs choisis dès le départ, bonheur compté dans le score, 52 questions de quiz sans répétition.

**V1.2 :** placements débloqués un par un, fiche découverte pour chacun, vrai nom des placements dès 10 ans, lecture à voix haute, personnages de la famille et jusqu'à 9 joueurs sur le même écran.

## 1. Principe

Chaque tour est une année. Le joueur reçoit un revenu, subit une carte Vie, peut céder à une Tentation, répartit son argent entre des pots, puis une carte Marché commune à tous fixe les rendements. Le gagnant est celui qui atteint le mieux ses objectifs de vie, ajusté de la difficulté de son départ, de son bonheur et de la plus forte baisse subie.

| Version | Âges joués | Tours | Pots |
| --- | --- | --- | --- |
| Enfant, 8-9 ans | 8 → 22 ans | 15 | Tirelire, Verger, Maison |
| Enfant, 10-12 ans | 8 → 22 ans | 15 | + Prêt au voisin, Boutique du village |
| Ado et adulte | 25 → 54 ans | 30 | Livret, Obligations, ETF Monde, Immobilier locatif, Private equity, Crypto |

Tous les joueurs d'une partie jouent la même version.

## 2. Découverte des placements

Un enfant qui découvre la finance ne doit pas recevoir cinq placements d'un coup. Chaque placement s'ouvre à un tour donné et se présente par sa fiche.

| Placement | 8-9 ans | 10-12 ans | Adulte |
| --- | --- | --- | --- |
| Livret / Tirelire | Tour 1 | Tour 1 | Tour 1 |
| Actions / Verger | Tour 2 | Tour 2 | Tour 1 |
| Immobilier / Maison | Tour 4 | Tour 4 | Tour 1 |
| Obligations / Prêt au voisin | — | Tour 6 | Tour 3 |
| Private equity / Boutique | — | Tour 8 | Tour 5 |
| Crypto | — | — | Tour 7 |

**Fiche découverte** : elle s'ouvre automatiquement au tour où le placement apparaît, pour chaque joueur, puis reste accessible par le bouton « ? ». Elle contient :

1. *En vrai* : le nom du placement dans la vraie vie (« Les grands appellent ça la Bourse »).
2. *C'est quoi ?* · *Comment ça rapporte ?* · *Le risque* · *Quand l'utiliser ?*
3. Un exemple chiffré : ce que deviennent 10 pièces en 5 tours (ou 1 000 € en 10 ans) en moyenne, comparé à la Tirelire, et la pire année possible.
4. Un bouton « Écouter la fiche ».

Les montants de l'exemple sont calculés à partir des régimes de marché (section 4), pas écrits à la main : ils restent justes si on recalibre.

Dès 10 ans, le vrai nom s'affiche aussi sous chaque pot (« En vrai : la Bourse (actions) »). Les placements pas encore ouverts sont visibles en pointillés avec leur tour d'ouverture, pour créer l'attente.

**Lecture à voix haute** : carte Vie, Tentation, carte Marché, « Pourquoi ? », fiches et questions du quiz ont un bouton « Écouter » (voix française du navigateur).

## 3. Personnages et tour de jeu

Les joueurs choisissent leur personnage parmi 7 personnages neutres ; un code famille ajoute les personnages de la famille, gardés chiffrés. L'ordre de sélection donne l'ordre de jeu. On peut ajouter des invités sans personnage. Un écran « À toi, … » avec le personnage en pied sépare les joueurs, pour que chacun décide sans être vu.

Tour de jeu :

1. **Revenu** : salaire net (adulte, indexé sur l'inflation + 1 % réel par an) ou argent de poche (enfant, indexé). Moins dépenses de vie, prime d'assurance et annuités de dettes.
2. **Carte Vie** individuelle. Si la trésorerie devient négative : vente forcée dans l'ordre livret → obligations → actions → crypto → PE débloqué → immobilier, avec 3 % de frais (8 % pour l'immobilier). Si rien n'est vendable : crédit de dépannage à 15 % (adulte) ou avance des parents (enfant), et − 5 de bonheur.
3. **Tentation** un tour sur deux (chaque tour pour l'Héritier et le Gâté).
4. **Décisions** dans les pots ouverts : ventes, remboursement anticipé (dette la plus chère d'abord), assurance, tentation, placements, crédit immobilier.
5. **Carte Marché** commune, puis résolution : rendements, loyers, objectifs échus, jauges.
6. **Pourquoi ?** : une phrase sur l'événement le plus instructif du tour. **Quiz** de 3 questions tous les 5 tours (+ 2 de bonheur par bonne réponse). **Bouton panique** après un krach (10 secondes pour décider).

## 3 bis. Métiers, carrefours de vie et famille

**Objectifs choisis à l'avance** : avant le premier tour, chaque joueur choisit lui-même un objectif par horizon (proche, grand projet, fin de partie) parmi 3 ou 4 propositions, avec la date et le montant. Il peut donc préparer son épargne dès le départ.

**Métiers (version adulte)** : le métier change le revenu, sa régularité et la sérénité.

| Métier | Revenu moyen | Régularité | Bonheur par an | Particularité |
| --- | --- | --- | --- | --- |
| Salarié | Référence (× 1) | Stable | + 1 | Licenciement possible, chômage couvert par l'assurance |
| Fonctionnaire | × 0,9 | Stable | + 1,5 | Jamais licencié |
| Indépendant | × 1,15 | De × 0,6 (krach) à × 1,2 | 0 | Pas de chômage ; cartes propres (gros contrat, impayé, client perdu) |
| Entrepreneur | × 1,3, soit ≈ × 1,47 en moyenne avec la conjoncture | De × 0,25 (krach) à × 1,6 | − 1,5 | Possède une société qui prend de la valeur comme le private equity |

Le revenu dépend de la conjoncture de l'année précédente. Le joueur le voit avant de placer son argent : un entrepreneur doit garder une réserve plus grosse.

**Carrefours de vie** : un tous les 3 tours (adulte : tours 2, 5, 8…, enfant : tours 3, 6, 12), et l'orientation à 16 ans pour tous les enfants (tour 9). Chaque option affiche son coût et ses effets avant le choix. Le coût se paie en trésorerie, puis en puisant dans l'épargne disponible si besoin.

| Version | Carrefours |
| --- | --- |
| Adulte : métier | Promotion (+ 15 %, stress 4 ans), offre d'un concurrent (+ 12 %), reconversion (formation 4 000 €, puis + 25 %), créer sa société ou passer indépendant, concours de la fonction publique, poste à Paris (+ 25 % de salaire, + 20 % de dépenses), semaine de 4 jours, année sabbatique |
| Adulte : entreprise | Embaucher pour grandir, revendre sa société 1,5 fois sa valeur, racheter la boulangerie du quartier (120 000 €, apport 25 000 €, crédit de reprise 95 000 € à 5 % sur 7 ans) |
| Adulte : famille | Vivre à deux (dépenses − 20 %), avoir un enfant (bonheur + 8, puis + 1 par an ; 3 500 € par an), aider ses parents |
| Enfant | Garder le chat de la voisine, adopter un chaton, vendre des bracelets à la récré (revenu selon la saison), club de foot, prêter à un copain, vide-grenier, orientation (apprentissage, études longues, job d'été) |

**Score** : le bonheur final compte désormais (100 de bonheur = 50 points). Une vie réussie, ce sont des projets atteints et du bonheur, pas seulement un gros patrimoine.

## 3 ter. Liquidité : ce qui se vend vite, ce qui prend du temps

L'écran de répartition sépare les placements en deux groupes.

| Placement | Vente | Quand arrive l'argent | Frais |
| --- | --- | --- | --- |
| Livret, obligations, ETF, crypto | Immédiate | Tout de suite, dans la trésorerie du tour | Aucun |
| Private equity | Bloqué | Chaque mise se débloque 5 tours (enfant : 3) après son achat ; date affichée pour chaque mise | Aucun une fois débloqué |
| Location longue durée | Classique | Au tour suivant | 5 % |
| Location courte durée | Classique | Au tour suivant | 5 % |
| Local commercial | Classique | Dans 2 tours | 8 % |
| Tout bien immobilier (adulte) | Réméré | Tout de suite : 70 % de la valeur | Rachat possible pendant 3 tours, au prix reçu + 8 % par an ; sinon le bien est perdu (C. civ. art. 1659 et s.) |
| Maison (enfant) | Vente rapide | Tout de suite : 70 % de la valeur | Pas de rachat |

Les placements à vente immédiate ont un seul curseur : vers la droite on achète, vers la gauche on vend. L'immobilier a un curseur d'achat (avec emprunt en adulte) et un curseur de vente, suivi du choix entre vente classique et réméré, chacun avec le montant et la date d'arrivée de l'argent. L'argent en route et les biens rachetables sont listés en bas, avec un bouton « Racheter ».

Si une dépense dépasse la trésorerie, le jeu vend d'abord le livret, les obligations, les actions, la crypto et le PE débloqué, puis, en dernier recours, l'immobilier à réméré.

## 3 quater. Trois façons de louer (adulte)

| Bien | Loyer net | Variabilité du loyer | Valorisation | Risque propre | Ouvert au tour |
| --- | --- | --- | --- | --- | --- |
| Location longue durée | 3,5 % | Stable | Comme l'immobilier (≈ 2 %/an) | Vacance locative | 1 |
| Location courte durée | ≈ 6 % | Suit le tourisme : × 0,4 en krach, × 1,15 en croissance | Comme l'immobilier | Nouvelle loi : loyers divisés par 2 pendant 3 ans ; grand événement : + 4 000 € | 4 |
| Local commercial | 7 % | Stable (bail 3-6-9, indexé) | Faible, − 10 % en krach, + 3 % en inflation | Faillite du commerçant : aucun loyer pendant 2 ans | 6 |

## 4. Marché

| Régime | Proba | Inflation | Livret | Oblig. | Actions | Immo (valo) | PE |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Croissance | 35 % | 2 | 2,5 | 3 | +18 | +3 | +18 |
| Normal | 25 % | 2 | 2 | 3 | +9 | +2 | +10 |
| Ralentissement | 15 % | 1,5 | 2 | 5 | −5 | 0 | 0 |
| Krach | 8 % | 1 | 1,5 | 6 | −30 | −5 | −20 |
| Inflation | 10 % | 6 | 4 | −8 | −2 | +5 | +5 |
| Rebond | 7 % | 2 | 2 | 4 | +25 | +4 | +20 |

- Bruit commun ± 4 points sur actions et PE. Pas de krach après un krach ; rebond seulement après krach ou ralentissement, avec 35 % de chances juste après un krach. Rendement actions moyen ≈ 7 %.
- **Crypto** (adulte) : 10 % de chances de + 300 %, 40 % de − 80 %, 50 % de − 5 %. Espérance ≈ − 4,5 %/an.
- **Immobilier** : loyer net 3,5 % versé en trésorerie, 8 % de frais à l'achat (0 avec la carte Mentor), 5 % à la vente. Crédit adulte à 4 % sur 20 ans, plafonné à 4 fois l'apport et à 35 % d'endettement.
- **Private equity** : bloqué 5 tours (adulte) / 3 tours (enfant), mise minimale 2 000 € / 5 pièces.

## 5. Profils de départ

Les multiplicateurs sont calculés par simulation (`scripts/calibrate-multipliers.ts`) : un même bon jeu doit donner le même score attendu quel que soit le départ.

| Profil adulte | Capital | Dette | Revenu net | Dépenses de vie | Particularité | × |
| --- | --- | --- | --- | --- | --- | --- |
| Le Bâtisseur | 0 | Crédit conso 8 k€ à 15 %, 5 ans | 22 k€ | 18 k€ | — | 1,10 |
| Le Salarié | 8 k€ | — | 30 k€ | 24,5 k€ | Référence | 1,00 |
| L'Héritier | 30 k€ | — | 25 k€ | 21 k€ | Tentation à chaque tour | 1,00 |
| L'Entrepreneur | 5 k€ + société de 20 k€ | Prêt pro 20 k€ à 5 %, 7 ans | Base 26 k€, métier entrepreneur (≈ 38 k€ en moyenne, très variable) | 22 k€ | — | 1,00 |
| Le Rentier junior | 10 k€ | — | 28 k€ | 23 k€ | Studio loué de 90 k€ | 0,95 |
| L'Étudiant | 2 k€ | Prêt étudiant 15 k€ à 2 %, 10 ans | 20 k€, puis 34 k€ dès le tour 3 | 20 k€ | — | 0,95 |
| L'Apprenti | 1 k€ | — | 24 k€, + 2 % réel/an jusqu'au tour 20 | 19,5 k€ | — | 0,95 |
| Le Propriétaire | 3 k€ | Crédit immo 160 k€ à 3,5 %, 20 ans | 32 k€ | 17 k€ | Résidence de 200 k€ | 0,95 |

| Profil enfant | Départ | Argent de poche | Particularité | × |
| --- | --- | --- | --- | --- |
| Le Vélo à rembourser | 3, et 10 à rendre sans intérêt | 6 | — | 1,15 |
| L'Économe | 10 | 5 | Référence | 1,00 |
| Le Débrouillard | 0 | 5 | + 3 un tour sur deux | 0,90 |
| Le Collectionneur | 5 | 6 | Collection de 10 qui suit l'immobilier | 0,95 |
| L'Anniversaire | 20 | 5 | — | 0,90 |
| Le Gâté | 30 | 7 | Tentation à chaque tour | 0,80 |

Garde-fou : une dette à 10 % ou plus dépassant 50 % du revenu annuel est renégociée automatiquement à 6 % sur 6 ans.

## 6. Objectifs de vie

Le joueur en choisit un par horizon au début de la partie (section 3 bis). Les montants sont en valeur d'aujourd'hui et suivent l'inflation ; en adulte, ils sont ajustés au revenu du profil (× 0,75 à × 1,3). Pour une dépense, seul l'argent **disponible** à la date compte : livret, obligations, actions, crypto, PE débloqué, pas l'immobilier.

| Horizon | Adulte | Enfant |
| --- | --- | --- |
| Proche | Voiture comptant T8 (12 k€), van aménagé T9 (16 k€), formation T10 (15 k€), mariage T12 (18 k€) | Fête des mères T5 (10), vélo du petit frère T6 (15), console T7 (25) |
| Grand projet | Apport résidence T15 (50 k€), proche entrepreneur T18 (35 k€), tour du monde T20 (40 k€), études des enfants T22 (60 k€) | Skate électrique T9 (30), colonie T10 (35), permis T12 (50) |
| Fin | Indépendance financière, patrimoine de 600 k€ ou 400 k€ à transmettre, T30 | Trésor de 120 pièces, 90 pièces pour un premier appartement ou argent qui travaille à 80 %, T15 |

## 7. Jauges

| Jauge | Calcul |
| --- | --- |
| Liberté financière | Revenu durable des placements ÷ dépenses de vie (adulte) ou argent de poche (enfant). Revenu durable par pot : livret 1 %, obligations 2,5 %, actions 4 %, PE 4 %, immobilier 3,5 %, crypto 0 %. |
| Bonheur | Départ 50 ; − 2 par tour ; + sérénité ou − stress du métier ; + 1 par an avec des enfants ; + bonus des tentations et des choix de vie ; + 8 par objectif atteint, − 4 par objectif manqué ; + 2 par bonne réponse au quiz. Sous 20 : revenu − 10 % au tour suivant. |
| Stress | Baisse du portefeuille depuis son plus haut, hors apports. La pire baisse alimente le score. |
| Panier de courses | 4 prix repères indexés sur l'inflation cumulée. |

## 8. Score

```
Score = max(0, (Σ points objectifs + Liberté plafonnée à 100 + 0,5 × bonheur final) × multiplicateur × facteur bonheur − 2 × max(0, pire baisse − seuil))
```

- Objectif : 100 points si atteint, au prorata entre 50 % et 100 %, 0 en dessous.
- Facteur bonheur : 1 si bonheur final ≥ 30, sinon 0,5.
- Seuil de stress : 25 % en adulte, 12 % en enfant.
- Départage des ex aequo : patrimoine net.

## 9. Calibrage (10 000 parties par version, métiers et carrefours inclus)

Chaque bot fait aussi ses choix de vie selon son caractère : l'équilibré choisit les options « sages » (promotion, couple, deux enfants au plus, revente de sa société), l'audacieux crée ou rachète des entreprises et part à Paris, la cigale choisit le plaisir.

Part des parties où la stratégie équilibrée bat chaque autre stratégie :

| Adversaire | Adulte | Enfant 10-12 | Enfant 8-9 |
| --- | --- | --- | --- |
| Tout en livret, choix prudents | 98 % | 81 % | 82 % |
| Tout en actions, choix audacieux | 93 % | 49 % | 52 % |
| Spéculateur, choix audacieux | 98 % | 49 % | 52 % |
| Équilibré qui panique | 96 % | 71 % | 72 % |
| Cigale | 89 % | 84 % | 85 % |

En adulte, le profil audacieux finit le plus riche (patrimoine réel médian 1,2 M€ contre 0,8 M€ pour l'équilibré), mais avec un bonheur final de 31 contre 65 et une perte maximale de 35 % : c'est la leçon voulue, un gros revenu possible au prix du stress. La cigale est la plus heureuse (79) mais n'atteint que 61 % de ses objectifs. En enfant, « tout actions » fait jeu égal avec l'équilibrée, ce qui est économiquement juste sur 15 ans. Détail : `docs/simulation-10000.txt`.

## 10. Mode expert (adulte, option au lancement)

Deux vies possibles, et on peut passer de l'une à l'autre.

**Salarié ou fonctionnaire.** Revenu fixe, placements « sans temps » (livret, ETF, immobilier, private equity pour détenir des parts d'entreprise sans les diriger).
- 4 compétences notées de 0 à 5 : technique, management, commercial, finance. Le métier les fait progresser chaque année ; une formation coûte 1 500 € (indexés), donne +1 et −1 bonheur.
- Échelons : Employé ×1 → Confirmé ×1,15 (technique 2,5) → Manager ×1,35 (management 3) → Cadre dirigeant ×1,6 (management 4,5). 3 ans minimum à un échelon avant de postuler ; chance de 5 à 85 % selon l'écart à la compétence requise ; un refus coûte 2 points de bonheur.
- Concours de la fonction publique : 500 €, chance de 15 à 85 % (finance + technique) ; emploi protégé des crises.

**Entrepreneur.** Plus de salaire fixe : il vit de ses entreprises, en plus des placements classiques.
- À chaque tour, 3 entreprises à reprendre dans 3 secteurs différents (8 secteurs : boulangerie, bâtiment, agence web, transport, cabinet comptable, e-commerce, coiffure, restaurant), chacune avec son prix (multiple du résultat, plus bas après un krach), sa sensibilité au cycle, son risque de coup dur et sa chance de décollage.
- Financement : la banque prête 50 % du prix sans caution, 75 % avec caution, plafonné à une échéance de 35 % du résultat sur 7 ans, plus un coussin de trésorerie de 6 mois d'échéances. Le joueur apporte le reste.
- Partage du résultat : 45 % de salaire au dirigeant (le joueur s'il dirige, sinon un gérant), 25 % d'impôt sur le reste, puis l'échéance du crédit ; au-delà d'une réserve de 25 % du résultat normal, dividendes au joueur après 30 % de flat tax. Les résultats suivent l'inflation.
- Diriger soi-même : salaire touché, compétences qui comptent et progressent, mais −1 bonheur par an par société dirigée au-delà de la première ; nombre de sociétés dirigées limité par le management.
- Coup dur (2 à 14 % par an selon le secteur, ×1,3 les 2 premières années) : l'année est en perte (−20 % du résultat normal). Décollage (2 à 10 %) : résultat normal +30 % durablement.
- Faillite si la trésorerie de la société est sous −15 % du résultat normal 2 ans de suite. Sans caution : apport perdu. Avec caution : la dette de la société devient une dette personnelle à 6 % sur 5 ans. Sans plus aucune société : retour au salariat (Employé), avec une allocation de 15 000 € l'année de la faillite. Le joueur peut renflouer ou céder (5 % de frais) une société à tout moment.
- En mode expert, les carrefours de carrière classiques (promotion, concours, créer ou reprendre une entreprise, embaucher, vendre sa société) sont retirés : tout passe par ces panneaux.

**Calibrage** (`npx tsx scripts/expert-sim.ts 2000`, profil Salarié, mêmes vies, placements équilibrés) — patrimoine réel final :

| Parcours | p10 | Médiane | p90 | A connu une faillite |
|---|---|---|---|---|
| Salarié qui se forme et postule | 0,71 M€ | 1,15 M€ | 1,75 M€ | 0 % |
| Repreneur agressif (jusqu'à 3 sociétés, caution) | 0,13 M€ | 1,18 M€ | 2,55 M€ | 27 % |
| Repreneur prudent (secteurs stables, sans caution, 2 sociétés) | 0,28 M€ | 0,79 M€ | 1,53 M€ | 7 % |

Médiane équivalente, queue haute bien plus haute pour l'entrepreneur agressif, au prix d'une faillite dans plus d'un quart des vies et d'un bonheur plus bas.
