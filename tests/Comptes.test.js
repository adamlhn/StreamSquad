const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const Comptes = require("../serveur/logique/Comptes");

function cheminTemporaire() {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "comptes-"));
  return path.join(dossier, "comptes.json");
}

test("creer puis connecter avec le bon mot de passe", () => {
  const comptes = new Comptes(cheminTemporaire());
  comptes.creer("adam", "secret123");
  assert.strictEqual(comptes.connecter("adam", "secret123").pseudo, "adam");
});

test("connecter avec un mauvais mot de passe : refusé", () => {
  const comptes = new Comptes(cheminTemporaire());
  comptes.creer("adam", "secret123");
  assert.throws(() => comptes.connecter("adam", "autre"));
});

test("connecter un pseudo inconnu : refusé", () => {
  const comptes = new Comptes(cheminTemporaire());
  assert.throws(() => comptes.connecter("personne", "secret123"));
});

test("pseudo déjà pris (même en majuscules) : refusé", () => {
  const comptes = new Comptes(cheminTemporaire());
  comptes.creer("adam", "secret123");
  assert.throws(() => comptes.creer("Adam", "autre123"));
});

test("le fichier garde les comptes après redémarrage", () => {
  const chemin = cheminTemporaire();
  const avant = new Comptes(chemin);
  const compte = avant.creer("adam", "secret123");
  compte.ajouterSalon("ABC123");
  avant.sauvegarder();

  const apres = new Comptes(chemin); // comme si le serveur redémarrait
  const relu = apres.connecter("adam", "secret123");
  assert.deepStrictEqual(relu.salons, ["ABC123"]);
});

test("le mot de passe n'est pas écrit en clair dans le fichier", () => {
  const chemin = cheminTemporaire();
  new Comptes(chemin).creer("adam", "secret123");
  assert.strictEqual(fs.readFileSync(chemin, "utf8").includes("secret123"), false);
});

test("supprimer avec le bon mot de passe : le compte disparaît du fichier", () => {
  const chemin = cheminTemporaire();
  const comptes = new Comptes(chemin);
  comptes.creer("adam", "secret123");
  comptes.supprimer("adam", "secret123");
  const apres = new Comptes(chemin);
  assert.throws(() => apres.connecter("adam", "secret123"));
});

test("supprimer avec un mauvais mot de passe : refusé, le compte reste", () => {
  const comptes = new Comptes(cheminTemporaire());
  comptes.creer("adam", "secret123");
  assert.throws(() => comptes.supprimer("adam", "autre"));
  assert.strictEqual(comptes.connecter("adam", "secret123").pseudo, "adam");
});
