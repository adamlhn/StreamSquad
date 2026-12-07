// F10 : choix de l'hôte du salon.
// Si l'hôte actuel est encore dans le salon, il le reste.
// Sinon, l'hôte est le plus ancien participant, c'est-à-dire le premier de la Map.
function choisirHote(participants, hoteActuel = null) {
  // L'hôte actuel est toujours là : on ne change rien.
  if (hoteActuel !== null && participants.has(hoteActuel)) {
    return hoteActuel;
  }
  // keys() donne les identifiants dans l'ordre d'arrivée.
  for (const id of participants.keys()) {
    return id;
  }
  // Salon vide : il n'y a pas d'hôte.
  return null;
}

// F10 : seul l'hôte peut contrôler la vidéo.
// Renvoie true si le participant "id" est l'hôte du salon.
function estHote(id, hote) {
  return id === hote;
}

module.exports = { choisirHote, estHote };