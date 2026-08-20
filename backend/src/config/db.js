// src/config/db.js
// Pool de connexions MySQL, partagé par tous les contrôleurs.
require('dotenv').config();
const mysql = require('mysql2/promise');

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
});

module.exports = pool;
