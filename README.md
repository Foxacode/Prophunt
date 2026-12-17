# Pizza Panique !

Cache-cache pour 2 à 6 collègues dans Chrome ou Edge avec WebGL 2, ou en
**exploration solo** privée sans chrono. Six cartes, 57 déguisements au total :
Trattoria, Open Space, Supermarché, Camping, Hôtel et Garage. Elles partagent
un plan de sept secteurs, avec des ambiances, des allées et du mobilier différents.

Chaque manche répartit de petits objets (tasses, canettes, fruits, etc.)
dans toutes les pièces. Ces accessoires supplémentaires au sol ne bloquent
pas les déplacements, mais on peut les copier et les tirs les touchent.

**Trattoria di Nonno** : environ 190 objets à copier, 33 déguisements. Suivre les
enseignes au-dessus des passages pour circuler entre grande salle, cuisine,
chambre froide, réserve, comptoir, cour et arcade. Les murs arrêtent les tirs.
Le lieu actuel apparaît en haut à droite ; chaque zone a son ambiance sonore.
À chaque manche, les objets et les grands meubles changent de place pour
toute la salle. Les comptoirs fixes et les portes servent de repères.
Les chasseurs jouent en vue subjective. Les objets voient leur déguisement
à la troisième personne ; la caméra se rapproche devant un obstacle.
La souris oriente la vue même si le déguisement est verrouillé.

Cinq des huit tables reçoivent une pizza à chaque manche. Viser une pizza
et cliquer pour la copier, puis approcher une table sans pizza et appuyer
sur **V** pour se poser dessus. Appuyer de nouveau sur **V** pour descendre.

## Lancer

Sur le poste Windows de préparation, les dépendances et Node portable sont déjà
présents. Dans PowerShell, à la racine du projet :

```powershell
.\.runtime\node.exe server.js
```

Sur une nouvelle copie, installer Node.js 22 ou plus récent côté serveur, avec
accès au proxy npm Orange configuré dans `.npmrc`, puis :

```sh
npm install && npm start
```

Dans Windows PowerShell 5.1, lancer ces deux commandes séparément.
Ouvrir http://127.0.0.1:3000 ; arrêter avec Ctrl+C. `npm test` vérifie les règles
et les échanges réseau. Pour un essai sans collègues, choisir une carte puis
**Explorer seul**, ou rejoindre la même salle dans deux onglets avec des pseudos différents.

## Inviter et jouer

Créer une salle, puis **Copier le lien** ou donner les quatre lettres aux
collègues déjà sur le même serveur. Une adresse `127.0.0.1` ne fonctionne que
sur la machine locale. L’hôte (★) choisit le mode et lance la partie dès deux
joueurs. Une arrivée en cours de manche donne une place de spectateur jusqu’au
prochain départ, dans la limite des six places.

- **Classique** : l’hôte relance chaque manche. Après 30 s de cachette, la chasse
  dure 2 min 30 à deux, 3 min à trois, 3 min 30 à quatre et 4 min à cinq ou six.
- **Tournoi** : manches automatiques avec 10 s de vote entre elles, 15 min maximum
  au total. À effectif stable : quatre manches en duel, trois à six joueurs,
  sinon une par joueur. La chasse est raccourcie si nécessaire. Le podium et
  les statistiques récapitulent la partie. **Revanche** remet les scores à zéro.

Cliquer sur une carte pour voter avant chaque départ. Les égalités sont tirées
au sort. Sans vote : Trattoria d’abord, puis carte aléatoire. La zone jouable
compte autant de secteurs que de joueurs plus un ; les portes barrées d’une
croix rouge restent fermées. En solo, les sept secteurs sont accessibles.

Le serveur tire au sort le premier chasseur parmi tous les joueurs, hôte compris.
Les rôles tournent ensuite à chaque départ : un chasseur de 2 à 5 joueurs, deux à 6.
En duel, chacun chasse une manche sur deux.

