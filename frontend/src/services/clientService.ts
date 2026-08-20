// src/services/clientService.ts
// Couche d'accès aux données pour les fiches clients : appelle désormais l'API backend
// (toutes les routes /api/clients exigent d'être connecté en tant que staff).
import { Client } from '../types/client.types';
import { apiFetch } from './apiClient';

export function getClients(): Promise<Client[]> {
  return apiFetch<Client[]>('/clients');
}

export function getClientById(id: string): Promise<Client> {
  return apiFetch<Client>(`/clients/${id}`);
}

export function addClient(client: Omit<Client, 'id' | 'historique'>): Promise<Client> {
  return apiFetch<Client>('/clients', { method: 'POST', body: client });
}

export function updateClient(id: string, updates: Partial<Client>): Promise<Client> {
  return apiFetch<Client>(`/clients/${id}`, { method: 'PUT', body: updates });
}

export function deleteClient(id: string): Promise<void> {
  return apiFetch<void>(`/clients/${id}`, { method: 'DELETE' });
}
