// src/controllers/reservationController.js
const pool = require('../config/db');
const {
  calculerNombreNuits,
  calculerMontant,
  genererReference,
  estChambreDisponible,
} = require('../utils/reservationUtils');

function toClientReservation(row) {
  return {
    id: row.id,
    reference: row.reference,
    clientId: row.client_id,
    roomId: row.room_id,
    nomClient: row.nom_client,
    telephoneClient: row.telephone_client,
    emailClient: row.email_client,
    dateArrivee: row.date_arrivee,
    dateDepart: row.date_depart,
    montant: row.montant,
    statut: row.statut,
    dateCreation: row.date_creation,
  };
}

// POST /api/reservations (public) — formulaire de demande, sans connexion requise
async function createReservation(req, res, next) {
  const { nomClient, telephoneClient, emailClient, roomId, dateArrivee, dateDepart } = req.body;

  if (!nomClient || !telephoneClient || !emailClient || !roomId || !dateArrivee || !dateDepart) {
    return res.status(400).json({ message: 'Tous les champs sont requis.' });
  }
  if (new Date(dateDepart) <= new Date(dateArrivee)) {
    return res.status(400).json({ message: 'La date de départ doit être après la date d\'arrivée.' });
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [roomRows] = await connection.query('SELECT * FROM rooms WHERE id = ? FOR UPDATE', [roomId]);
    if (roomRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Chambre introuvable.' });
    }

    const disponible = await estChambreDisponible(connection, roomId, dateArrivee, dateDepart);
    if (!disponible) {
      await connection.rollback();
      return res.status(409).json({
        message: 'Cette chambre est déjà réservée sur ces dates. Merci de choisir une autre période ou une autre chambre.',
      });
    }

    const nbNuits = calculerNombreNuits(dateArrivee, dateDepart);
    const montant = calculerMontant(roomRows[0].prix, nbNuits);
    const reference = genererReference();
    const dateCreation = new Date().toISOString().slice(0, 10);

    const [result] = await connection.query(
      `INSERT INTO reservations
        (reference, client_id, room_id, nom_client, telephone_client, email_client, date_arrivee, date_depart, montant, statut, date_creation)
       VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, 'en_attente', ?)`,
      [reference, roomId, nomClient, telephoneClient, emailClient, dateArrivee, dateDepart, montant, dateCreation]
    );

    await connection.commit();

    const [rows] = await pool.query('SELECT * FROM reservations WHERE id = ?', [result.insertId]);
    res.status(201).json(toClientReservation(rows[0]));
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

// GET /api/reservations/suivi?reference=RES-1234&telephone=771234567 (public)
async function suiviReservation(req, res, next) {
  try {
    const { reference, telephone } = req.query;
    if (!reference || !telephone) {
      return res.status(400).json({ message: 'reference et telephone sont requis.' });
    }
    const [rows] = await pool.query(
      `SELECT * FROM reservations
       WHERE LOWER(reference) = LOWER(?) AND REPLACE(telephone_client, ' ', '') = REPLACE(?, ' ', '')`,
      [reference.trim(), telephone.trim()]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Aucune réservation trouvée avec cette référence et ce numéro de téléphone.' });
    }
    res.json(toClientReservation(rows[0]));
  } catch (err) {
    next(err);
  }
}

// GET /api/reservations (staff)
async function getReservations(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM reservations ORDER BY date_creation DESC, id DESC');
    res.json(rows.map(toClientReservation));
  } catch (err) {
    next(err);
  }
}

// PATCH /api/reservations/:id/accepter (staff)
async function accepterReservation(req, res, next) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [rows] = await connection.query('SELECT * FROM reservations WHERE id = ? FOR UPDATE', [req.params.id]);
    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Réservation introuvable.' });
    }
    const reservation = rows[0];

    const disponible = await estChambreDisponible(
      connection, reservation.room_id, reservation.date_arrivee, reservation.date_depart, reservation.id
    );
    if (!disponible) {
      await connection.rollback();
      return res.status(409).json({
        message: "Impossible d'accepter : une autre réservation confirmée occupe déjà cette chambre sur ces dates.",
      });
    }

    await connection.query('UPDATE reservations SET statut = ? WHERE id = ?', ['confirmee', req.params.id]);
    await connection.commit();

    const [updated] = await pool.query('SELECT * FROM reservations WHERE id = ?', [req.params.id]);
    res.json(toClientReservation(updated[0]));
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

// PATCH /api/reservations/:id/refuser (staff)
async function refuserReservation(req, res, next) {
  try {
    const [result] = await pool.query(
      "UPDATE reservations SET statut = 'refusee' WHERE id = ? AND statut = 'en_attente'",
      [req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Réservation introuvable ou déjà traitée.' });
    }
    const [rows] = await pool.query('SELECT * FROM reservations WHERE id = ?', [req.params.id]);
    res.json(toClientReservation(rows[0]));
  } catch (err) {
    next(err);
  }
}

// PATCH /api/reservations/:id/checkin (staff) — réservation -> en_cours, chambre -> occupee
async function checkIn(req, res, next) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query('SELECT * FROM reservations WHERE id = ? FOR UPDATE', [req.params.id]);
    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Réservation introuvable.' });
    }
    await connection.query("UPDATE reservations SET statut = 'en_cours' WHERE id = ?", [req.params.id]);
    await connection.query("UPDATE rooms SET statut = 'occupee' WHERE id = ?", [rows[0].room_id]);
    await connection.commit();

    const [updated] = await pool.query('SELECT * FROM reservations WHERE id = ?', [req.params.id]);
    res.json(toClientReservation(updated[0]));
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

// PATCH /api/reservations/:id/checkout (staff) — réservation -> terminee, chambre -> en_nettoyage
async function checkOut(req, res, next) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query('SELECT * FROM reservations WHERE id = ? FOR UPDATE', [req.params.id]);
    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Réservation introuvable.' });
    }
    await connection.query("UPDATE reservations SET statut = 'terminee' WHERE id = ?", [req.params.id]);
    await connection.query("UPDATE rooms SET statut = 'en_nettoyage' WHERE id = ?", [rows[0].room_id]);
    await connection.commit();

    const [updated] = await pool.query('SELECT * FROM reservations WHERE id = ?', [req.params.id]);
    res.json(toClientReservation(updated[0]));
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

module.exports = {
  createReservation,
  suiviReservation,
  getReservations,
  accepterReservation,
  refuserReservation,
  checkIn,
  checkOut,
};
