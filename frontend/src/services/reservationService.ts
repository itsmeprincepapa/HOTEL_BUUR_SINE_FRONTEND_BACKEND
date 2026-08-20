// src/services/reservationService.ts
// Couche d'accès aux données pour les réservations : appelle désormais l'API backend.
// calculerNombreNuits/calculerMontant restent 100% côté client car ils ne servent qu'à
// l'estimation en temps réel affichée dans le formulaire (ReservationForm) avant l'envoi ;
// le montant réellement enregistré est recalculé et validé côté serveur.
import { Reservation, ReservationFormData } from '../types/reservation.types';
import { apiFetch, ApiError } from './apiClient';

export function calculerNombreNuits(dateArrivee: string, dateDepart: string): number {
  const arrivee = new Date(dateArrivee);
  const depart = new Date(dateDepart);
  const diffMs = depart.getTime() - arrivee.getTime();
  const nuits = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return nuits > 0 ? nuits : 0;
}

export function calculerMontant(prix: number, nbNuits: number): number {
  return prix * nbNuits;
}

export function getReservations(): Promise<Reservation[]> {
  return apiFetch<Reservation[]>('/reservations');
}

// Utilisée par le formulaire public de réservation (aucune connexion requise).
// Le serveur vérifie la disponibilité de la chambre (protection anti-double-réservation) ;
// si elle est indisponible, il répond 409 et on renvoie un message d'erreur au lieu de planter.
export async function addReservation(
  formData: ReservationFormData
): Promise<{ success: boolean; reference: string; error?: string }> {
  try {
    const reservation = await apiFetch<Reservation>('/reservations', {
      method: 'POST',
      body: formData,
      auth: false,
    });
    return { success: true, reference: reservation.reference };
  } catch (err) {
    const message = err instanceof ApiError ? err.message : "Impossible d'envoyer la demande.";
    return { success: false, reference: '', error: message };
  }
}

// Utilisée par la page publique /suivi : recherche par référence ET téléphone
export async function trouverParReferenceEtTelephone(
  reference: string,
  telephone: string
): Promise<Reservation | undefined> {
  try {
    return await apiFetch<Reservation>(
      `/reservations/suivi?reference=${encodeURIComponent(reference)}&telephone=${encodeURIComponent(telephone)}`,
      { auth: false }
    );
  } catch {
    return undefined;
  }
}

// Le staff accepte une demande en attente. Peut échouer (409) si une autre réservation
// confirmée occupe déjà la chambre sur ces dates : c'est la protection anti-double-réservation.
export async function accepterReservation(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await apiFetch<Reservation>(`/reservations/${id}/accepter`, { method: 'PATCH' });
    return { success: true };
  } catch (err) {
    const message = err instanceof ApiError ? err.message : "Impossible d'accepter cette réservation.";
    return { success: false, error: message };
  }
}

export async function refuserReservation(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await apiFetch<Reservation>(`/reservations/${id}/refuser`, { method: 'PATCH' });
    return { success: true };
  } catch (err) {
    const message = err instanceof ApiError ? err.message : 'Impossible de refuser cette réservation.';
    return { success: false, error: message };
  }
}

export async function checkIn(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await apiFetch<Reservation>(`/reservations/${id}/checkin`, { method: 'PATCH' });
    return { success: true };
  } catch (err) {
    const message = err instanceof ApiError ? err.message : 'Impossible de démarrer le séjour.';
    return { success: false, error: message };
  }
}

export async function checkOut(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await apiFetch<Reservation>(`/reservations/${id}/checkout`, { method: 'PATCH' });
    return { success: true };
  } catch (err) {
    const message = err instanceof ApiError ? err.message : 'Impossible de terminer le séjour.';
    return { success: false, error: message };
  }
}
