// Tests de F9 branchée sur les comptes : l'historique est gardé par le compte.
const test = require("node:test");
const assert = require("node:assert");
const Compte = require("../serveur/logique/Compte");

test("un compte neuf a un historique vide pour chaque salon", () => {
  const compte = Compte.creer("Alice", "secret123");
  assert.deepStrictEqual(compte.historiqueDe("ABC123"), []);
});

test("ajouter une vidéo la met dans l'historique du bon salon", () => {
  const compte = Compte.creer("Alice", "secret123");
  compte.ajouterVideo("ABC123", "M7lc1UVf-VE");
  compte.ajouterVideo("ABC123", "dQw4w9WgXcQ");
  compte.ajouterVideo("XYZ789", "9bZkp7q19f0");
  // Chaque salon a son propre historique, dans l'ordre d'arrivée.
  assert.deepStrictEqual(compte.historiqueDe("ABC123"), ["M7lc1UVf-VE", "dQw4w9WgXcQ"]);
  assert.deepStrictEqual(compte.historiqueDe("XYZ789"), ["9bZkp7q19f0"]);
});

test("l'historique est gardé dans l'objet sauvegardé et retrouvé au rechargement", () => {
  const compte = Compte.creer("Alice", "secret123");
  compte.ajouterVideo("ABC123", "M7lc1UVf-VE");
  // versObjet est ce qui est écrit dans comptes.json.
  const objet = compte.versObjet();
  const recharge = new Compte(objet.pseudo, objet.hache, objet.salons, objet.historiques);
  assert.deepStrictEqual(recharge.historiqueDe("ABC123"), ["M7lc1UVf-VE"]);
});