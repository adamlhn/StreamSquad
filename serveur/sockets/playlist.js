const gererFinDeVideo = require("../logique/finDeVideo");

function brancherPlaylist(io, socket, serveur, comptes = null) {  
  // le salon où se trouve ce socket (null s'il n'est dans aucun salon)
  function salonCourant() {
    const code = socket.data.code;
    if (code === undefined) {
      return null;
    }
    return serveur.trouverSalon(code);
  }

  // un participant ajoute une vidéo à la playlist
  socket.on("playlist:ajouter", (donnees) => {
    const salon = salonCourant();
    if (salon === null) {
      socket.emit("erreur", { message: "Il faut être dans un salon" });
      return;
    }
    const id = salon.playlist.ajouter(donnees && donnees.url);
    if (id === null) {
      socket.emit("erreur", { message: "Lien YouTube invalide" });
      return;
    }
    io.to(salon.code).emit("playlist:liste", salon.playlist.liste());
  });

  // une vidéo est terminée : on lance la suivante ou on arrête
  socket.on("video:fin", (donnees) => {
    const salon = salonCourant();
    if (salon === null) {
      return;
    }
    if (salon.lecture.idVideo === (donnees && donnees.idVideo)) {
      salon.appliquerVotes();
    }
    const resultat = gererFinDeVideo(salon.lecture, salon.playlist, donnees && donnees.idVideo);
    if (resultat.action === "ignoree") {
      return;
    }
    // F9 : la vidéo terminée est ajoutée à l'historique du salon, puis envoyée à tous.
    salon.historique.ajouter(donnees.idVideo);
    // F9 : la vidéo est aussi gardée dans l'historique du compte qui possède le salon.
    const proprietaire = comptes === null ? null : comptes.proprietaire(salon.code);
    if (proprietaire !== null) {
      proprietaire.ajouterVideo(salon.code, donnees.idVideo);
      comptes.sauvegarder();
    }
    io.to(salon.code).emit("historique:liste", salon.historique.liste());
    io.to(salon.code).emit("video:etat", salon.lecture.etat());
    io.to(salon.code).emit("playlist:liste", salon.playlist.liste());
    io.to(salon.code).emit("playlist:votes", salon.listeVotes());
  });
}

module.exports = brancherPlaylist;