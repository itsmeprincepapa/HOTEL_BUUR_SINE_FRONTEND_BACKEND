// src/utils/reservationUtils.js
// Logique métier des réservations, reprise à l'identique de reservationService.ts du frontend
// (même calcul de nuits/montant, même règle anti-double-réservation), mais appliquée ici
// côté serveur avec verrouillage de lignes MySQL pour rester correcte même en cas de
// deux requêtes simultanées (ce qu'un simple check en JS côté frontend ne peut pas garantir).

const STATUTS_BLOQUANTS = ['confirmee', 'en_cours'];

function calculerNombreNuits(dateArrivee, dateDepart) {
  const arrivee = new Date(dateArrivee);
  const depart = new Date(dateDepart);
  const diffMs = depart.getTime() - arrivee.getTime();
  const nuits = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return nuits > 0 ? nuits : 0;
}

function calculerMontant(prix, nbNuits) {
  return prix * nbNuits;
}

function genererReference() {
  const nombre = Math.floor(1000 + Math.random() * 9000);
  return `RES-${nombre}`;
}

// Doit être appelée à l'intérieur d'une transaction, avec une connexion dédiée (pas le pool),
// pour verrouiller les lignes concernées (SELECT ... FOR UPDATE) et empêcher qu'une deuxième
// requête concurrente accepte/crée une réservation en conflit pendant qu'on traite la première.
// C'est la garantie que ne peut pas offrir une simple vérification faite en mémoire côté client.
async function estChambreDisponible(connection, roomId, dateArrivee, dateDepart, excludeReservationId = null) {
  // Chevauchement [dateArrivee, dateDepart) vs [date_arrivee, date_depart) déjà en base.
  let sql = `
    SELECT id FROM reservations
    WHERE room_id = ?
      AND statut IN (?)
      AND date_arrivee < ?
      AND date_depart > ?
  `;
  const queryParams = [roomId, STATUTS_BLOQUANTS, dateDepart, dateArrivee];
  if (excludeReservationId) {
    sql += ' AND id != ?';
    queryParams.push(excludeReservationId);
  }
  sql += ' FOR UPDATE';

  const [rows] = await connection.query(sql, queryParams);
  return rows.length === 0;
}

module.exports = {
  calculerNombreNuits,
  calculerMontant,
  genererReference,
  estChambreDisponible,
};
