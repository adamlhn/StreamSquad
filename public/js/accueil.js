// Page d'accueil : créer ou rejoindre un salon (lot C)
const connexion = new Connexion();
const pageSalon = new PageSalon(connexion);

const pageAccueil = document.getElementById("page-accueil");
const formulaireCreer = document.getElementById("form-creer");
const formulaireRejoindre = document.getElementById("form-rejoindre");
const champCode = document.getElementById("code-salon");
const messageErreur = document.getElementById("message-erreur");

function afficherErreur(message) {
  messageErreur.textContent = message;
}

function pseudoValide(pseudo) {
  if (pseudo.length < 2 || pseudo.length > 20) {
    afficherErreur("Le pseudo doit contenir entre 2 et 20 caractères.");
    return false;
  }
  return true;
}

// lien partagé (?code=ABC234) : on pré-remplit le code
const codeDansLien = new URLSearchParams(location.search).get("code");
if (codeDansLien !== null) {
  champCode.value = codeDansLien.toUpperCase();
  document.getElementById("pseudo-rejoindre").focus();
}

// le code s'écrit toujours en majuscules
champCode.addEventListener("input", () => {
  champCode.value = champCode.value.toUpperCase();
});

formulaireCreer.addEventListener("submit", (event) => {
  event.preventDefault();
  afficherErreur("");

  const pseudo = document.getElementById("pseudo-creer").value.trim();
  if (pseudoValide(pseudo)) {
    connexion.creerSalon(pseudo);
  }
});

formulaireRejoindre.addEventListener("submit", (event) => {
  event.preventDefault();
  afficherErreur("");

  const pseudo = document.getElementById("pseudo-rejoindre").value.trim();
  const code = champCode.value.trim().toUpperCase();

  if (!pseudoValide(pseudo)) {
    return;
  }
  // 6 caractères, sans O 0 I 1 (RG1)
  if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) {
    afficherErreur("Le code du salon est invalide.");
    return;
  }

  connexion.rejoindreSalon(code, pseudo);
});

// le serveur a accepté : on passe de l'accueil au salon
connexion.ecouter("salon:rejoint", (etat) => {
  afficherErreur("");
  enReconnexion = false;
  retenirSalon(etat.code, etat.moi.pseudo);
  pageAccueil.hidden = true;
  pageSalon.ouvrir(etat);
});

connexion.ecouter("erreur", (erreur) => {
  const texte = erreur.message || "Une erreur est survenue.";
    // le salon n'existe plus quand on revient : retour à l'accueil
  if (enReconnexion) {
    enReconnexion = false;
    oublierSalon();
    pageSalon.page.hidden = true;
    pageAccueil.hidden = false;
    history.replaceState(null, "", "/");
  }
  if (pageAccueil.hidden) {
    notifier(texte, true); // dans le salon
  } else {
    afficherErreur(texte); // sur l'accueil
  }
});
// l'hôte nous a exclu : retour à l'accueil, sans reconnexion automatique (F10)
connexion.ecouter("salon:exclu", () => {
  oublierSalon();
  pageSalon.fermer();
  pageAccueil.hidden = false;
  afficherErreur("Vous avez été exclu du salon par l'hôte.");
});
// bouton "Quitter" : retour à l'accueil
document.getElementById("bouton-quitter").addEventListener("click", () => {
  oublierSalon();
  pageSalon.fermer();
  pageAccueil.hidden = false;
});

// appelée automatiquement par l'API YouTube quand elle est chargée
function onYouTubeIframeAPIReady() {
  pageSalon.creerLecteur();
}

// ---------- Reconnexion après une coupure ----------

let enReconnexion = false;

// on retient le salon et le pseudo dans l'onglet (effacé quand l'onglet est fermé)
function retenirSalon(code, pseudo) {
  sessionStorage.setItem("salon", JSON.stringify({ code: code, pseudo: pseudo }));
}

function oublierSalon() {
  sessionStorage.removeItem("salon");
}

function salonRetenu() {
  const texte = sessionStorage.getItem("salon");
  if (texte === null) {
    return null;
  }
  return JSON.parse(texte);
}

// "connect" arrive à la 1re connexion, puis après chaque coupure
connexion.ecouter("connect", () => {
  const salon = salonRetenu();
  const codeDansAdresse = new URLSearchParams(location.search).get("code");
  // on revient dans le salon seulement si l'adresse est encore celle du salon
  if (salon !== null && salon.code === codeDansAdresse) {
    enReconnexion = true;
    connexion.rejoindreSalon(salon.code, salon.pseudo);
  }
});

// la connexion a coupé pendant qu'on était dans un salon
connexion.ecouter("disconnect", () => {
  if (pageAccueil.hidden) {
    notifier("Connexion perdue, reconnexion en cours...", true);
  }
});
