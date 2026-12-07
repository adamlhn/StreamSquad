// F10 : choix de l'hôte du salon.
// L'hôte est le plus ancien participant, c'est-à-dire le premier de la Map.
function choisirHote(participants) {
  // keys() donne les identifiants dans l'ordre d'arrivée.
  for (const id of participants.keys()) {
    return id;
  }
  // Salon vide : il n'y a pas d'hôte.
  return null;
}

module.exports = { choisirHote };