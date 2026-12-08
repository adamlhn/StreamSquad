const test = require("node:test");
const assert = require("node:assert");
const Salon = require("../serveur/logique/Salon");
const Playlist = require("../serveur/logique/Playlist");
const Serveur = require("../serveur/logique/Serveur");
const brancherSalon = require("../serveur/sockets/salon");
const brancherPlaylist = require("../serveur/sockets/playlist");
const brancherVote = require("../serveur/sockets/vote");

const VIDEO_A = "aaaaaaaaaaa";
const VIDEO_B = "bbbbbbbbbbb";
const VIDEO_C = "ccccccccccc";

function preparerSalon() {
  const salon = new Salon("ABC234", new Playlist());
  salon.ajouterParticipant("socket-1", "Sophiane");
  salon.ajouterParticipant("socket-2", "Adam");
  salon.ajouterParticipant("socket-3", "Racha");
  salon.playlist.ajouter("https://www.youtube.com/watch?v=" + VIDEO_A);
  salon.playlist.ajouter("https://www.youtube.com/watch?v=" + VIDEO_B);
  salon.playlist.ajouter("https://www.youtube.com/watch?v=" + VIDEO_C);
  return salon;
}

test("sans vote, il n'y a pas de vidéo gagnante", () => {
  const salon = preparerSalon();
  assert.strictEqual(salon.videoGagnante(), null);
});

test("les votes sont comptés pour chaque vidéo de la playlist", () => {
  const salon = preparerSalon();
  salon.voter("socket-1", VIDEO_C);
  salon.voter("socket-2", VIDEO_C);
  salon.voter("socket-3", VIDEO_B);
  assert.deepStrictEqual(salon.listeVotes(), [
    { idVideo: VIDEO_A, votes: 0 },
    { idVideo: VIDEO_B, votes: 1 },
    { idVideo: VIDEO_C, votes: 2 },
  ]);
});

test("un participant n'a qu'un vote : revoter remplace son vote", () => {
  const salon = preparerSalon();
  salon.voter("socket-1", VIDEO_B);
  salon.voter("socket-1", VIDEO_C);
  assert.strictEqual(salon.nombreDeVotes(VIDEO_B), 0);
  assert.strictEqual(salon.nombreDeVotes(VIDEO_C), 1);
});

test("voter pour une vidéo absente de la playlist est refusé", () => {
  const salon = preparerSalon();
  assert.throws(() => salon.voter("socket-1", "zzzzzzzzzzz"));
});

test("voter sans être dans le salon est refusé", () => {
  const salon = preparerSalon();
  assert.throws(() => salon.voter("socket-inconnu", VIDEO_A));
});

test("la vidéo la plus votée gagne", () => {
  const salon = preparerSalon();
  salon.voter("socket-1", VIDEO_C);
  salon.voter("socket-2", VIDEO_C);
  salon.voter("socket-3", VIDEO_B);
  assert.strictEqual(salon.videoGagnante(), VIDEO_C);
});

test("en cas d'égalité, la première de la playlist gagne", () => {
  const salon = preparerSalon();
  salon.voter("socket-1", VIDEO_C);
  salon.voter("socket-2", VIDEO_B);
  assert.strictEqual(salon.videoGagnante(), VIDEO_B);
});

test("appliquer les votes met la gagnante en tête et remet les votes à zéro", () => {
  const salon = preparerSalon();
  salon.voter("socket-1", VIDEO_C);
  salon.appliquerVotes();
  assert.deepStrictEqual(salon.playlist.liste(), [VIDEO_C, VIDEO_A, VIDEO_B]);
  assert.strictEqual(salon.nombreDeVotes(VIDEO_C), 0);
});

test("quand un participant part, son vote est retiré", () => {
  const salon = preparerSalon();
  salon.voter("socket-1", VIDEO_B);
  salon.retirerParticipant("socket-1");
  assert.strictEqual(salon.nombreDeVotes(VIDEO_B), 0);
});

test("l'état complet contient les votes", () => {
  const salon = preparerSalon();
  salon.voter("socket-1", VIDEO_A);
  assert.deepStrictEqual(salon.etatComplet().votes[0], { idVideo: VIDEO_A, votes: 1 });
});

function preparerSockets() {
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
    brancherPlaylist(io, socket, serveur);
    brancherVote(io, socket, serveur);
    return socket;
  }

  function dernierEnvoi(evenement) {
    for (let i = envois.length - 1; i >= 0; i--) {
      if (envois[i].evenement === evenement) {
        return envois[i];
      }
    }
    return null;
  }

  return { serveur, fauxSocket, dernierEnvoi };
}

test("playlist:voter diffuse les votes à tout le salon", () => {
  const { serveur, fauxSocket, dernierEnvoi } = preparerSockets();
  const a = fauxSocket("a");
  a.envoyer("salon:creer", { pseudo: "Alice" });
  const code = a.dernier().donnees.code;
  a.envoyer("playlist:ajouter", { url: "https://www.youtube.com/watch?v=" + VIDEO_A });
  a.envoyer("playlist:voter", { idVideo: VIDEO_A });
  const envoi = dernierEnvoi("playlist:votes");
  assert.strictEqual(envoi.code, code);
  assert.deepStrictEqual(envoi.donnees, [{ idVideo: VIDEO_A, votes: 1 }]);
  assert.strictEqual(serveur.trouverSalon(code).nombreDeVotes(VIDEO_A), 1);
});

test("playlist:voter hors salon renvoie une erreur", () => {
  const { fauxSocket } = preparerSockets();
  const a = fauxSocket("a");
  a.envoyer("playlist:voter", { idVideo: VIDEO_A });
  assert.strictEqual(a.dernier().evenement, "erreur");
});

test("à la fin de la vidéo, la plus votée démarre", () => {
  const { serveur, fauxSocket, dernierEnvoi } = preparerSockets();
  const a = fauxSocket("a");
  a.envoyer("salon:creer", { pseudo: "Alice" });
  const salon = serveur.trouverSalon(a.dernier().donnees.code);
  salon.lecture.charger("xxxxxxxxxxx");
  a.envoyer("playlist:ajouter", { url: "https://www.youtube.com/watch?v=" + VIDEO_A });
  a.envoyer("playlist:ajouter", { url: "https://www.youtube.com/watch?v=" + VIDEO_B });
  a.envoyer("playlist:voter", { idVideo: VIDEO_B });
  a.envoyer("video:fin", { idVideo: "xxxxxxxxxxx" });
  assert.strictEqual(salon.lecture.idVideo, VIDEO_B);
  assert.deepStrictEqual(salon.playlist.liste(), [VIDEO_A]);
  assert.deepStrictEqual(dernierEnvoi("playlist:votes").donnees, [{ idVideo: VIDEO_A, votes: 0 }]);
});
