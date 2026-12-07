const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const Serveur = require("../serveur/logique/Serveur");
const Comptes = require("../serveur/logique/Comptes");
const brancherSalon = require("../serveur/sockets/salon");
const brancherCompte = require("../serveur/sockets/compte");

function preparer() {
  const io = {
    to() {
      return { emit() {} };
    },
  };
  const serveur = new Serveur(() => {}, 1000);
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "comptes-"));
  const comptes = new Comptes(path.join(dossier, "comptes.json"));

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
      dernier() {
        return this.recus[this.recus.length - 1];
      },
    };
    brancherSalon(io, socket, serveur, comptes);
    brancherCompte(io, socket, comptes);
    return socket;
  }
  return { serveur, comptes, fauxSocket };
}

test("créer un salon connecté : le code est gardé dans le compte", () => {
  const { comptes, fauxSocket } = preparer();
  const a = fauxSocket("a");
  a.envoyer("compte:creer", { pseudo: "adam", motDePasse: "secret123" });
  a.envoyer("salon:creer", { pseudo: "adam" });
  const code = a.data.code;
  assert.deepStrictEqual(comptes.connecter("adam", "secret123").salons, [code]);
});

test("créer un salon en invité : rien n'est gardé, ça marche comme avant", () => {
  const { fauxSocket } = preparer();
  const a = fauxSocket("a");
  a.envoyer("salon:creer", { pseudo: "invite" });
  assert.strictEqual(a.dernier().evenement, "salon:rejoint");
});

test("rouvrir son salon après sa fermeture : même code", () => {
  const { serveur, fauxSocket } = preparer();
  const a = fauxSocket("a");
  a.envoyer("compte:creer", { pseudo: "adam", motDePasse: "secret123" });
  a.envoyer("salon:creer", { pseudo: "adam" });
  const code = a.data.code;
  a.envoyer("salon:quitter");
  serveur.fermerSalon(code); // comme si les 5 min (RG9) étaient passées
  assert.strictEqual(serveur.trouverSalon(code), null);

  const b = fauxSocket("b"); // plus tard, nouvelle connexion
  b.envoyer("compte:connexion", { pseudo: "adam", motDePasse: "secret123" });
  b.envoyer("salon:rouvrir", { code: code });
  assert.strictEqual(b.dernier().evenement, "salon:rejoint");
  assert.strictEqual(b.data.code, code);
});

test("rouvrir le salon de quelqu'un d'autre : refusé", () => {
  const { fauxSocket } = preparer();
  const a = fauxSocket("a");
  a.envoyer("compte:creer", { pseudo: "adam", motDePasse: "secret123" });
  a.envoyer("salon:creer", { pseudo: "adam" });
  const b = fauxSocket("b");
  b.envoyer("compte:creer", { pseudo: "racha", motDePasse: "secret123" });
  b.envoyer("salon:rouvrir", { code: a.data.code });
  assert.strictEqual(b.dernier().evenement, "erreur");
});

test("rouvrir sans être connecté : refusé", () => {
  const { fauxSocket } = preparer();
  const a = fauxSocket("a");
  a.envoyer("salon:rouvrir", { code: "ABCDEF" });
  assert.strictEqual(a.dernier().evenement, "erreur");
});
