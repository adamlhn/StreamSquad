const blocDeconnecte = document.getElementById("compte-deconnecte");
const blocConnecte = document.getElementById("compte-connecte");
const champPseudoCompte = document.getElementById("pseudo-compte");
const champMdpCompte = document.getElementById("mdp-compte");
const listeMesSalons = document.getElementById("liste-mes-salons");

function lireIdentifiants() {
  afficherErreur("");
  const pseudo = champPseudoCompte.value.trim();
  const motDePasse = champMdpCompte.value;
  if (pseudo.length < 2 || pseudo.length > 20) {
    afficherErreur("Le pseudo doit contenir entre 2 et 20 caractères.");
    return null;
  }
  if (motDePasse.length < 6) {
    afficherErreur("Le mot de passe doit contenir au moins 6 caractères.");
    return null;
  }
  return { pseudo: pseudo, motDePasse: motDePasse };
}

document.getElementById("form-compte").addEventListener("submit", (event) => {
  event.preventDefault();
  const identifiants = lireIdentifiants();
  if (identifiants !== null) {
    connexion.envoyer("compte:connexion", identifiants);
  }
});

document.getElementById("bouton-inscription").addEventListener("click", () => {
  const identifiants = lireIdentifiants();
  if (identifiants !== null) {
    connexion.envoyer("compte:creer", identifiants);
  }
});

connexion.ecouter("compte:connecte", (compte) => {
  champMdpCompte.value = "";
  blocDeconnecte.hidden = true;
  blocConnecte.hidden = false;
  document.getElementById("pseudo-connecte").textContent = compte.pseudo;

  document.getElementById("pseudo-creer").value = compte.pseudo;
  document.getElementById("pseudo-rejoindre").value = compte.pseudo;

  listeMesSalons.innerHTML = "";
  for (const code of compte.salons) {
    const ligne = document.createElement("li");
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "bouton-petit";
    bouton.textContent = "Rouvrir " + code;
    bouton.addEventListener("click", () => {
      afficherErreur("");
      connexion.envoyer("salon:rouvrir", { code: code });
    });
    ligne.appendChild(bouton);
    listeMesSalons.appendChild(ligne);
  }
  document.getElementById("aucun-salon").hidden = compte.salons.length > 0;
});

function afficherDeconnecte() {
  blocConnecte.hidden = true;
  blocDeconnecte.hidden = false;
  listeMesSalons.innerHTML = "";
}

document.getElementById("bouton-deconnexion").addEventListener("click", () => {
  connexion.envoyer("compte:deconnexion");
});

connexion.ecouter("compte:deconnecte", afficherDeconnecte);

document.getElementById("form-supprimer").addEventListener("submit", (event) => {
  event.preventDefault();
  afficherErreur("");
  const champ = document.getElementById("mdp-supprimer");
  connexion.envoyer("compte:supprimer", { motDePasse: champ.value });
  champ.value = "";
});

connexion.ecouter("compte:supprime", () => {
  afficherDeconnecte();
  afficherErreur("Votre compte a été supprimé.");
});
