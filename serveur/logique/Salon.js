const Participant = require("./Participant");
const Message = require("./Message");
const { choisirHote } = require("./hote");
const Lecture = require("./Lecture");
const Historique = require("./Historique");

const MAX_MESSAGES = 50;

class Salon {
  constructor(code, playlist = null) {
    this.code = code;
    this.participants = new Map(); // clé : id du socket, valeur : Participant
    this.messages = [];
    this.lecture = new Lecture();
    this.playlist = playlist;
    this.motDePasse = null;
    // F10 : identifiant du socket de l'hôte, null tant que le salon est vide.
    this.hote = null;
    // F9 : historique des vidéos regardées dans ce salon.
    this.historique = new Historique();
  }

  ajouterParticipant(id, pseudo) {
    if (this.participants.has(id)) {
      throw new Error("Ce participant est déjà dans le salon");
    }
    const participant = new Participant(id, pseudo);
    participant.pseudo = this.pseudoLibre(participant.pseudo);
    this.participants.set(id, participant);
    // F10 : l'hôte est mis à jour quand quelqu'un entre (le premier devient hôte).
    this.hote = choisirHote(this.participants, this.hote);
    return participant;
  }

  pseudoPris(pseudo) {
    for (const p of this.participants.values()) {
      if (p.pseudo === pseudo) {
        return true;
      }
    }
    return false;
  }

  pseudoLibre(pseudo) {
    if (!this.pseudoPris(pseudo)) {
      return pseudo;
    }
    let numero = 2;
    while (this.pseudoPris(pseudo + "_" + numero)) {
      numero++;
    }
    return pseudo + "_" + numero;
  }

  retirerParticipant(id) {
    const participant = this.participants.get(id);
    if (participant === undefined) {
      return null;
    }
    this.participants.delete(id);
    // F10 : si l'hôte part, le plus ancien participant restant devient hôte.
    this.hote = choisirHote(this.participants, this.hote);
    return participant;
  }

  estVide() {
    return this.participants.size === 0;
  }

  proteger(motDePasse) {
    const mdp = String(motDePasse);
    if (mdp.length < 4 || mdp.length > 30) {
      throw new Error("Le mot de passe doit faire entre 4 et 30 caractères");
    }
    this.motDePasse = mdp;
  }

  estProtege() {
    return this.motDePasse !== null;
  }

  motDePasseCorrect(motDePasse) {
    if (!this.estProtege()) {
      return true;
    }
    return motDePasse === this.motDePasse;
  }

  ajouterMessage(id, texte) {
    const participant = this.participants.get(id);
    if (participant === undefined) {
      throw new Error("Il faut être dans le salon pour envoyer un message");
    }
    const message = new Message(participant.pseudo, texte);
    this.messages.push(message);
    if (this.messages.length > MAX_MESSAGES) {
      this.messages.shift();
    }
    return message;
  }

  listeParticipants() {
    const liste = [];
    for (const p of this.participants.values()) {
      liste.push(p.versObjet());
    }
    return liste;
  }

  etatComplet() {
    return {
      code: this.code,
      protege: this.estProtege(),
      // F10 : identifiant de l'hôte, pour que le front puisse l'afficher.
      hote: this.hote,
      participants: this.listeParticipants(),
      messages: this.messages.map((m) => m.versObjet()),
      lecture: this.lecture.etat(),
      playlist: this.playlist ? this.playlist.liste() : [],
      // F9 : vidéos déjà regardées dans ce salon, de la plus ancienne à la plus récente.
      historique: this.historique.liste(),
    };
  }
}

module.exports = Salon;
