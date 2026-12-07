// Tests de F9 branchée sur le salon : le salon garde son historique.
const test = require("node:test");
const assert = require("node:assert");
const Salon = require("../serveur/logique/Salon");

test("un salon neuf a un historique vide", () => {
  const salon = new Salon("ABC123");
  assert.deepStrictEqual(salon.historique.liste(), []);
});

test("l'état complet du salon contient l'historique", () => {
  const salon = new Salon("ABC123");
  salon.historique.ajouter("M7lc1UVf-VE");
  // Le front lit l'historique dans l'état envoyé quand on rejoint le salon.
  assert.deepStrictEqual(salon.etatComplet().historique, ["M7lc1UVf-VE"]);
});