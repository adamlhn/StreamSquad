// Tests de la fonctionnalité F10 : l'hôte du salon.
const test = require("node:test");
const assert = require("node:assert");
const { choisirHote } = require("../serveur/logique/hote");

test("le premier participant du salon est l'hôte", () => {
  // Une Map garde l'ordre d'arrivée : "a" est arrivé avant "b".
  const participants = new Map([["a", {}], ["b", {}]]);
  // L'hôte est le plus ancien participant, donc "a".
  assert.strictEqual(choisirHote(participants), "a");
});