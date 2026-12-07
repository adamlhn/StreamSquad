const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const Comptes = require("../serveur/logique/Comptes");
const brancherCompte = require("../serveur/sockets/compte");

function preparer() {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "comptes-"));
  const comptes = new Comptes(path.join(dossier, "comptes.json"));
  const socket = {
    data: {},
    recus: [],
    ecouteurs: {},
    on(evenement, fonction) {
      this.ecouteurs[evenement] = fonction;
    },
    emit(evenement, donnees) {
      this.recus.push({ evenement: evenement, donnees: donnees });
    },
    envoyer(evenement, donnees) {
      this.ecouteurs[evenement](donnees);
    },
    dernier() {
      return this.recus[this.recus.length - 1];
    },
  };
  brancherCompte(null, socket, comptes);
  return { comptes, socket };
}

test("compte:creer répond compte:connecte avec le pseudo et les salons", () => {
  const { socket } = preparer();
  socket.envoyer("compte:creer", { pseudo: "adam", motDePasse: "secret123" });
  assert.strictEqual(socket.dernier().evenement, "compte:connecte");
  assert.deepStrictEqual(socket.dernier().donnees, { pseudo: "adam", salons: [] });
  assert.strictEqual(socket.data.compte.pseudo, "adam");
});

test("compte:creer avec un mot de passe trop court renvoie une erreur", () => {
  const { socket } = preparer();
  socket.envoyer("compte:creer", { pseudo: "adam", motDePasse: "abc" });
  assert.strictEqual(socket.dernier().evenement, "erreur");
  assert.strictEqual(socket.data.compte, undefined);
});

test("compte:connexion avec le bon mot de passe répond compte:connecte", () => {
  const { comptes, socket } = preparer();
  comptes.creer("adam", "secret123");
  socket.envoyer("compte:connexion", { pseudo: "adam", motDePasse: "secret123" });
  assert.strictEqual(socket.dernier().evenement, "compte:connecte");
});

test("compte:connexion avec un mauvais mot de passe renvoie une erreur", () => {
  const { comptes, socket } = preparer();
  comptes.creer("adam", "secret123");
  socket.envoyer("compte:connexion", { pseudo: "adam", motDePasse: "autre" });
  assert.strictEqual(socket.dernier().evenement, "erreur");
  assert.strictEqual(socket.data.compte, undefined);
});

test("compte:deconnexion oublie le compte", () => {
  const { socket } = preparer();
  socket.envoyer("compte:creer", { pseudo: "adam", motDePasse: "secret123" });
  socket.envoyer("compte:deconnexion");
  assert.strictEqual(socket.dernier().evenement, "compte:deconnecte");
  assert.strictEqual(socket.data.compte, undefined);
});

test("compte:supprimer avec le bon mot de passe supprime le compte", () => {
  const { comptes, socket } = preparer();
  socket.envoyer("compte:creer", { pseudo: "adam", motDePasse: "secret123" });
  socket.envoyer("compte:supprimer", { motDePasse: "secret123" });
  assert.strictEqual(socket.dernier().evenement, "compte:supprime");
  assert.strictEqual(socket.data.compte, undefined);
  assert.throws(() => comptes.connecter("adam", "secret123"));
});

test("compte:supprimer avec un mauvais mot de passe renvoie une erreur", () => {
  const { socket } = preparer();
  socket.envoyer("compte:creer", { pseudo: "adam", motDePasse: "secret123" });
  socket.envoyer("compte:supprimer", { motDePasse: "autre" });
  assert.strictEqual(socket.dernier().evenement, "erreur");
  assert.strictEqual(socket.data.compte.pseudo, "adam");
});
