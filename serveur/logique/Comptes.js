const fs = require("fs");
const Compte = require("./Compte");

class Comptes {
  constructor(chemin) {
    this.chemin = chemin;
    this.comptes = new Map();
    this.charger();
  }

  charger() {
    if (!fs.existsSync(this.chemin)) {
      return;
    }
    const liste = JSON.parse(fs.readFileSync(this.chemin, "utf8"));
    for (const o of liste) {
      // F9 : on relit aussi l'historique (absent des anciens fichiers, alors vide).
      const compte = new Compte(o.pseudo, o.hache, o.salons, o.historiques);
      this.comptes.set(compte.pseudo.toLowerCase(), compte);
    }
  }

  sauvegarder() {
    const liste = [];
    for (const compte of this.comptes.values()) {
      liste.push(compte.versObjet());
    }
    fs.writeFileSync(this.chemin, JSON.stringify(liste, null, 2));
  }

  creer(pseudo, motDePasse) {
    const compte = Compte.creer(pseudo, motDePasse);
    const cle = compte.pseudo.toLowerCase();
    if (this.comptes.has(cle)) {
      throw new Error("Ce pseudo est déjà pris");
    }
    this.comptes.set(cle, compte);
    this.sauvegarder();
    return compte;
  }

  connecter(pseudo, motDePasse) {
    const compte = this.comptes.get(String(pseudo).trim().toLowerCase());
    if (!compte || !compte.verifierMotDePasse(motDePasse)) {
      throw new Error("Pseudo ou mot de passe incorrect");
    }
    return compte;
  }

  // F9 : renvoie le compte qui possède le salon (celui qui l'a créé), ou null.
  proprietaire(code) {
    for (const compte of this.comptes.values()) {
      if (compte.salons.includes(code)) {
        return compte;
      }
    }
    return null;
  }
  
  supprimer(pseudo, motDePasse) {
    const compte = this.connecter(pseudo, motDePasse);
    this.comptes.delete(compte.pseudo.toLowerCase());
    this.sauvegarder();
  }
}

module.exports = Comptes;
