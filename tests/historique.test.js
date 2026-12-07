// Tests de la fonctionnalité F9 : l'historique des vidéos regardées.
const test = require("node:test");
const assert = require("node:assert");
const Historique = require("../serveur/logique/Historique");

test("un historique neuf est vide", () => {
  const historique = new Historique();
  assert.deepStrictEqual(historique.liste(), []);
});