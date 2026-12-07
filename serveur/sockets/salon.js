const { estHote } = require("../logique/hote");

function brancherSalon(io, socket, serveur, comptes = null) {
  // F10 : prévient tout le salon de l'identifiant de l'hôte.
  function annoncerHote(salon) {
    io.to(salon.code).emit("salon:hote", { hote: salon.hote });
  }

  function entrer(salon, pseudo) {
    const participant = salon.ajouterParticipant(socket.id, pseudo);
    serveur.annulerFermeture(salon.code);
    socket.join(salon.code);
    socket.data.code = salon.code;
    const etat = salon.etatComplet();
    etat.moi = participant.versObjet();
    socket.emit("salon:rejoint", etat);
    io.to(salon.code).emit("participants:liste", salon.listeParticipants());
    annoncerHote(salon);
  }

  function sortir() {
    const code = socket.data.code;
    if (code === undefined) {
      return;
    }
    socket.data.code = undefined;
    socket.leave(code);
    const salon = serveur.trouverSalon(code);
    if (salon === null) {
      return;
    }
    salon.retirerParticipant(socket.id);
    if (salon.estVide()) {
      serveur.planifierFermeture(code);
    } else {
      io.to(code).emit("participants:liste", salon.listeParticipants());
      annoncerHote(salon);
    }
  }

  socket.on("salon:creer", (donnees) => {
    sortir();
    const salon = serveur.creerSalon();
    try {
      if (donnees.motDePasse) {
        salon.proteger(donnees.motDePasse);
      }
      entrer(salon, donnees.pseudo);
      const compte = socket.data.compte;
      if (compte !== undefined) {
        compte.ajouterSalon(salon.code);
        comptes.sauvegarder();
        socket.emit("compte:connecte", { pseudo: compte.pseudo, salons: compte.salons });
      }
    } catch (e) {
      serveur.fermerSalon(salon.code);
      socket.emit("erreur", { message: e.message });
    }
  });

  socket.on("salon:rejoindre", (donnees) => {
    try {
      const salon = serveur.trouverSalon(donnees.code);
      if (salon === null) {
        throw new Error("Ce salon n'existe pas");
      }
      if (!salon.motDePasseCorrect(donnees.motDePasse)) {
        throw new Error("Mot de passe incorrect");
      }
      if (socket.data.code !== salon.code) {
        sortir();
      }
      entrer(salon, donnees.pseudo);
    } catch (e) {
      socket.emit("erreur", { message: e.message });
    }
  });

  socket.on("salon:rouvrir", (donnees) => {
    try {
      const compte = socket.data.compte;
      if (compte === undefined) {
        throw new Error("Il faut être connecté à un compte");
      }
      const code = String(donnees.code).trim().toUpperCase();
      if (!compte.salons.includes(code)) {
        throw new Error("Ce salon n'est pas à toi");
      }
      let salon = serveur.trouverSalon(code);
      if (salon === null) {
        salon = serveur.creerSalon(code);
        // F9 : on remet dans le salon l'historique gardé dans le compte.
        for (const idVideo of compte.historiqueDe(code)) {
          salon.historique.ajouter(idVideo);
        }
      }
      if (socket.data.code !== salon.code) {
        sortir();
      }
      entrer(salon, compte.pseudo);
    } catch (e) {
      socket.emit("erreur", { message: e.message });
    }
  });
  // F10 : l'hôte peut exclure un participant du salon.
  socket.on("salon:exclure", (donnees) => {
    const salon = serveur.trouverSalon(socket.data.code);
    if (salon === null) {
      return;
    }
    if (!estHote(socket.id, salon.hote)) {
      socket.emit("erreur", {
        code: "PAS_HOTE",
        message: "Seul l'hôte peut exclure un participant",
      });
      return;
    }
    const id = donnees === undefined ? undefined : donnees.id;
    // L'hôte ne peut pas s'exclure lui-même, et le participant doit exister.
    if (id === socket.id || !salon.participants.has(id)) {
      return;
    }
    salon.retirerParticipant(id);
    // Le participant exclu reçoit l'ordre de sortie.
    io.to(id).emit("salon:exclu", { code: salon.code });
    // Il quitte aussi la room Socket.io (seulement avec un vrai serveur).
    const cible = io.sockets && io.sockets.sockets.get(id);
    if (cible) {
      cible.leave(salon.code);
      cible.data.code = undefined;
    }
    io.to(salon.code).emit("participants:liste", salon.listeParticipants());
    annoncerHote(salon);
  });

  socket.on("salon:quitter", () => {
    sortir();
  });

  socket.on("disconnect", () => {
    sortir();
  });
}

module.exports = brancherSalon;
