// src/controllers/clientController.js
const pool = require('../config/db');

function toClientClient(row) {
  return { id: row.id, nom: row.nom, prenom: row.prenom, telephone: row.telephone, email: row.email };
}

// GET /api/clients (staff)
async function getClients(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM clients ORDER BY nom');
    res.json(rows.map(toClientClient));
  } catch (err) {
    next(err);
  }
}

// GET /api/clients/:id (staff) — inclut l'historique des séjours (reconstruit par jointure,
// pas stocké en double : équivalent au champ "historique" du type Client côté frontend)
async function getClientById(req, res, next) {
  try {
    const [clientRows] = await pool.query('SELECT * FROM clients WHERE id = ?', [req.params.id]);
    if (clientRows.length === 0) return res.status(404).json({ message: 'Client introuvable.' });

    const [historique] = await pool.query(
      `SELECT id AS reservationId, date_arrivee AS dateArrivee, date_depart AS dateDepart, montant
       FROM reservations
       WHERE client_id = ? AND statut IN ('confirmee', 'en_cours', 'terminee')
       ORDER BY date_arrivee DESC`,
      [req.params.id]
    );

    res.json({ ...toClientClient(clientRows[0]), historique });
  } catch (err) {
    next(err);
  }
}

// POST /api/clients (staff)
async function createClient(req, res, next) {
  try {
    const { nom, prenom, telephone, email } = req.body;
    if (!nom || !prenom || !telephone || !email) {
      return res.status(400).json({ message: 'nom, prenom, telephone et email sont requis.' });
    }
    const [result] = await pool.query(
      'INSERT INTO clients (nom, prenom, telephone, email) VALUES (?, ?, ?, ?)',
      [nom, prenom, telephone, email]
    );
    const [rows] = await pool.query('SELECT * FROM clients WHERE id = ?', [result.insertId]);
    res.status(201).json({ ...toClientClient(rows[0]), historique: [] });
  } catch (err) {
    next(err);
  }
}

// PUT /api/clients/:id (staff)
async function updateClient(req, res, next) {
  try {
    const { nom, prenom, telephone, email } = req.body;
    const [existing] = await pool.query('SELECT * FROM clients WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ message: 'Client introuvable.' });

    await pool.query(
      `UPDATE clients SET
        nom = COALESCE(?, nom), prenom = COALESCE(?, prenom),
        telephone = COALESCE(?, telephone), email = COALESCE(?, email)
       WHERE id = ?`,
      [nom, prenom, telephone, email, req.params.id]
    );
    const [rows] = await pool.query('SELECT * FROM clients WHERE id = ?', [req.params.id]);
    res.json(toClientClient(rows[0]));
  } catch (err) {
    next(err);
  }
}

// DELETE /api/clients/:id (staff)
async function deleteClient(req, res, next) {
  try {
    const [result] = await pool.query('DELETE FROM clients WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Client introuvable.' });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = { getClients, getClientById, createClient, updateClient, deleteClient };
