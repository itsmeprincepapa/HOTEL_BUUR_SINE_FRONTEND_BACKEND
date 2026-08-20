-- schema.sql
-- Schéma de la base de données de l'Hôtel Buur Sine.
-- Utilisation en ligne de commande :
--   mysql -u root -p < database/schema.sql
-- (le script crée la base hotel_buur_sine si elle n'existe pas, puis les tables)

CREATE DATABASE IF NOT EXISTS hotel_buur_sine
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE hotel_buur_sine;

-- Comptes du staff (admin / réceptionniste). Le mot de passe est stocké haché (bcrypt).
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'receptionniste') NOT NULL DEFAULT 'receptionniste',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Chambres de l'hôtel
CREATE TABLE IF NOT EXISTS rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  numero VARCHAR(20) NOT NULL UNIQUE,
  type ENUM('Standard', 'Confort', 'Suite', 'Suite Vue Lagune') NOT NULL,
  prix INT UNSIGNED NOT NULL COMMENT 'Prix par nuit, en FCFA',
  capacite TINYINT UNSIGNED NOT NULL,
  statut ENUM('libre', 'occupee', 'en_nettoyage', 'hors_service') NOT NULL DEFAULT 'libre',
  equipements JSON NOT NULL COMMENT 'Tableau de chaînes, ex: ["Wifi","Climatisation"]',
  image VARCHAR(255),
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Fiches clients créées par le staff
CREATE TABLE IF NOT EXISTS clients (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NOT NULL,
  telephone VARCHAR(30) NOT NULL,
  email VARCHAR(150) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Réservations. Le champ client_id est rempli plus tard par le staff (une réservation
-- publique n'est pas forcément liée à une fiche client existante).
-- L'historique des séjours d'un client (SejourHistorique côté frontend) n'est PAS dupliqué
-- ici : il est reconstruit à la volée par une jointure sur cette table (voir clientController).
CREATE TABLE IF NOT EXISTS reservations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reference VARCHAR(20) NOT NULL UNIQUE,
  client_id INT NULL,
  room_id INT NOT NULL,
  nom_client VARCHAR(150) NOT NULL,
  telephone_client VARCHAR(30) NOT NULL,
  email_client VARCHAR(150) NOT NULL,
  date_arrivee DATE NOT NULL,
  date_depart DATE NOT NULL,
  montant INT UNSIGNED NOT NULL,
  statut ENUM('en_attente', 'confirmee', 'refusee', 'en_cours', 'terminee', 'annulee')
    NOT NULL DEFAULT 'en_attente',
  date_creation DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reservation_room FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE RESTRICT,
  CONSTRAINT fk_reservation_client FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE SET NULL,
  CONSTRAINT chk_dates CHECK (date_depart > date_arrivee),
  -- Index utilisé par la vérification anti-double-réservation (recherche par chambre + dates)
  INDEX idx_room_dates (room_id, date_arrivee, date_depart)
) ENGINE=InnoDB;
