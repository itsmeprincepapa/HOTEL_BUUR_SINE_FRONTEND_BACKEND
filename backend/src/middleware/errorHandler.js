// src/middleware/errorHandler.js
// Middleware d'erreur centralisé : évite de répéter des try/catch identiques
// dans chaque contrôleur. Chaque contrôleur passe ses erreurs à next(err).
function errorHandler(err, req, res, next) {
  console.error(err);

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ message: 'Cette valeur existe déjà (doublon).' });
  }

  const status = err.status || 500;
  res.status(status).json({ message: err.message || 'Erreur serveur.' });
}

module.exports = errorHandler;
