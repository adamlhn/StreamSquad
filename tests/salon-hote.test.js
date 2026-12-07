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

test("quand l'hôte quitte le salon, le plus ancien participant restant devient hôte", () => {
  const salon = new Salon("ABC123");
  salon.ajouterParticipant("a", "Alice");
  salon.ajouterParticipant("b", "Bob");
  salon.ajouterParticipant("c", "Chloe");
  // L'hôte "a" quitte le salon.
  salon.retirerParticipant("a");
  // "b" est le plus ancien parmi ceux qui restent.
  assert.strictEqual(salon.hote, "b");
});

test("l'état complet du salon contient l'hôte", () => {
  const salon = new Salon("ABC123");
  salon.ajouterParticipant("a", "Alice");
  // Le front lit l'hôte dans l'état envoyé quand on rejoint le salon.
  assert.strictEqual(salon.etatComplet().hote, "a");
});