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

test("l'hôte peut exclure un participant, un autre participant ne le peut pas", () => {
  const { envois, serveur, fauxSocket } = preparer();
  const a = fauxSocket("a");
  a.envoyer("salon:creer", { pseudo: "Alice" });
  const code = a.dernier().donnees.code;
  const b = fauxSocket("b");
  b.envoyer("salon:rejoindre", { code: code, pseudo: "Bob" });
  const c = fauxSocket("c");
  c.envoyer("salon:rejoindre", { code: code, pseudo: "Chloe" });
  // Bob n'est pas l'hôte : il ne peut pas exclure Chloe.
  b.envoyer("salon:exclure", { id: "c" });
  assert.strictEqual(b.dernier().evenement, "erreur");
  // Alice est l'hôte : elle peut exclure Chloe.
  a.envoyer("salon:exclure", { id: "c" });
  // Chloe reçoit l'ordre de sortie et n'est plus dans le salon.
  const sortie = envois.find((e) => e.code === "c" && e.evenement === "salon:exclu");
  assert.notStrictEqual(sortie, undefined);
  assert.strictEqual(serveur.trouverSalon(code).participants.has("c"), false);
});

test("quand l'hôte quitte le salon, le nouvel hôte est annoncé à tout le salon", () => {
  const { envois, fauxSocket } = preparer();
  const a = fauxSocket("a");
  a.envoyer("salon:creer", { pseudo: "Alice" });
  const code = a.dernier().donnees.code;
  const b = fauxSocket("b");
  b.envoyer("salon:rejoindre", { code: code, pseudo: "Bob" });
  // Alice, l'hôte, quitte le salon.
  a.envoyer("salon:quitter");
  // Le salon est prévenu que Bob est le nouvel hôte.
  const annonce = envois.filter((e) => e.evenement === "salon:hote").pop();
  assert.notStrictEqual(annonce, undefined);
  assert.deepStrictEqual(annonce.donnees, { hote: "b" });
});

// F15 : le salon est prévenu quand l'hôte met pause ou relance la vidéo.
test("F15 : mettre pause puis relancer est annoncé au salon avec le pseudo", () => {
  const { envois, fauxSocket } = preparer();
  const a = fauxSocket("a");
  a.envoyer("salon:creer", { pseudo: "Alice" });
  const code = a.dernier().donnees.code;
  a.envoyer("video:charger", { url: "https://youtu.be/dQw4w9WgXcQ" });
  a.envoyer("video:play", { position: 0 });
  a.envoyer("video:pause", { position: 5 });
  const actions = envois.filter((e) => e.code === code && e.evenement === "video:action");
  assert.deepStrictEqual(
    actions.map((e) => e.donnees),
    [
      { pseudo: "Alice", action: "charger" },
      { pseudo: "Alice", action: "play" },
      { pseudo: "Alice", action: "pause" },
    ],
  );
});

test("F15 : une deuxième pause de suite n'est pas annoncée deux fois", () => {
  const { envois, fauxSocket } = preparer();
  const a = fauxSocket("a");
  a.envoyer("salon:creer", { pseudo: "Alice" });
  a.envoyer("video:charger", { url: "https://youtu.be/dQw4w9WgXcQ" });
  a.envoyer("video:play", { position: 0 });
  a.envoyer("video:pause", { position: 5 });
  a.envoyer("video:pause", { position: 5 });
  const pauses = envois.filter(
    (e) => e.evenement === "video:action" && e.donnees.action === "pause",
  );
  assert.strictEqual(pauses.length, 1);
});