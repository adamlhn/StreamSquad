// F9 : historique des vidéos regardées dans un salon.
class Historique {
  constructor() {
    // Identifiants des vidéos, de la plus ancienne à la plus récente.
    this.videos = [];
  }

  // Renvoie une copie : on ne peut pas modifier l'historique de l'extérieur.
  liste() {
    return [...this.videos];
  }
}

module.exports = Historique;