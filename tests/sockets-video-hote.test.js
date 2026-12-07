// Tests de F10 branchée sur la vidéo : seul l'hôte contrôle la lecture.
const test = require("node:test");
const assert = require("node:assert");
const Serveur = require("../serveur/logique/Serveur");
const brancherSalon = require("../serveur/sockets/salon");
const brancherVideo = require("../serveur/sockets/video");

// Faux io et faux socket : pas de réseau, on note juste ce qui est envoyé.
function preparer() {
  const envois = [];
  const io = {
    to(code) {
      return {
        emit(evenement, donnees) {
          envois.push({ code: code, evenement: evenement, donnees: donnees });
        },
      };
    },
  };
  const serveur = new Serveur(() => {}, 1000);

  function fauxSocket(id) {
    const socket = {
      id: id,
      data: {},
      recus: [],
      ecouteurs: {},
      on(evenement, fonction) {
        this.ecouteurs[evenement] = fonction;
      },
      emit(evenement, donnees) {
        this.recus.push({ evenement: evenement, donnees: donnees });
      },
      join() {},
      leave() {},
      envoyer(evenement, donnees) {
        this.ecouteurs[evenement](donnees);
      },
      dernier() {
        return this.recus[this.recus.length - 1];
      },
    };
    brancherSalon(io, socket, serveur);
    brancherVideo(io, socket, serveur);
    return socket;
  }
  return { io, envois, serveur, fauxSocket };
}

test("un participant qui n'est pas l'hôte ne peut pas lancer la lecture", () => {
  const { envois, fauxSocket } = preparer();
  // "a" crée le salon : il est l'hôte.
  const a = fauxSocket("a");
  a.envoyer("salon:creer", { pseudo: "Alice" });
  const code = a.dernier().donnees.code;
  // "b" rejoint ensuite : il n'est pas l'hôte.
  const b = fauxSocket("b");
  b.envoyer("salon:rejoindre", { code: code, pseudo: "Bob" });
  const avant = envois.length;
  // "b" essaie de lancer la lecture.
  b.envoyer("video:play", { position: 10 });
  // Rien n'est diffusé au salon, et "b" reçoit une erreur.
  assert.strictEqual(envois.length, avant);
  assert.strictEqual(b.dernier().evenement, "erreur");
});