// src/controllers/roomController.js
const pool = require('../config/db');

function toClientRoom(row) {
  return {
    id: row.id,
    numero: row.numero,
    type: row.type,
    prix: row.prix,
    capacite: row.capacite,
    statut: row.statut,
    equipements: typeof row.equipements === 'string' ? JSON.parse(row.equipements) : row.equipements,
    image: row.image,
    description: row.description ?? undefined,
  };
}

// GET /api/rooms (public)
async function getRooms(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM rooms ORDER BY numero');
    res.json(rows.map(toClientRoom));
  } catch (err) {
    next(err);
  }
}

// GET /api/rooms/:id (public)
async function getRoomById(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM rooms WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Chambre introuvable.' });
    res.json(toClientRoom(rows[0]));
  } catch (err) {
    next(err);
  }
}

// POST /api/rooms (staff)
async function createRoom(req, res, next) {
  try {
    const { numero, type, prix, capacite, statut, equipements, image, description } = req.body;
    if (!numero || !type || !prix || !capacite) {
      return res.status(400).json({ message: 'numero, type, prix et capacite sont requis.' });
    }
    const [result] = await pool.query(
      `INSERT INTO rooms (numero, type, prix, capacite, statut, equipements, image, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [numero, type, prix, capacite, statut || 'libre', JSON.stringify(equipements || []), image || null, description || null]
    );
    const [rows] = await pool.query('SELECT * FROM rooms WHERE id = ?', [result.insertId]);
    res.status(201).json(toClientRoom(rows[0]));
  } catch (err) {
    next(err);
  }
}

// PUT /api/rooms/:id (staff)
async function updateRoom(req, res, next) {
  try {
    const { numero, type, prix, capacite, statut, equipements, image, description } = req.body;
    const [existingRows] = await pool.query('SELECT * FROM rooms WHERE id = ?', [req.params.id]);
    if (existingRows.length === 0) return res.status(404).json({ message: 'Chambre introuvable.' });

    await pool.query(
      `UPDATE rooms SET
        numero = COALESCE(?, numero),
        type = COALESCE(?, type),
        prix = COALESCE(?, prix),
        capacite = COALESCE(?, capacite),
        statut = COALESCE(?, statut),
        equipements = COALESCE(?, equipements),
        image = COALESCE(?, image),
        description = COALESCE(?, description)
       WHERE id = ?`,
      [
        numero, type, prix, capacite, statut,
        equipements ? JSON.stringify(equipements) : null,
        image, description, req.params.id,
      ]
    );
    const [rows] = await pool.query('SELECT * FROM rooms WHERE id = ?', [req.params.id]);
    res.json(toClientRoom(rows[0]));
  } catch (err) {
    next(err);
  }
}

// DELETE /api/rooms/:id (staff)
async function deleteRoom(req, res, next) {
  try {
    const [result] = await pool.query('DELETE FROM rooms WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Chambre introuvable.' });
    res.status(204).send();
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ message: 'Impossible de supprimer : cette chambre a des réservations associées.' });
    }
    next(err);
  }
}

module.exports = { getRooms, getRoomById, createRoom, updateRoom, deleteRoom };
