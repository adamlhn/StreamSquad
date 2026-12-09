# StreamSquad

Plateforme de visionnage de vidéo en groupe - Projet IL

## Lancer le projet

```
npm install
npm start        # serveur sur http://localhost:3000
npm test         # lance tous les tests node:test du dossier tests/
```

## Lot A : synchronisation vidéo (Adam)

- `serveur/logique/Lecture.js` : classe `Lecture`, l'état de référence de la vidéo d'un salon (vidéo en cours, position, lecture ou pause). Méthodes `play`, `pause`, `seek`, `charger`, `positionActuelle` et `etat` (contenu du message `video:etat`).
- `serveur/logique/extraireIdVideo.js` : vérifie un lien YouTube (`youtube.com/watch?v=...` ou `youtu.be/...`) et renvoie l'identifiant de la vidéo, ou `null` (RG11).
- `serveur/sockets/video.js` : fonction `brancherVideo(io, socket, serveur)`, appelée dans `serveur/index.js`. Reçoit `video:play`, `video:pause`, `video:seek` et `video:charger`, met à jour la `Lecture` du salon et envoie `video:etat` à tout le salon. Un lien invalide renvoie un message `erreur` (code `URL_INVALIDE`) à celui qui l'a envoyé.
- `public/js/Lecteur.js` : classe `Lecteur`, pilote le lecteur YouTube du navigateur. Applique l'état reçu du serveur (`appliquerEtat`), se recale si l'écart dépasse 1,5 s (RG6), envoie `video:play`, `video:pause` et `video:seek` quand l'utilisateur agit, sans renvoyer les ordres reçus, et `video:fin` quand la vidéo se termine. Si le navigateur bloque la lecture automatique, la page affiche un bouton « Rejoindre la lecture » (`rejoindre()` remet le son et lance la vidéo). Pendant le chargement (état BUFFERING), le bouton n'apparaît pas et un clic sur la barre de progression envoie `video:seek`.
- Correction (23/11) : à la fin de la playlist, le bouton « Rejoindre la lecture » et le son revenaient à tort. Corrigé dans `public/js/salon.js` (la demande de lecture est remise à zéro quand la vidéo s'arrête).
- Tests : `tests/Lecture.test.js` et `tests/extraireIdVideo.test.js` (node:test).

## F8 : comptes utilisateurs (Adam)

Un visiteur peut toujours entrer en invité avec un simple pseudo (F4). Le compte sert en plus à garder ses salons et à les rouvrir avec le même code.

- `serveur/logique/motDePasse.js` : `hacher(motDePasse)` renvoie `"sel:hache"` (sel aléatoire de 16 octets, `crypto.scryptSync`) ; `verifier(motDePasse, stocke)` compare avec `crypto.timingSafeEqual`. Le mot de passe en clair n'est jamais enregistré.
- `serveur/logique/Compte.js` : classe `Compte` (pseudo de 2 à 20 caractères, mot de passe d'au moins 6 caractères). Méthodes `creer`, `verifierMotDePasse`, `ajouterSalon`, `ajouterVideo`, `historiqueDe`, `versObjet`.
- `serveur/logique/Comptes.js` : classe `Comptes`, la liste des comptes (une `Map`, clé = pseudo en minuscules) enregistrée dans le fichier `comptes.json` à la racine. Méthodes `charger`, `sauvegarder`, `creer`, `connecter`, `proprietaire(code)` et `supprimer`. `comptes.json` est dans le `.gitignore`.
- `serveur/sockets/compte.js` : fonction `brancherCompte(io, socket, comptes)`. Messages reçus : `compte:creer`, `compte:connexion`, `compte:deconnexion`, `compte:supprimer`. Réponses : `compte:connecte` (`{ pseudo, salons }`), `compte:deconnecte`, `compte:supprime`, ou `erreur`. Le compte connecté est gardé dans `socket.data.compte`.
- `serveur/sockets/salon.js` : quand un utilisateur connecté crée un salon, son code est ajouté au compte ; nouveau message `salon:rouvrir` pour rouvrir un de ses salons avec le même code.
- `public/index.html`, `public/js/compte.js`, `public/css/style.css` : carte « Mon compte » sur l'accueil (3e colonne) pour créer un compte, se connecter, voir et rouvrir ses salons, se déconnecter ou supprimer son compte.
- Limite connue : recharger la page déconnecte du compte, car la connexion est liée au socket.
- Tests : `tests/motDePasse.test.js`, `tests/Compte.test.js`, `tests/Comptes.test.js`, `tests/sockets-compte.test.js`, `tests/salons-compte.test.js`.

## F15 : notifications des actions vidéo (Adam)

- `serveur/sockets/video.js` : après une pause, une reprise ou le chargement d'une nouvelle vidéo, le serveur envoie `video:action` (`{ pseudo, action }`, action = `pause`, `play` ou `charger`) à tout le salon.
- `public/js/salon.js` : `annoncerActionVideo` affiche la notification dans le chat (« X a mis pause », « X a relancé la vidéo », « X a lancé une nouvelle vidéo »).
- Tests : `tests/sockets-video-hote.test.js`.

_Ce fichier a été écrit à l'aide d'un LLM en suivant l'avancée personnelle du code_
