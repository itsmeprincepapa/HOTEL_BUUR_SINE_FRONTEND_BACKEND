// src/config/db.js
// Pool de connexions MySQL, partagé par tous les contrôleurs.
require("dotenv").config();
const mysql = require("mysql2/promise");

// TiDB Cloud (et la plupart des hébergeurs MySQL managés) exigent une connexion chiffrée.
// On l'active automatiquement dès que l'hôte n'est pas local, pour éviter toute erreur de
// frappe sur une variable d'environnement ; DB_SSL=true force l'activation dans tous les cas.
const hoteDistant =
  process.env.DB_HOST &&
  !["localhost", "127.0.0.1"].includes(process.env.DB_HOST);
const sslActif = process.env.DB_SSL === "true" || hoteDistant;

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true, // renvoie les DATE/DATETIME en chaînes ISO ("2026-08-15") comme le frontend l'attend
  ssl: sslActif ? { minVersion: "TLSv1.2" } : undefined,
});

module.exports = pool;
