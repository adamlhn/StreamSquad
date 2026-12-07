// Tests de la fonctionnalité F10 : l'hôte du salon.
const test = require("node:test");
const assert = require("node:assert");
const { choisirHote, estHote } = require("../serveur/logique/hote");
test("le premier participant du salon est l'hôte", () => {
  // Une Map garde l'ordre d'arrivée : "a" est arrivé avant "b".
  const participants = new Map([["a", {}], ["b", {}]]);
  // L'hôte est le plus ancien participant, donc "a".
  assert.strictEqual(choisirHote(participants), "a");
});

test("l'hôte actuel reste hôte tant qu'il est dans le salon", () => {
  const participants = new Map([["a", {}], ["b", {}], ["c", {}]]);
  // "b" est déjà l'hôte : on ne le change pas, même si "a" est plus ancien.
  assert.strictEqual(choisirHote(participants, "b"), "b");
});

test("quand l'hôte part, le plus ancien participant restant devient hôte", () => {
  const participants = new Map([["a", {}], ["b", {}], ["c", {}]]);
  // L'hôte "a" quitte le salon.
  participants.delete("a");
  // "b" est maintenant le plus ancien : il devient hôte.
  assert.strictEqual(choisirHote(participants, "a"), "b");
});

test("seul l'hôte peut contrôler la vidéo", () => {
  // "a" est l'hôte : il peut contrôler, pas "b".
  assert.strictEqual(estHote("a", "a"), true);
  assert.strictEqual(estHote("b", "a"), false);
});