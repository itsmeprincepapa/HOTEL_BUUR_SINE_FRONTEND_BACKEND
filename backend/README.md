# API Backend — Hôtel Buur Sine

API REST développée avec **Express.js** et **MySQL** (requêtes SQL brutes via `mysql2`),
pour le module Développement Backend. Elle alimente le frontend React existant
(gestion des chambres, réservations, clients, authentification staff).

## 1. Stack technique

- **Express.js** — framework HTTP
- **MySQL** (via `mysql2/promise`) — requêtes SQL directes, transactions avec verrouillage de lignes
- **JWT** (`jsonwebtoken`) — authentification du staff
- **bcryptjs** — hachage des mots de passe
- **dotenv**, **cors**

## 2. Installation

```bash
cd backend
npm install
cp .env.example .env
# éditez .env avec vos identifiants MySQL
```

### Créer la base de données

Deux façons équivalentes :

**a) En ligne de commande (comme vu en cours) :**
```bash
mysql -u root -p < database/schema.sql
```
Puis pour insérer les données de départ (chambres, clients, réservations, comptes staff
avec mots de passe hachés) :
```bash
npm run db:init
```

**b) Directement avec le script (fait les deux d'un coup) :**
```bash
npm run db:init
```

### Lancer le serveur

```bash
npm run dev     # avec nodemon (rechargement automatique)
npm start       # sans nodemon
```

Le serveur démarre sur `http://localhost:4000` (ou le `PORT` défini dans `.env`).
Vérification rapide : `GET /api/health` doit renvoyer `{"status":"ok"}`.

### Comptes de test (après `npm run db:init`)

| Email | Mot de passe | Rôle |
|---|---|---|
| admin@buursine.sn | admin123 | admin |
| reception@buursine.sn | reception123 | receptionniste |

## 3. Schéma de la base de données

4 tables : `users` (staff), `rooms`, `clients`, `reservations`.
`reservations.room_id` et `reservations.client_id` sont des clés étrangères.
L'historique des séjours d'un client n'est **pas dupliqué** : il est reconstruit par
jointure sur `reservations` (voir `GET /api/clients/:id`). Voir `database/schema.sql`
pour le détail complet (types, contraintes, index).

## 4. Authentification

Toutes les routes marquées 🔒 nécessitent l'en-tête :
```
Authorization: Bearer <token>
```
Le token est obtenu via `POST /api/auth/login` et reste valide 7 jours (`JWT_EXPIRES_IN`).

## 5. Routes disponibles

### Auth

| Méthode | Route | Accès | Description |
|---|---|---|---|
| POST | `/api/auth/login` | Public | Connexion staff, renvoie `{ token, user }` |
| GET | `/api/auth/me` | 🔒 | Profil de l'utilisateur connecté |
| PUT | `/api/auth/me` | 🔒 | Modifie nom/prénom/email (jamais le rôle) |

**POST /api/auth/login**
```json
// Requête
{ "email": "admin@buursine.sn", "password": "admin123" }

// Réponse 200
{
  "token": "eyJhbGciOi...",
  "user": { "id": 1, "nom": "Ndiaye", "prenom": "Papa Mbacke", "email": "admin@buursine.sn", "role": "admin" }
}

// Réponse 401
{ "message": "Email ou mot de passe incorrect." }
```

### Chambres (`/api/rooms`)

| Méthode | Route | Accès | Description |
|---|---|---|---|
| GET | `/api/rooms` | Public | Liste toutes les chambres |
| GET | `/api/rooms/:id` | Public | Détail d'une chambre |
| POST | `/api/rooms` | 🔒 | Crée une chambre |
| PUT | `/api/rooms/:id` | 🔒 | Modifie une chambre |
| DELETE | `/api/rooms/:id` | 🔒 | Supprime une chambre |

**POST /api/rooms**
```json
// Requête
{
  "numero": "501",
  "type": "Suite",
  "prix": 90000,
  "capacite": 3,
  "statut": "libre",
  "equipements": ["Wifi", "Climatisation"],
  "image": "/images/suite-5.jpg",
  "description": "Nouvelle suite avec balcon."
}

// Réponse 201 : la chambre créée, avec son id généré
```

### Réservations (`/api/reservations`)

| Méthode | Route | Accès | Description |
|---|---|---|---|
| POST | `/api/reservations` | Public | Soumet une demande de réservation |
| GET | `/api/reservations/suivi?reference=&telephone=` | Public | Suivi d'une demande |
| GET | `/api/reservations` | 🔒 | Liste toutes les réservations |
| PATCH | `/api/reservations/:id/accepter` | 🔒 | Confirme une demande en attente |
| PATCH | `/api/reservations/:id/refuser` | 🔒 | Refuse une demande en attente |
| PATCH | `/api/reservations/:id/checkin` | 🔒 | Démarre le séjour (chambre → occupée) |
| PATCH | `/api/reservations/:id/checkout` | 🔒 | Termine le séjour (chambre → en nettoyage) |

**POST /api/reservations**
```json
// Requête
{
  "nomClient": "Amadou Diop",
  "telephoneClient": "77 123 45 67",
  "emailClient": "amadou.diop@example.com",
  "roomId": 3,
  "dateArrivee": "2026-09-10",
  "dateDepart": "2026-09-14"
}

// Réponse 201
{
  "id": 12, "reference": "RES-4821", "clientId": null, "roomId": 3,
  "nomClient": "Amadou Diop", "telephoneClient": "77 123 45 67",
  "emailClient": "amadou.diop@example.com",
  "dateArrivee": "2026-09-10", "dateDepart": "2026-09-14",
  "montant": 220000, "statut": "en_attente", "dateCreation": "2026-08-19"
}

// Réponse 409 (chambre déjà réservée sur ces dates)
{ "message": "Cette chambre est déjà réservée sur ces dates. Merci de choisir une autre période ou une autre chambre." }
```

> **Anti-double-réservation** : la disponibilité est vérifiée *dans une transaction MySQL*
> avec verrouillage de lignes (`SELECT ... FOR UPDATE`), à la fois à la création d'une
> demande et à son acceptation par le staff. Cela empêche deux requêtes simultanées de
> confirmer la même chambre sur des dates qui se chevauchent — un problème qu'une simple
> vérification en mémoire côté frontend ne peut pas garantir.

**GET /api/reservations/suivi?reference=RES-4821&telephone=77%20123%2045%2067**
```json
// Réponse 200 : la réservation trouvée (mêmes champs que ci-dessus)
// Réponse 404 : { "message": "Aucune réservation trouvée avec cette référence et ce numéro de téléphone." }
```

### Clients (`/api/clients`) — toutes les routes sont 🔒

| Méthode | Route | Description |
|---|---|---|
| GET | `/api/clients` | Liste tous les clients |
| GET | `/api/clients/:id` | Détail + historique des séjours |
| POST | `/api/clients` | Crée une fiche client |
| PUT | `/api/clients/:id` | Modifie une fiche client |
| DELETE | `/api/clients/:id` | Supprime une fiche client |

**GET /api/clients/:id**
```json
// Réponse 200
{
  "id": 1, "nom": "Diop", "prenom": "Amadou",
  "telephone": "77 123 45 67", "email": "amadou.diop@example.com",
  "historique": [
    { "reservationId": 1, "dateArrivee": "2026-07-10", "dateDepart": "2026-07-14", "montant": 140000 }
  ]
}
```

## 6. Codes d'erreur communs

| Code | Signification |
|---|---|
| 400 | Champs requis manquants ou invalides |
| 401 | Authentification manquante ou token invalide |
| 404 | Ressource introuvable |
| 409 | Conflit (chambre déjà réservée, doublon) |
| 500 | Erreur serveur |

## 7. Déploiement (Render ou Railway)

1. Créez une base MySQL managée (Railway propose MySQL en un clic ; sur Render, utilisez
   un add-on MySQL externe comme Railway ou PlanetScale, Render ne fournissant que PostgreSQL).
2. Renseignez les variables d'environnement du `.env.example` dans les paramètres du service.
3. Build command : `npm install`
4. Start command : `npm start`
5. Une fois déployé, exécutez `npm run db:init` une fois (localement, pointé sur la base
   distante via les variables d'env, ou via un job ponctuel) pour créer le schéma et les
   données de départ.
6. Mettez à jour `FRONTEND_URL` avec l'URL de production du frontend (pour CORS), et
   changez `JWT_SECRET` pour une valeur aléatoire longue.
