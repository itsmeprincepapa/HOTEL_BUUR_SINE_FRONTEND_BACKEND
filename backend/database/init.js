// database/init.js
// Script d'initialisation : crée le schéma (schema.sql) puis insère des données de départ,
// identiques à celles du frontend (mockRooms, mockClients, mockReservations, mockUsers),
// pour retrouver le même état que la version localStorage.
//
// Utilisation : npm run db:init   (lit les identifiants dans .env)

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

async function main() {
  const hoteDistant =
    process.env.DB_HOST &&
    !["localhost", "127.0.0.1"].includes(process.env.DB_HOST);
  const sslActif = process.env.DB_SSL === "true" || hoteDistant;

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true,
    ssl: sslActif ? { minVersion: "TLSv1.2" } : undefined,
  });

  console.log("Connecté à MySQL. Création du schéma...");
  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  await connection.query(schema);
  await connection.changeUser({
    database: process.env.DB_NAME || "hotel_buur_sine",
  });
  console.log("Schéma créé.");

  // --- Utilisateurs staff (mots de passe hachés avec bcrypt) ---
  const users = [
    {
      nom: "Ndiaye",
      prenom: "Papa Mbacke",
      email: "admin@buursine.sn",
      password: "admin123",
      role: "admin",
    },
    {
      nom: "Kane Thiam",
      prenom: "Fatou",
      email: "reception@buursine.sn",
      password: "reception123",
      role: "receptionniste",
    },
  ];
  for (const u of users) {
    const hash = await bcrypt.hash(u.password, 10);
    await connection.query(
      `INSERT IGNORE INTO users (nom, prenom, email, password, role) VALUES (?, ?, ?, ?, ?)`,
      [u.nom, u.prenom, u.email, hash, u.role],
    );
  }
  console.log(
    `${users.length} comptes staff créés (voir README pour les identifiants de test).`,
  );

  // --- Chambres ---
  const rooms = [
    {
      numero: "101",
      type: "Standard",
      prix: 35000,
      capacite: 2,
      statut: "libre",
      equipements: ["Climatisation", "Wifi"],
      image: "/images/chambre-standard-1.jpg",
      description: "Chambre confortable avec vue sur le jardin tropical.",
    },
    {
      numero: "102",
      type: "Standard",
      prix: 35000,
      capacite: 2,
      statut: "occupee",
      equipements: ["Climatisation", "Wifi"],
      image: "/images/chambre-standard-2.jpg",
      description: null,
    },
    {
      numero: "201",
      type: "Confort",
      prix: 55000,
      capacite: 3,
      statut: "libre",
      equipements: ["Climatisation", "Wifi", "Mini-bar", "Terrasse"],
      image: "/images/chambre-confort-1.jpg",
      description:
        "Chambre spacieuse avec terrasse privée donnant sur la lagune.",
    },
    {
      numero: "202",
      type: "Confort",
      prix: 55000,
      capacite: 3,
      statut: "en_nettoyage",
      equipements: ["Climatisation", "Wifi", "Mini-bar"],
      image: "/images/chambre-confort-2.jpg",
      description: null,
    },
    {
      numero: "301",
      type: "Suite",
      prix: 85000,
      capacite: 4,
      statut: "libre",
      equipements: [
        "Climatisation",
        "Wifi",
        "Mini-bar",
        "Salon privé",
        "Baignoire",
      ],
      image: "/images/suite-1.jpg",
      description:
        "Suite élégante avec salon séparé, idéale pour les familles.",
    },
    {
      numero: "401",
      type: "Suite Vue Lagune",
      prix: 120000,
      capacite: 2,
      statut: "libre",
      equipements: [
        "Climatisation",
        "Wifi",
        "Ponton privé",
        "Vue lagune",
        "Piscine partagée",
      ],
      image: "/images/suite-lagune-1.jpg",
      description:
        "Les pieds dans l'eau : accès direct à la lagune depuis votre ponton privé.",
    },
    {
      numero: "402",
      type: "Suite Vue Lagune",
      prix: 120000,
      capacite: 2,
      statut: "hors_service",
      equipements: ["Climatisation", "Wifi", "Ponton privé", "Vue lagune"],
      image: "/images/suite-lagune-2.jpg",
      description: null,
    },
  ];
  for (const r of rooms) {
    await connection.query(
      `INSERT IGNORE INTO rooms (numero, type, prix, capacite, statut, equipements, image, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        r.numero,
        r.type,
        r.prix,
        r.capacite,
        r.statut,
        JSON.stringify(r.equipements),
        r.image,
        r.description,
      ],
    );
  }
  console.log(`${rooms.length} chambres créées.`);

  // --- Clients ---
  const clients = [
    {
      nom: "Diop",
      prenom: "Amadou",
      telephone: "77 123 45 67",
      email: "amadou.diop@example.com",
    },
    {
      nom: "Fall",
      prenom: "Aissatou",
      telephone: "76 987 65 43",
      email: "aissatou.fall@example.com",
    },
    {
      nom: "Diallo",
      prenom: "Moussa",
      telephone: "70 555 12 34",
      email: "moussa.diallo@example.com",
    },
    {
      nom: "Ndiaye",
      prenom: "Fatou",
      telephone: "78 222 33 44",
      email: "fatou.ndiaye@example.com",
    },
  ];
  const clientIds = {};
  for (const c of clients) {
    const [result] = await connection.query(
      `INSERT INTO clients (nom, prenom, telephone, email) VALUES (?, ?, ?, ?)`,
      [c.nom, c.prenom, c.telephone, c.email],
    );
    clientIds[c.email] = result.insertId;
  }
  console.log(`${clients.length} fiches clients créées.`);

  // --- Réservations (roomId par numéro de chambre, résolu ci-dessous) ---
  const [roomRows] = await connection.query("SELECT id, numero FROM rooms");
  const roomIdByNumero = Object.fromEntries(
    roomRows.map((r) => [r.numero, r.id]),
  );

  const reservations = [
    {
      reference: "RES-1001",
      clientEmail: "amadou.diop@example.com",
      roomNumero: "102",
      nomClient: "Amadou Diop",
      telephoneClient: "77 123 45 67",
      emailClient: "amadou.diop@example.com",
      dateArrivee: "2026-07-10",
      dateDepart: "2026-07-14",
      montant: 140000,
      statut: "en_cours",
      dateCreation: "2026-06-20",
    },
    {
      reference: "RES-1002",
      clientEmail: "moussa.diallo@example.com",
      roomNumero: "202",
      nomClient: "Moussa Diallo",
      telephoneClient: "70 555 12 34",
      emailClient: "moussa.diallo@example.com",
      dateArrivee: "2026-06-01",
      dateDepart: "2026-06-03",
      montant: 110000,
      statut: "terminee",
      dateCreation: "2026-05-20",
    },
    {
      reference: "RES-1003",
      clientEmail: null,
      roomNumero: "301",
      nomClient: "Cheikh Sow",
      telephoneClient: "76 444 55 66",
      emailClient: "cheikh.sow@example.com",
      dateArrivee: "2026-07-20",
      dateDepart: "2026-07-23",
      montant: 255000,
      statut: "en_attente",
      dateCreation: "2026-07-08",
    },
    {
      reference: "RES-1004",
      clientEmail: null,
      roomNumero: "401",
      nomClient: "Bineta Sarr",
      telephoneClient: "78 111 22 33",
      emailClient: "bineta.sarr@example.com",
      dateArrivee: "2026-08-01",
      dateDepart: "2026-08-05",
      montant: 480000,
      statut: "en_attente",
      dateCreation: "2026-07-07",
    },
  ];
  for (const r of reservations) {
    await connection.query(
      `INSERT IGNORE INTO reservations
        (reference, client_id, room_id, nom_client, telephone_client, email_client, date_arrivee, date_depart, montant, statut, date_creation)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        r.reference,
        r.clientEmail ? clientIds[r.clientEmail] : null,
        roomIdByNumero[r.roomNumero],
        r.nomClient,
        r.telephoneClient,
        r.emailClient,
        r.dateArrivee,
        r.dateDepart,
        r.montant,
        r.statut,
        r.dateCreation,
      ],
    );
  }
  console.log(`${reservations.length} réservations créées.`);

  await connection.end();
  console.log("\n✅ Base de données initialisée avec succès.");
}

main().catch((err) => {
  console.error("❌ Erreur lors de l'initialisation :", err);
  process.exit(1);
});
