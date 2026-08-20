// src/controllers/authController.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function toPublicUser(row) {
  return { id: row.id, nom: row.nom, prenom: row.prenom, email: row.email, role: row.role };
}

// POST /api/auth/login
async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email et mot de passe requis.' });
    }

    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    const user = rows[0];

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
    }

    const token = signToken(user);
    res.json({ token, user: toPublicUser(user) });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/me (protégé)
async function getMe(req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Utilisateur introuvable.' });
    res.json(toPublicUser(rows[0]));
  } catch (err) {
    next(err);
  }
}

// PUT /api/auth/me (protégé) — met à jour nom/prénom/email, jamais le rôle
async function updateMe(req, res, next) {
  try {
    const { nom, prenom, email } = req.body;
    await pool.query(
      'UPDATE users SET nom = COALESCE(?, nom), prenom = COALESCE(?, prenom), email = COALESCE(?, email) WHERE id = ?',
      [nom, prenom, email, req.user.id]
    );
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    res.json(toPublicUser(rows[0]));
  } catch (err) {
    next(err);
  }
}

module.exports = { login, getMe, updateMe };
