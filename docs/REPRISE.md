# Reprendre sur un PC neuf

## Ce qui survit, ce qui se perd
| Élément | Où | Si le PC est effacé |
|---|---|---|
| Code, documentation, règles Firestore | GitHub | Rien à faire |
| Site et APK publiés | GitHub Pages et Releases | Continuent de marcher |
| Sauvegardes et pseudos des joueurs | Firebase | Continuent de marcher |
| **Clé de signature** `.signing/` (2 fichiers) | **PC seulement** | **Perdue sans copie de sauvegarde** |
| `google-services.json` | PC seulement | Se récupère (voir plus bas) |
| Outils `.tools/` | PC seulement | Se réinstallent |
| Notes Obsidian | PC seulement | Perdues sans copie ; l'essentiel est aussi dans ce dépôt |

### À sauvegarder maintenant
Copier le dossier `.signing` entier (`kileki.jks` **et** `keystore.properties`, qui contient son mot de passe) sur une clé USB ou dans un espace privé. Ne jamais l'envoyer sur GitHub, Discord ou dans un message.

Accès à garder : le compte GitHub `Lioxyze` et le compte Google propriétaire du projet Firebase.

## Continuer le site et l'appli (sans Android)
Il faut Git et Node 24.
```
git clone https://github.com/Lioxyze/pokesearch.git
cd pokesearch
npm ci
npm test
npm run dev
```
Cela suffit pour presque tout : un push sur `main` met à jour le site **et** les applis installées, sans la clé.

## Refaire une APK (Windows)
Nécessaire seulement si on change la partie Android (module, icône, nom, permissions).

1. **Clé :** remettre `.signing/` à la racine.
2. **Google :** remettre `google-services.json` à la racine. Pour le récupérer : console Firebase, Paramètres du projet, application Android `io.github.lioxyze.pokesearch`, télécharger le fichier. Sans lui, l'APK se fabrique mais la connexion Google n'y marche pas, donc l'appli reste bloquée à l'accueil. Le fichier d'origine a été assemblé à la main ; vérifier que `oauth_client` contient bien un client de type 3 (Web).
3. **Java 21 :** extraire un JDK 21 Temurin (Adoptium) dans `.tools/jdk/`, seul dossier à cet endroit (`.tools/jdk/jdk-21…`).
4. **SDK Android :** extraire les « command line tools » de Google dans `.tools/sdk/cmdline-tools/latest/`, puis :
```
.tools/sdk/cmdline-tools/latest/bin/android.exe --no-metrics --sdk=.tools/sdk sdk install platform-tools "platforms;android-36" "build-tools;36.0.0"
```
`sdkmanager.bat` échoue si le chemin contient une espace (« Projets dev »), d'où `android.exe`. La licence du SDK doit être acceptée par le propriétaire. Gradle ajoute seul build-tools 35.
5. `npm run android` crée `release/PokeSearch.apk`. Le dossier `android/` est généré : le supprimer pour refaire icônes et écran de démarrage.

### Vérifier avant de publier
L'empreinte SHA-1 du certificat doit être `cde6409c10baa403d4e42f39b30bfb875d7d906d` :
```
java -jar .tools/sdk/build-tools/36.0.0/lib/apksigner.jar verify --print-certs release/PokeSearch.apk
```
Publier :
```
gh release create vX.Y.Z release/PokeSearch.apk --target main --title "PokéSearch X.Y.Z" --notes "…"
```
Le nom `PokeSearch.apk` ne doit pas changer : le site, l'appli et la documentation pointent dessus.

Puis seulement pousser `apk.json` avec le code : c'est lui qui annonce la nouvelle APK aux applis installées. L'étiquette doit être `v` + la `version` de `package.json`. Ne pas refaire l'APK après l'avoir publiée, son empreinte changerait.

## Si la clé est perdue
Les applis installées continuent de marcher et de se mettre à jour par le site. Pour une nouvelle APK :
1. `npm run android -- --nouvelle-cle`
2. Ajouter la nouvelle empreinte SHA-1 dans la console Firebase (application Android), sinon la connexion Google échoue.
3. Augmenter `version`, publier l'APK puis `apk.json`. Android refusera de l'installer par-dessus l'ancienne : les joueurs devront désinstaller puis réinstaller. Leur progression revient avec leur compte Google.
4. Mettre à jour l'empreinte dans ce fichier et sauvegarder la nouvelle clé.

## Tests des règles Firestore
`npm run test:rules` attend deux fichiers dans `.tools/` :
- `.tools/emul/fs.jar` : https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.23.0.jar (SHA-256 `05fc86a1b77fd2c2cb145b54a23755a48fdd990699aff2916b8d560bff55867a`)
- `.tools/jre25/jdk-25…/` : Java 25 Temurin, obligatoire pour cette version de l'émulateur

## Recréer Firebase de zéro
Seulement si le projet a disparu ; les sauvegardes en ligne seraient perdues.
1. Créer un projet, activer la connexion Google, autoriser le domaine `lioxyze.github.io`.
2. Créer Firestore en mode production (l'actuel est en Europe, `eur3`) et y publier `firebase/firestore.rules`.
3. Ajouter une application Web, copier sa configuration dans `src/firebase-config.json` (valeurs publiques).
4. Ajouter l'application Android avec l'empreinte SHA-1 et télécharger `google-services.json`.

## Réglages GitHub
- Settings, Pages : source « GitHub Actions ».
- Environnement `github-pages` : la branche `main` doit être autorisée.
