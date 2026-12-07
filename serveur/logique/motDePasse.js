const crypto = require("crypto");

function hacher(motDePasse) {
  const sel = crypto.randomBytes(16).toString("hex");
  const hache = crypto.scryptSync(motDePasse, sel, 64).toString("hex");
  return sel + ":" + hache;
}

function verifier(motDePasse, stocke) {
  const [sel, hache] = stocke.split(":");
  const attendu = Buffer.from(hache, "hex");
  const calcule = crypto.scryptSync(motDePasse, sel, 64);
  return crypto.timingSafeEqual(attendu, calcule);
}

module.exports = { hacher, verifier };
