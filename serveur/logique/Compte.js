const { hacher, verifier } = require("./motDePasse");

class Compte {
  constructor(pseudo, hache, salons = []) {
    const pseudoNettoye = String(pseudo).trim();
    if (pseudoNettoye.length < 2 || pseudoNettoye.length > 20) {
      throw new Error("Le pseudo doit faire entre 2 et 20 caractères");
    }
    this.pseudo = pseudoNettoye;
    this.hache = hache;
    this.salons = salons;
  }

  static creer(pseudo, motDePasse) {
    if (String(motDePasse).length < 6) {
      throw new Error("Le mot de passe doit faire au moins 6 caractères");
    }
    return new Compte(pseudo, hacher(String(motDePasse)));
  }

  verifierMotDePasse(motDePasse) {
    return verifier(String(motDePasse), this.hache);
  }

  ajouterSalon(code) {
    if (!this.salons.includes(code)) {
      this.salons.push(code);
    }
  }

  versObjet() {
    return { pseudo: this.pseudo, hache: this.hache, salons: this.salons };
  }
}

module.exports = Compte;
