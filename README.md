# PokéSearch

Quiz de fan, gratuit et non officiel, pour apprendre les noms et les évolutions des Pokémon. Site et application Android à partir du même code.

- Site : https://lioxyze.github.io/pokesearch/
- APK : https://github.com/Lioxyze/pokesearch/releases/latest/download/PokeSearch.apk

## Commandes
- `npm run dev` : version locale
- `npm test` : tests
- `npm run data` : régénère `src/species.json` depuis PokéAPI
- `npm run build` : site dans `dist/`
- `npm run android` : APK signé dans `release/` (JDK 21 et SDK Android 36 dans `.tools/`)

## Mises à jour
Chaque push sur `main` lance les tests puis publie le site (`.github/workflows/publier.yml`). L'appli installée récupère cette version à son prochain lancement.
Si on ajoute un module Android ou change l'icône : augmenter `api` dans `src/native.json` et `version` dans `package.json`, lancer `npm run android`, publier l'APK, puis pousser. L'ancienne appli proposera alors de l'installer.

## Compte Google (Firebase)
Mettre la configuration web dans `src/firebase-config.json`, `google-services.json` à la racine, et publier `firebase/firestore.rules`.

## Mentions
Aucune image de Pokémon n'est stockée dans ce dépôt : elles sont chargées depuis [PokéAPI](https://pokeapi.co). Pokémon et les noms des Pokémon sont des marques de Nintendo, Creatures et GAME FREAK. Projet sans lien avec elles.
