# Trésor de Vie

Jeu d'éducation financière en famille : chaque tour est une année de vie. On choisit ses projets, son métier, on fonde une famille ou une entreprise, et on répartit son argent entre tirelire, Bourse, immobilier et autres placements. Versions enfant (8-12 ans) et adulte, mode expert, quiz, lecture à voix haute.

## Jouer

- **Sur téléphone (Android ou iPhone)** : ouvrir https://krysezio.github.io/tresor-de-vie, puis « Ajouter à l'écran d'accueil » (menu ⋮ sur Android, bouton Partager sur iPhone).
- **Appli Android** : télécharger `TresorDeVie.apk` dans la dernière version (Releases), l'ouvrir et accepter l'installation.
- **À distance** : « Créer une partie en ligne », envoyer le lien par WhatsApp ; chacun touche « C'est moi » sur son personnage. Tout le monde doit être connecté en même temps.

## Développer

```
npm install
npm run dev        # jeu en local
npm test           # moteur + parties en ligne
npm run build      # dist/index.html autonome
```

Voir `CLAUDE.md` (architecture et règles) et `docs/GDD.md` (règles du jeu et calibrage).
