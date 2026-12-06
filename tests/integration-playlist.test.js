const test = require("node:test");
const assert = require("node:assert");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { io } = require("socket.io-client");

// Test d'intégration : on lance le VRAI serveur (serveur/index.js)
// et on s'y connecte avec de VRAIS clients Socket.io, comme deux navigateurs.
const PORT = 3457;
const ADRESSE = "http://localhost:" + PORT;
const VIDEO_1 = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const VIDEO_2 = "https://www.youtube.com/watch?v=jNQXAC9IVRw";
const ID_1 = "dQw4w9WgXcQ";
const ID_2 = "jNQXAC9IVRw";

let processus;
const clients = [];

// Lance le serveur et attend qu'il dise qu'il est prêt
function demarrerServeur() {
  return new Promise((resolve, reject) => {
    processus = spawn(process.execPath, [path.join(__dirname, "..", "serveur", "index.js")], {
      env: { ...process.env, PORT: String(PORT) },
    });
    processus.stdout.on("data", (texte) => {
      if (texte.toString().includes("StreamSquad")) {
        resolve();
      }
    });
    processus.on("error", reject);
  });
}

// Se connecte comme un navigateur
function connecter() {
  return new Promise((resolve, reject) => {
    const socket = io(ADRESSE, { forceNew: true });
    clients.push(socket);
    socket.on("connect", () => resolve(socket));
    socket.on("connect_error", reject);
  });
}

// Attend le prochain message d'un certain type (dont la donnée vérifie la condition)
function attendre(socket, evenement, condition) {
  return new Promise((resolve, reject) => {
    const delai = setTimeout(() => {
      reject(new Error("Pas reçu : " + evenement));
    }, 3000);
    function recu(donnees) {
      if (condition === undefined || condition(donnees)) {
        clearTimeout(delai);
        socket.off(evenement, recu);
        resolve(donnees);
      }
    }
    socket.on(evenement, recu);
  });
}

// Deux participants dans le même salon, avec la vidéo 1 chargée
async function preparerSalon() {
  const a = await connecter();
  const b = await connecter();
  const creation = attendre(a, "salon:rejoint");
  a.emit("salon:creer", { pseudo: "Alice" });
  const salon = await creation;
  const arrivee = attendre(b, "salon:rejoint");
  b.emit("salon:rejoindre", { code: salon.code, pseudo: "Bob" });
  await arrivee;
  const chargee = attendre(b, "video:etat", (etat) => etat.idVideo === ID_1);
  a.emit("video:charger", { url: VIDEO_1 });
  await chargee;
  return { a: a, b: b };
}

test.before(async () => {
  await demarrerServeur();
});

test.after(() => {
  clients.forEach((socket) => socket.close());
  processus.kill();
});

test("une vidéo ajoutée par un participant apparaît dans la playlist des deux", async () => {
  const { a, b } = await preparerSalon();
  const pourA = attendre(a, "playlist:liste");
  const pourB = attendre(b, "playlist:liste");
  a.emit("playlist:ajouter", { url: VIDEO_2 });
  assert.deepStrictEqual(await pourA, [ID_2]);
  assert.deepStrictEqual(await pourB, [ID_2]);
});

test("à la fin d'une vidéo, la suivante démarre pour les deux participants", async () => {
  const { a, b } = await preparerSalon();
  const listeRecue = attendre(b, "playlist:liste");
  a.emit("playlist:ajouter", { url: VIDEO_2 });
  await listeRecue;
  const etatA = attendre(a, "video:etat", (etat) => etat.idVideo === ID_2);
  const etatB = attendre(b, "video:etat", (etat) => etat.idVideo === ID_2);
  a.emit("video:fin", { idVideo: ID_1 });
  assert.strictEqual((await etatA).enLecture, true);
  assert.strictEqual((await etatB).enLecture, true);
});

test("quand la playlist est vide, la fin de la vidéo arrête la lecture pour tous", async () => {
  const { a, b } = await preparerSalon();
  const etatA = attendre(a, "video:etat", (etat) => etat.idVideo === null);
  const etatB = attendre(b, "video:etat", (etat) => etat.idVideo === null);
  a.emit("video:fin", { idVideo: ID_1 });
  assert.strictEqual((await etatA).enLecture, false);
  assert.strictEqual((await etatB).enLecture, false);
});

test("un lien invalide renvoie une erreur seulement à celui qui l'a envoyé", async () => {
  const { a, b } = await preparerSalon();
  const erreurA = attendre(a, "erreur");
  let b_a_recu_erreur = false;
  b.on("erreur", () => {
    b_a_recu_erreur = true;
  });
  a.emit("playlist:ajouter", { url: "bonjour" });
  assert.strictEqual((await erreurA).message, "Lien YouTube invalide");
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.strictEqual(b_a_recu_erreur, false);
});

test("un message du chat est reçu par les deux participants avec le pseudo", async () => {
  const { a, b } = await preparerSalon();
  const pourA = attendre(a, "chat:message");
  const pourB = attendre(b, "chat:message");
  a.emit("chat:envoyer", { texte: "salut" });
  assert.strictEqual((await pourA).texte, "salut");
  const messageB = await pourB;
  assert.strictEqual(messageB.texte, "salut");
  assert.strictEqual(messageB.pseudo, "Alice");
});

test("le chat et la playlist marchent ensemble dans le même salon", async () => {
  const { a, b } = await preparerSalon();
  const messageRecu = attendre(b, "chat:message");
  a.emit("chat:envoyer", { texte: "j'ajoute une vidéo" });
  await messageRecu;
  const listeRecue = attendre(b, "playlist:liste");
  a.emit("playlist:ajouter", { url: VIDEO_2 });
  assert.deepStrictEqual(await listeRecue, [ID_2]);
});