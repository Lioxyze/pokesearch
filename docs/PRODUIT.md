# Produit : règles, design, historique

## Règles du jeu
- **Noms :** image et quelques lettres (environ un quart). 100 points sans aide, moins à chaque lettre, 0 si le nom est entièrement montré. Accents, majuscules et ponctuation sont tolérés.
- **Évolutions :** quatre choix avec image et nom, « Il n'évolue pas » compris.
- **Maîtrise (0 à 5) par Pokémon :** juste sans aide +1, juste avec aide stable (au moins 1), raté −2. « Appris » à partir de 4 ; carte brillante à 5. Les moins maîtrisés sortent plus souvent.
- **Gains :** 100 points donnent 20 XP et 5 pièces. Un badge donne 100 pièces.
- **Aventure :** 14 zones de 10 niveaux, des Pokémon connus aux moins connus, chacun une seule fois. Découverte des 8 ou 9 cartes, puis quiz. 50 % pour passer ; étoiles à 50, 75 et 95 %.
- **Arène (niveau 10) :** 6 Pokémon de la zone, le champion en dernier. 5 cœurs ; une erreur ou une lettre coûte un cœur, une faute de frappe non. Un nom entièrement montré ne met pas K.O. : le Pokémon revient à la fin.
- **Succès :** 71, avec un gain de pièces unique. Seul ce que le joueur gagne lui-même compte, jamais un cadeau de l'admin.
- **Pokémon mystère :** le suivant est prêt deux heures après le dernier. Bonus de 40 pièces et 80 XP en plus des gains normaux, doublé en venant de la notification. Choisi parmi les 151 premiers et ceux déjà rencontrés.
- **Notifications (demande du propriétaire) :** heures au hasard, comptées depuis la dernière ouverture : la première 2 h à 3 h 30 après, puis environ trois par jour, entre 9 h et 21 h. Après deux jours d'absence, une par jour ; après une semaine, une tous les trois jours, pendant environ un mois.
- **Missions :** trois par jour, par semaine (lundi) et par mois, les mêmes pour tous, d'après la date du téléphone. Gains versés tout seuls.
- **Cadeau de connexion :** à récupérer chaque jour, 7 cases (20 à 200 pièces). Un jour manqué ne fait rien perdre.
- **À revoir :** révision espacée. Un nom revient après 0, 1, 2, 4, 7 ou 21 jours selon sa maîtrise.
- **Silhouettes :** quiz des noms, image noire. **60 secondes :** le plus de noms possible, moitié des lettres données.
- **Défis :** 10 noms parmi les 151 premiers, les mêmes pour deux joueurs, chacun à son heure. Quitter un défi reçu en cours envoie le score du moment.
- **Série :** jours de suite avec au moins un quiz fini.
- **Profil :** ornement et bannière (boutique), Pokémon préféré (depuis sa carte), trois succès affichés.
- **Amis :** recherche par pseudo, ajout sans demande ni notification (50 au plus) ; c'est une liste personnelle, l'autre joueur n'est pas prévenu.
- **Admin (propriétaire seul) :** donner ou reprendre pièces, XP, objets, badges, boutique ou niveaux entiers ; bannir, remettre à zéro, supprimer un compte.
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
| 1.3 | Aventure, découverte, badges, classement, pseudos, anti-triche, boutique agrandie | Bien reçu, « pas trop mal » |
| 1.3, mise à jour du 24/12/2026 | Admin, succès, quêtes, amis, profils, logo cliquable vers l'accueil | Veut la suite |
| 1.4 | Pokémon mystère et notifications, missions, cadeau de connexion, révision, silhouettes, 60 secondes, défis | Ne veut plus réinstaller d'APK à la main ; veut des notifications à heures aléatoires |
| 1.5 | Installation des nouvelles APK par un bouton dans l'appli, notifications aléatoires | Pas encore donné |

## Idées et demandes
1. Combats en direct entre amis : les défis à distance sont faits ; le direct demanderait plus.
2. **Clans** (demandé) : après les amis.
3. **Chat** (demandé) : prévoir blocage, signalement et filtre avant tout, car des enfants peuvent jouer. Messages tout prêts ou réservés aux amis, c'est plus sûr.
4. Encore plus d'objets en boutique (demandé) : ajouter à `ITEMS`, puis le dessin dans `Emblem.tsx`, `Fx.tsx` ou `style.css`.
5. Choix du logo.
6. Idées proposées, pas encore choisies : quiz au cri du Pokémon, événements de l'admin (pièces doublées un week-end).

## Play Store (étudié le 24/12/2026)
- Compte développeur : 25 $ une seule fois, 18 ans, pièce d'identité. Compte personnel récent : test fermé avec 12 personnes pendant 14 jours avant publication.
- **Déconseillé pour PokéSearch :** Google interdit les marques et images utilisées sans autorisation, et des applis Pokémon de fans ont déjà été retirées. Une suspension toucherait aussi le compte des autres applis du propriétaire.
- Il faudrait au minimum : retirer noms, images et mot « Poké », remplacer la mise à jour maison par celle du Play Store à vérifier avec leurs règles, ajouter la suppression du compte dans l'appli et sur le site, et une page de confidentialité.
- Sources : aide Play Console, pages 6112435, 14151465, 9888072, 9888379 et 13327111.
