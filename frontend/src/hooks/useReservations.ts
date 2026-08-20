// src/hooks/useReservations.ts
// Hook personnalisé centralisant l'état des réservations et les actions métier,
// désormais adossé à l'API backend (les appels sont asynchrones).
import { useState, useEffect, useCallback } from 'react';
import { Reservation, ReservationFormData } from '../types/reservation.types';
import * as reservationService from '../services/reservationService';

export function useReservations() {
  const [reservations, setReservations] = useState<Reservation[]>([]);

  const refresh = useCallback(async () => {
    try {
      const data = await reservationService.getReservations();
      setReservations(data);
    } catch (err) {
      console.error('Erreur lors du chargement des réservations :', err);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Utilisé par le formulaire public de réservation (ReservationForm) : crée une nouvelle
  // demande et renvoie sa référence à afficher au client, ou une erreur si la chambre
  // est déjà prise sur ces dates (le serveur applique la protection anti-double-réservation).
  const soumettreReservation = async (
    formData: ReservationFormData
  ): Promise<{ success: boolean; reference: string; error?: string }> => {
    const resultat = await reservationService.addReservation(formData);
    if (resultat.success) await refresh();
    return resultat;
  };

  // Actions réservées au staff (page Reservations du Dashboard)
  const accepter = async (id: string): Promise<{ success: boolean; error?: string }> => {
    const resultat = await reservationService.accepterReservation(id);
    await refresh();
    return resultat;
  };

  const refuser = async (id: string): Promise<void> => {
    await reservationService.refuserReservation(id);
    await refresh();
  };

  const faireCheckIn = async (id: string): Promise<void> => {
    await reservationService.checkIn(id);
    await refresh();
  };

  const faireCheckOut = async (id: string): Promise<void> => {
    await reservationService.checkOut(id);
    await refresh();
  };

  return { reservations, soumettreReservation, accepter, refuser, faireCheckIn, faireCheckOut, refresh };
}