| Commande | Action |
|---|---|
| ZQSD / WASD, souris | Se déplacer et viser ; si la capture est refusée, maintenir le clic droit pour viser |
| Espace | Sauter ou changer de caméra en spectateur. Objet déverrouillé : rappuyer en l’air pour un double saut (recharge 8 s) |
| Clic gauche | Copier le meuble encadré si la place suffit, ou tirer |
| Molette | Régler la distance de la caméra objet |
| V / R maintenu | Verrouiller ou déverrouiller sa position / pivoter |
| G | Ouvrir ou fermer une porte proche si le passage est libre |
| F | Déposer un leurre à son image puis s’éloigner, une fois par manche |
| C | Reprendre le déguisement précédent (recharge 6 s) |
| T maintenu | Choisir un des 16 sons à la souris ou à la molette ; relâcher pour jouer le son (environ 5 s, +5 points en chasse, recharge 20 s) |
| E | Objet : turbo 3,5 s ; chasseur : +30 PV. Recharge 25 s |
| Échap | Libérer la souris pour quitter ou régler sensibilité, volumes, qualité graphique et affichage FPS/ping |

Chaque objet vivant siffle automatiquement toutes les 45 s, sans gagner de points.
Dans les 30 dernières secondes : musique accélérée, sifflet toutes les 10 s et
recharge des provocations réduite à 5 s.

Un tir sur le mobilier ou un leurre coûte 10 PV sur 100, puis 20 PV si la
nouvelle erreur survient moins de 3 s après la précédente. Trouver un objet
rapporte 25 points et réinitialise la pénalité.
Une fois trouvé, l'objet reprend sa forme de chef allongé au sol. Les noms
des joueurs trouvés sont annoncés à tous et repris au classement, qui
s'affiche dès la dernière élimination.
À zéro PV, passage en spectateur. La dernière équipe en jeu gagne ; à la fin
du chrono, les objets gagnent. Victoire : +50 par équipier. Les points se
cumulent tant que le joueur reste connecté dans le même mode, hors revanche.
La salle disparaît au dernier départ.

## Publier en interne sur HTTPS/WSS, port 443

### Plateforme gérée (PaaS)

1. Importer le contenu du dossier de publication à la racine d'un dépôt privé
   sur `gitlab.tech.orange`, fichiers cachés inclus, ou importer le ZIP si la
   plateforme interne le permet. Faire valider la livraison par SQAAS.
2. Créer un **service web** (pas un site statique). Choisir Docker avec le
   `Dockerfile` à la racine, ou Node.js 22 avec `npm ci --omit=dev` pour la
   construction et `npm start` pour le démarrage. La construction nécessite
   l'accès à `repos.tech.orange` et, pour Docker, à `dockerproxy.repos.tech.orange`.
3. Définir `NODE_ENV=production` (écoute sur `0.0.0.0`), laisser la plateforme
   fournir `PORT` ou choisir `3000` si elle demande le port interne. Garder
   **une seule instance**, sans mise en veille pendant les parties.
4. Activer HTTPS et WebSocket sur 443 à la racine du domaine. Utiliser
   `GET /health` comme contrôle de disponibilité (HTTP 200, texte `OK`). Le frontal géré
   remplace Nginx : aucune configuration Nginx supplémentaire n'est requise.
5. Déployer, ouvrir l'URL HTTPS attribuée, créer une salle et tester son lien
   depuis un deuxième navigateur. Vérifier que les deux pseudos apparaissent.

### Variante : hôte Docker avec Nginx

1. Utiliser un hôte Orange autorisé avec Docker et un frontal HTTPS interne.
   Demander un nom DNS dédié et son certificat TLS. Pour versionner le code,
   utiliser `gitlab.tech.orange` et faire valider la livraison par SQAAS.
2. Sur cet hôte, depuis le projet, lancer :

   ```sh
   docker build -t pizza-panique:1 .
   docker run -d --name pizza-panique --restart unless-stopped -p 127.0.0.1:3000:3000 pizza-panique:1
   ```

3. Faire intégrer [pizza.nginx.conf](./pizza.nginx.conf) au bloc HTTPS 443
   du nom dédié sur le même hôte. Ne pas exposer le port 3000. Pour un test
   temporaire, le frontal peut aussi pointer vers `npm start` sans Docker.
4. Ouvrir `https://<nom-DNS-attribué>/`, créer la salle et copier le lien.
   Le client passe automatiquement en WSS sur la même origine. Vérifier
   depuis un second poste que les deux pseudos apparaissent.

Un seul processus pour toutes les salles : état en mémoire, perdu au redémarrage.
`PORT` change le port interne (adapter le mapping) ; `HOST` permet de remplacer
l'adresse par défaut (`127.0.0.1` en développement, `0.0.0.0` en production).
Aucun tunnel public nécessaire.
