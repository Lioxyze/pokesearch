# Fonctionnement technique

Vite, React, TypeScript, Vitest. Capacitor 8 pour Android (Capacitor 9 demandait le SDK 37). Firebase Auth et Firestore « lite ». Aucun serveur à nous.

## Carte du code
| Fichier | Rôle |
|---|---|
| `src/App.tsx` | État général, onglets, lancement des parties, synchronisation, bouton retour Android |
| `src/Home.tsx` | Accueil, régions, fenêtre de lancement d'un quiz |
| `src/QuizScreen.tsx` | Quiz des noms et des évolutions, carte à collectionner, contrôle anti-robot |
| `src/quiz.ts` | Règles pures : comparaison des noms, indices, points, choix des questions |
| `src/adventure.ts` | Règles pures de l'aventure : zones, niveaux, équipes d'arène, étoiles |
| `src/AdventureView.tsx` | Carte des niveaux et combat d'arène |
| `src/Learn.tsx` | Découverte des cartes avant un niveau |
| `src/Pages.tsx` | Carnet, fiche d'un Pokémon, boutique, profil |
| `src/Ranking.tsx` | Classement, recherche, amis et choix du pseudo |
| `src/achievements.ts`, `src/Success.tsx` | Succès, missions, cadeau de connexion, série : règles pures, puis écrans |
| `src/mystery.ts`, `src/notify.ts` | Pokémon mystère : créneaux et gains, puis notifications du téléphone |
| `src/Rush.tsx`, `src/Duels.tsx` | 60 secondes, liste des défis |
| `src/PlayerCard.tsx` | Fiche publique d'un joueur, avatar et ornements |
| `src/Admin.tsx` | Page du propriétaire |
| `src/Welcome.tsx` | Écrans obligatoires : Google, puis pseudo |
| `src/Emblem.tsx`, `src/Fx.tsx` | Dessins : emblèmes, badges, ambiances, effets de victoire |
| `src/save.ts` | Sauvegarde, objets de la boutique, pièces, niveaux, fusion |
| `src/cloud.ts` | Connexion, sauvegarde en ligne, pseudos, classement |
| `src/update.ts` | Mise à jour de l'appli installée |
| `src/data.ts`, `src/species.json` | Pokémon, générations, types, adresses des images |
| `src/style.css` | Tout le style ; thèmes par `data-theme`, décors par classe `back-…` |

Pièges : `adventure.ts` et `AdventureView.tsx` ne peuvent pas différer seulement par la casse (Windows). Les identifiants d'`ITEMS` et des succès sont enregistrés chez les joueurs : ne jamais les renommer.

## Démarrage
1. Appli Android : recherche d'une mise à jour (5 s au plus).
2. Pas connecté : écran Google obligatoire. Hors ligne, un joueur déjà connecté entre quand même.
3. Sauvegarde en ligne récupérée, puis pseudo obligatoire s'il n'y en a pas.

## Sauvegarde
- Copie locale dans `localStorage`, clé `pokesearch:save` ; copie en ligne dans `saves/{uid}` (`json`, `updated`).
- `merge` garde le meilleur de chaque appareil : la progression ne recule jamais. Réglages : le changement le plus récent (`lookAt`).
- **Remise à zéro :** écrire une sauvegarde vide avec `epoch` augmenté de 1. Une simple suppression serait annulée par la fusion avec un autre appareil. Pour un joueur, passer par la page Admin : elle augmente `resets`, que l'appli transforme en `epoch` (`applyReset`).
- Envoi 3 s après un changement et quand l'appli passe en arrière-plan.
- Les pièces ne sont pas stockées : gains + cadeaux + 100 par badge + succès − prix des objets possédés. Changer un prix change donc le solde des joueurs.
- Pour un nouveau champ : l'ajouter à `Save`, `emptySave` et `merge`, et à `hydrate` s'il est dans un sous-objet. Sans cela, une sauvegarde ancienne bloque l'appli sur un écran vide (c'est arrivé le 24/12/2026).

## Firestore (`firebase/firestore.rules`)
| Collection | Contenu | Accès |
|---|---|---|
| `saves/{uid}` | sauvegarde | son propriétaire seulement |
| `players/{uid}` | pseudo, avatar, appris, réussite, badges, date | lecture pour les connectés, écriture par soi |
| `nicks/{pseudo en minuscules}` | `uid` du détenteur | un seul pseudo par joueur |
| `gifts/{uid}` | cadeaux, bannissement, ordre de remise à zéro | lu par le joueur concerné, écrit par l'admin |
| `duels/{id}` | joueurs, 10 numéros, scores `a` et `b` (-1 = pas joué) | lus par les deux joueurs, chacun écrit son score une fois |
| `admins/{uid}` | présence = admin | créé seulement à la main dans la console Firebase |

