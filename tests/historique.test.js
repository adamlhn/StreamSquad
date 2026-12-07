// Tests de la fonctionnalité F9 : l'historique des vidéos regardées.
const test = require("node:test");
const assert = require("node:assert");
const Historique = require("../serveur/logique/Historique");

test("un historique neuf est vide", () => {
  const historique = new Historique();
  assert.deepStrictEqual(historique.liste(), []);
});

test("ajouter une vidéo la met à la fin de l'historique", () => {
  const historique = new Historique();
  historique.ajouter("M7lc1UVf-VE");
  historique.ajouter("dQw4w9WgXcQ");
  // L'ordre d'arrivée est gardé : la plus récente est en dernier.
  assert.deepStrictEqual(historique.liste(), ["M7lc1UVf-VE", "dQw4w9WgXcQ"]);
});

test("liste() renvoie une copie : la modifier ne change pas l'historique", () => {
  const historique = new Historique();
  historique.ajouter("M7lc1UVf-VE");
  const copie = historique.liste();
  copie.push("intrus");
  // L'historique d'origine n'a pas bougé.
  assert.deepStrictEqual(historique.liste(), ["M7lc1UVf-VE"]);
});