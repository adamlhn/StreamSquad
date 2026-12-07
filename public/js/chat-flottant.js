// Chat en volet flottant (F11)
const boutonChatFlottant = document.getElementById("bouton-chat-flottant");

// met le chat par-dessus la vidéo (flottant) ou à côté (ancré)
function appliquerChatFlottant(flottant) {
  if (flottant) {
    document.body.classList.add("chat-flottant");
    boutonChatFlottant.textContent = "Chat ancré";
  } else {
    document.body.classList.remove("chat-flottant");
    boutonChatFlottant.textContent = "Chat flottant";
  }
}

// on reprend le choix de la dernière fois (flottant par défaut)
let chatFlottant = localStorage.getItem("chatFlottant") !== "non";
appliquerChatFlottant(chatFlottant);

// au clic : on passe à l'autre affichage et on le retient
boutonChatFlottant.addEventListener("click", () => {
  chatFlottant = !chatFlottant;
  if (chatFlottant) {
    localStorage.setItem("chatFlottant", "oui");
  } else {
    localStorage.setItem("chatFlottant", "non");
  }
  appliquerChatFlottant(chatFlottant);
});