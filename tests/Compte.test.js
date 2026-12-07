const test = require("node:test");
const assert = require("node:assert");
const Compte = require("../serveur/logique/Compte");

test("creer : le bon mot de passe est accepté, un mauvais refusé", () => {
  const compte = Compte.creer("adam", "secret123");
  assert.strictEqual(compte.verifierMotDePasse("secret123"), true);
  assert.strictEqual(compte.verifierMotDePasse("autre"), false);
});

test("creer : le mot de passe n'est pas gardé en clair", () => {
  const compte = Compte.creer("adam", "secret123");
  assert.notStrictEqual(compte.hache, "secret123");
});

test("creer : mot de passe trop court refusé", () => {
  assert.throws(() => Compte.creer("adam", "abc"));
});

test("pseudo trop court refusé", () => {
  assert.throws(() => Compte.creer("a", "secret123"));
});

test("ajouterSalon : un code n'est ajouté qu'une fois", () => {
  const compte = Compte.creer("adam", "secret123");
  compte.ajouterSalon("ABC123");
  compte.ajouterSalon("ABC123");
  assert.deepStrictEqual(compte.salons, ["ABC123"]);
});

test("versObjet puis new Compte : on retrouve le même compte", () => {
  const compte = Compte.creer("adam", "secret123");
  compte.ajouterSalon("ABC123");
  const o = compte.versObjet();
  const relu = new Compte(o.pseudo, o.hache, o.salons);
  assert.strictEqual(relu.verifierMotDePasse("secret123"), true);
  assert.deepStrictEqual(relu.salons, ["ABC123"]);
});
