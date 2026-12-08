function brancherVote(io, socket, serveur) {
  socket.on("playlist:voter", (donnees) => {
    try {
      const salon = serveur.trouverSalon(socket.data.code);
      if (salon === null) {
        throw new Error("Il faut être dans un salon pour voter");
      }
      salon.voter(socket.id, donnees.idVideo);
      io.to(salon.code).emit("playlist:votes", salon.listeVotes());
    } catch (e) {
      socket.emit("erreur", { message: e.message });
    }
  });
}

module.exports = brancherVote;
