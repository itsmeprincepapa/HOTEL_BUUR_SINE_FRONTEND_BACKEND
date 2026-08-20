const express = require('express');
const router = express.Router();
const {
  createReservation,
  suiviReservation,
  getReservations,
  accepterReservation,
  refuserReservation,
  checkIn,
  checkOut,
} = require('../controllers/reservationController');
const { protect } = require('../middleware/auth');

router.post('/', createReservation);
router.get('/suivi', suiviReservation);
router.get('/', protect, getReservations);
router.patch('/:id/accepter', protect, accepterReservation);
router.patch('/:id/refuser', protect, refuserReservation);
router.patch('/:id/checkin', protect, checkIn);
router.patch('/:id/checkout', protect, checkOut);

module.exports = router;
