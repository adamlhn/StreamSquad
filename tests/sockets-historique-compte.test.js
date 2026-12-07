// Tests de F9 : une vidéo terminée est gardée dans l'historique du compte propriétaire.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const Serveur = require("../serveur/logique/Serveur");
const Comptes = require("../serveur/logique/Comptes");
const brancherSalon = require("../serveur/sockets/salon");
const brancherPlaylist = require("../serveur/sockets/playlist");

// Faux io et faux socket : pas de réseau, et un fichier de comptes temporaire.
function preparer() {
  const chemin = path.join(os.tmpdir(), "comptes-test-fin-video.json");
  fs.rmSync(chemin, { force: true });
  const comptes = new Comptes(chemin);
  const io = {
    to() {
      return { emit() {} };
    },
  };
  const serveur = new Serveur(() => {}, 1000);

  function fauxSocket(id) {
    const socket = {
      id: id,
      data: {},
      recus: [],
      ecouteurs: {},
      on(evenement, fonction) {
        this.ecouteurs[evenement] = fonction;
      },
      emit(evenement, donnees) {
        this.recus.push({ evenement: evenement, donnees: donnees });
      },
      join() {},
      leave() {},
      envoyer(evenement, donnees) {
        this.ecouteurs[evenement](donnees);
      },
    };
    brancherSalon(io, socket, serveur, comptes);
    brancherPlaylist(io, socket, serveur, comptes);
    return socket;
  }
  return { chemin, comptes, serveur, fauxSocket };
}

test("la fin d'une vidéo est ajoutée à l'historique du compte qui possède le salon", () => {
  const { chemin, comptes, serveur, fauxSocket } = preparer();
  const a = fauxSocket("a");
  // Alice est connectée à son compte quand elle crée le salon.
  const alice = comptes.creer("Alice", "secret123");
  a.data.compte = alice;
  a.envoyer("salon:creer", { pseudo: "Alice" });
  const code = a.data.code;
  const salon = serveur.trouverSalon(code);
  salon.lecture.charger("M7lc1UVf-VE");
  salon.lecture.play(0);
  a.envoyer("video:fin", { idVideo: "M7lc1UVf-VE" });
  // La vidéo terminée est dans l'historique du compte, pour ce salon.
  assert.deepStrictEqual(alice.historiqueDe(code), ["M7lc1UVf-VE"]);
  fs.rmSync(chemin, { force: true });
});

test("rouvrir un salon remet l'historique gardé dans le compte", () => {
  const { chemin, comptes, serveur, fauxSocket } = preparer();
  const a = fauxSocket("a");
  const alice = comptes.creer("Alice", "secret123");
  a.data.compte = alice;
  alice.ajouterSalon("ABC123");
  alice.ajouterVideo("ABC123", "M7lc1UVf-VE");
  // Le salon ABC123 n'est pas ouvert : Alice le rouvre.
  a.envoyer("salon:rouvrir", { code: "ABC123" });
  const salon = serveur.trouverSalon("ABC123");
  // Son historique est revenu.
  assert.deepStrictEqual(salon.historique.liste(), ["M7lc1UVf-VE"]);
  fs.rmSync(chemin, { force: true });
});