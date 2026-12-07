function brancherCompte(io, socket, comptes) {
  function connecte(compte) {
    socket.data.compte = compte;
    socket.emit("compte:connecte", { pseudo: compte.pseudo, salons: compte.salons });
  }

  socket.on("compte:creer", (donnees) => {
    try {
      connecte(comptes.creer(donnees.pseudo, donnees.motDePasse));
    } catch (e) {
      socket.emit("erreur", { message: e.message });
    }
  });

  socket.on("compte:connexion", (donnees) => {
    try {
      connecte(comptes.connecter(donnees.pseudo, donnees.motDePasse));
    } catch (e) {
      socket.emit("erreur", { message: e.message });
    }
  });

  socket.on("compte:deconnexion", () => {
    socket.data.compte = undefined;
    socket.emit("compte:deconnecte");
  });

  socket.on("compte:supprimer", (donnees) => {
    try {
      const compte = socket.data.compte;
      if (compte === undefined) {
        throw new Error("Il faut être connecté à un compte");
      }
      comptes.supprimer(compte.pseudo, donnees.motDePasse);
      socket.data.compte = undefined;
      socket.emit("compte:supprime");
    } catch (e) {
      socket.emit("erreur", { message: e.message });
    }
  });
}

module.exports = brancherCompte;
