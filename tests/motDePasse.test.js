const test = require("node:test");
const assert = require("node:assert");
const { hacher, verifier } = require("../serveur/logique/motDePasse");

test("bon mot de passe : accepté", () => {
  const stocke = hacher("secret123");
  assert.strictEqual(verifier("secret123", stocke), true);
});

test("mauvais mot de passe : refusé", () => {
  const stocke = hacher("secret123");
  assert.strictEqual(verifier("autre", stocke), false);
});

test("même mot de passe haché deux fois : résultats différents (sel)", () => {
  assert.notStrictEqual(hacher("secret123"), hacher("secret123"));
});
