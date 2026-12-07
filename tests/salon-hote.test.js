// Tests de F10 branchée sur le salon : l'hôte est gardé par le salon.
const test = require("node:test");
const assert = require("node:assert");
const Salon = require("../serveur/logique/Salon");

test("le premier participant qui entre dans le salon devient l'hôte", () => {
  const salon = new Salon("ABC123");
  salon.ajouterParticipant("a", "Alice");
  // Le salon doit se souvenir de l'hôte.
  assert.strictEqual(salon.hote, "a");
});