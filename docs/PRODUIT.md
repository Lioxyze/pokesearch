# Produit : règles, design, historique

## Règles du jeu
- **Noms :** image et quelques lettres (environ un quart). 100 points sans aide, moins à chaque lettre, 0 si le nom est entièrement montré. Accents, majuscules et ponctuation sont tolérés.
- **Évolutions :** quatre choix avec image et nom, « Il n'évolue pas » compris.
- **Maîtrise (0 à 5) par Pokémon :** juste sans aide +1, juste avec aide stable (au moins 1), raté −2. « Appris » à partir de 4 ; carte brillante à 5. Les moins maîtrisés sortent plus souvent.
- **Gains :** 100 points donnent 20 XP et 5 pièces. Un badge donne 100 pièces.
- **Aventure :** 14 zones de 10 niveaux, des Pokémon connus aux moins connus, chacun une seule fois. Découverte des 8 ou 9 cartes, puis quiz. 50 % pour passer ; étoiles à 50, 75 et 95 %.
- **Arène (niveau 10) :** 6 Pokémon de la zone, le champion en dernier. 5 cœurs ; une erreur ou une lettre coûte un cœur, une faute de frappe non. Un nom entièrement montré ne met pas K.O. : le Pokémon revient à la fin.
- **Avatars :** achetés, ou débloqués en maîtrisant le Pokémon à 4.

L'ordre des Pokémon « connus » est un choix fait à la main (listes `STARS` et `KNOWN`), pas une statistique.

## Design
- Couleurs : fond `#17142f`, surfaces `#2b2753` `#363166` `#443e7c`, texte `#f1efff`, secondaire `#bdb7ea`, lavande `#b9a5ff`, turquoise `#7ee0cf`, rose `#ff9ebb`, jaune `#f2d36e`, bleu `#8fb4f2`, vert `#94d6a0`.
- Titres Bricolage Grotesque, texte Figtree. Grands arrondis, boutons en pilule, barre flottante en bas avec bouton rond.
- Ce style vient d'une autre appli de cartes faite par le propriétaire, qu'il adore. Traits épais sombres `#14122b` pour logo, badges et emblèmes.
- Logo actuel : deux cartes et une loupe à étoile (`assets/logo.svg`). Cinq autres idées dans `assets/propositions/` ; aucune n'est choisie.

## Historique
| Version | Contenu | Retour du propriétaire |
|---|---|---|
| 1.0 | Quiz, carnet, boutique, profil, sous le nom « Kiléki » | Nom et design rejetés |
| 1.1 | Renommée PokéSearch, connexion Google | Design blanc rejeté |
| essai | Style très coloré, jamais publié | « Mieux », mais pas dans le thème |
| 1.2 | Style nuit, petits Pokémon, mises à jour automatiques | « J'aime beaucoup », logo apprécié, smileys à enlever |
| 1.3 | Aventure, découverte, badges, classement, pseudos, anti-triche, boutique agrandie | Pas encore donné |

## Idées et demandes
1. **Amis et combats** (demandé) : même série de noms pour deux joueurs, le meilleur gagne. Possible gratuitement si chacun joue de son côté.
2. **Clans** (demandé) : après les amis.
3. **Chat** (demandé) : prévoir blocage, signalement et filtre avant tout, car des enfants peuvent jouer. Messages tout prêts ou réservés aux amis, c'est plus sûr.
4. Encore plus d'objets en boutique (demandé) : ajouter à `ITEMS`, puis le dessin dans `Emblem.tsx`, `Fx.tsx` ou `style.css`.
5. Choix du logo.
