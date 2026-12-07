const { hacher, verifier } = require("./motDePasse");

class Compte {
  constructor(pseudo, hache, salons = [], historiques = {}) {
    const pseudoNettoye = String(pseudo).trim();
    if (pseudoNettoye.length < 2 || pseudoNettoye.length > 20) {
      throw new Error("Le pseudo doit faire entre 2 et 20 caractères");
    }
    this.pseudo = pseudoNettoye;
    this.hache = hache;
    this.salons = salons;
    // F9 : vidéos regardées, par code de salon, par exemple { ABC123: ["M7lc1UVf-VE"] }.
    this.historiques = historiques;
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

  // F9 : ajoute une vidéo terminée à l'historique d'un salon de ce compte.
  ajouterVideo(code, idVideo) {
    if (this.historiques[code] === undefined) {
      this.historiques[code] = [];
    }
    this.historiques[code].push(idVideo);
  }
  // F9 : renvoie une copie de l'historique d'un salon (vide si rien n'a été regardé).
  historiqueDe(code) {
    return [...(this.historiques[code] || [])];
  }

  versObjet() {
    // F9 : l'historique est sauvegardé avec le compte (dans comptes.json).
    return {
      pseudo: this.pseudo,
      hache: this.hache,
      salons: this.salons,
      historiques: this.historiques,
    };
  }
}

module.exports = Compte;