- `publishTo` réserve le pseudo et met à jour la fiche dans une même transaction ; les règles contrôlent les deux ensemble.
- Pseudo : 3 à 16 caractères parmi lettres sans accent, chiffres, `_` et `-`.
- Les règles **ne sont pas publiées par GitHub**. Après modification : `npm run test:rules`, puis coller le fichier dans la console Firebase (Firestore, Règles, Publier). Publier les règles avant le code qui en dépend.

## Admin
- Le bouton n'apparaît que si `admins/{uid}` existe ; ce sont les règles qui protègent. Un seul admin : le propriétaire. L'admin ne peut pas lire les sauvegardes des joueurs.
- `gifts/{uid}` fait toujours foi et contient des totaux : appliquer deux fois le même cadeau est impossible.
- Bannir retire la fiche du classement et garde le pseudo réservé. Un joueur banni peut revenir avec un autre compte Google.
- Supprimer efface la sauvegarde, la fiche et le pseudo ; il reste un ordre de remise à zéro. Le compte de connexion se supprime dans la console Firebase (Authentication).

## Anti-triche
- Appli : collage bloqué, saisie simulée refusée, réponse trop rapide ignorée (`isHuman`).
- Base : 5 Pokémon appris puis 1 toutes les 8 s, 1 badge puis 1 toutes les 5 min ; 150 appris et 2 badges au plus à l'inscription. `humanPace` (dans `cloud.ts`) applique les mêmes limites : **modifier les deux ensemble**.
- Limites connues : l'heure du téléphone peut être changée pour avancer missions, mystère et cadeau ; fermer l'appli de force permet de rejouer un défi ; une IA qui tape à vitesse humaine passe, et un joueur technique peut modifier sa propre sauvegarde. Seul un serveur l'empêcherait.

## Notifications
- Programmées sur le téléphone (`@capacitor/local-notifications`), 16 rappels d'avance, refaits à chaque ouverture et à chaque sortie de l'appli (`reminderTimes` dans `src/mystery.ts`). Aucun serveur : rien sur le site, et impossible de prévenir d'un défi reçu ou d'un cadeau.
- `isExactNotification: false` est voulu : sinon Android ouvre ses réglages à chaque lancement.
- L'appui est gardé dix minutes dans `localStorage` (`pokesearch:tap`), car une mise à jour peut recharger l'appli.

## Mises à jour
1. Push sur `main` : `.github/workflows/publier.yml` teste, construit, crée `app-N.zip` et `update.json` (`build`, `native`, `file`, `sha256`, `apk`), puis publie le site.
2. `N` est le nombre de commits. Ne pas réécrire l'historique de `main` : un nombre plus petit bloquerait les mises à jour.
3. L'appli compare `N` au sien, télécharge, vérifie l'empreinte et s'installe. Pendant une partie, elle attend l'ouverture suivante.
4. Si la nouvelle version ne démarre pas, le module revient à la précédente, et cette version n'est plus proposée.
5. **Changement Android** (module, icône, permission, `native/`) : voir [REPRISE](REPRISE.md). `npm run android` écrit `apk.json` (numéro, adresse, empreinte), repris dans `update.json`. L'appli affiche « Mettre à jour », télécharge l'APK, vérifie l'empreinte et ouvre l'installation (`native/ApkUpdater.java`, `src/ApkUpdate.tsx`). Android exige une confirmation du joueur, et la première fois une autorisation : une appli hors Play Store ne peut pas s'en passer.
6. Le jeu n'attend jamais l'APK : toute fonction liée à un module doit vérifier `Capacitor.isPluginAvailable`, car de vieilles APK reçoivent le nouveau code.
7. `native` reste à 1 dans `update.json` : à 2, les APK 1.3 et 1.4 ne recevraient plus rien. Elles n'ont pas l'installateur et affichent un lien, une dernière fois.

Le module `@capgo/capacitor-updater` est utilisé seul : aucun compte ni service Capgo.

## Données
`npm run data` régénère `species.json` depuis PokéAPI. Un ajout de Pokémon décale la répartition de l'aventure et casse les tests qui attendent 1025 : prévoir l'effet sur les niveaux déjà gagnés, et la limite de 1025 dans les règles.
