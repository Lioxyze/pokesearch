# PokéSearch : reprendre le projet

Quiz mobile de fan pour apprendre par cœur les noms des 1025 Pokémon. Un seul code pour le site et l'APK Android.
**But du propriétaire :** il adore Pokémon mais retient mal les noms. L'appli doit les faire rentrer petit à petit, en s'amusant.

| | |
|---|---|
| Site | https://lioxyze.github.io/pokesearch/ |
| APK (toujours la dernière) | https://github.com/Lioxyze/pokesearch/releases/latest/download/PokeSearch.apk |
| Dépôt | https://github.com/Lioxyze/pokesearch (public) |
| Firebase | projet `pokesearch-2ea01`, offre gratuite Spark |

À lire selon le besoin : [REPRISE](docs/REPRISE.md) (PC neuf, sauvegardes), [TECHNIQUE](docs/TECHNIQUE.md) (code), [PRODUIT](docs/PRODUIT.md) (règles du jeu, design, historique, idées).

## Travailler avec le propriétaire
- Répondre en français simple, sans jargon : il dicte ses messages et ne code pas.
- S'il existe sur son PC, lire son coffre Obsidian avant de travailler (notes du projet « PokeSearch ») et y noter chaque décision.
- Ses autres projets sont en lecture seule : on peut s'en inspirer, jamais les modifier.
- Le nom est **PokéSearch**. « Kiléki » et `quiz-151` sont d'anciens noms rejetés ; il en reste des traces voulues (alias de la clé, reprise d'une vieille sauvegarde).

## Goûts à respecter
- Fond nuit violet, accents pastel, cartes à collectionner. Pas de fond blanc, pas de couleurs criardes.
- **Aucun smiley ni emoji** dans l'interface. Emblèmes dessinés en SVG ou images de Pokémon.
- Peu de texte, beaucoup de petits Pokémon. Navigation en bas.

## Règles du projet
- **Tout push sur `main` part chez les joueurs** : site, et appli installée à son prochain lancement. Tester avant.
- Dépôt public : jamais de clé, mot de passe, e-mail ni donnée personnelle. `.signing/` et `google-services.json` restent hors de Git.
- Commits avec l'adresse GitHub `noreply`, jamais une adresse personnelle.
- Rester gratuit : pas d'offre Firebase payante, donc pas de Cloud Functions.
- Logo, badges, arènes et design originaux : pas de Poké Ball, de logo officiel ni de copie de carte. Les images de Pokémon sont chargées depuis PokéAPI, jamais ajoutées au dépôt.
- **Ne pas tester sur `localhost:5317` dans un navigateur où le propriétaire est connecté** : les parties de test partent dans sa vraie sauvegarde (c'est arrivé). Utiliser une autre adresse, comme `127.0.0.1`, sans se connecter.

## Commandes
```
npm ci               installer
npm run dev          version locale (port 5317)
npm test             tests du jeu (aussi lancés par GitHub à chaque push)
npm run test:rules   tests des règles Firestore, en local, jamais sur la vraie base
npm run build        site dans dist/
npm run android      APK signée dans release/ (Windows)
```

## État au 24/12/2026 (version 1.5.0)
Fait : quiz des noms et des évolutions, aventure (140 niveaux, 14 arènes et badges), découverte des cartes, carnet, boutique, Pokémon mystère avec notification, missions du jour, de la semaine et du mois, cadeau de connexion, révision espacée, silhouettes, 60 secondes, défis entre joueurs, succès, amis, profils personnalisés, page admin du propriétaire, connexion Google et pseudo unique obligatoires, sauvegarde en ligne, classement, anti-triche, mises à jour automatiques.

Vérifié : tests du jeu et des règles, parties complètes au format mobile, connexion Google et sauvegarde dans un navigateur.

**Jamais vérifié sur un vrai téléphone :** lancement de l'APK, connexion Google native, mise à jour automatique, notifications, installation d'une nouvelle APK par le bouton de l'appli. À demander au propriétaire en premier.
**Jamais vérifié en ligne :** un cadeau, un bannissement ou une suppression sur un vrai joueur (testés dans l'émulateur et avec de faux joueurs).

Demandé, pas commencé : chat, clans, choix d'un éventuel nouveau logo. Play Store : étudié, déconseillé avec des noms et images Pokémon. Détails dans [PRODUIT](docs/PRODUIT.md).
