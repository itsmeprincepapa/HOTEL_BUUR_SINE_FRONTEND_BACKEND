// src/services/roomService.ts
// Couche d'accès aux données pour les chambres : appelle désormais l'API backend
// (Express + MySQL) au lieu du localStorage. Les signatures des fonctions changent peu,
// mais elles sont maintenant asynchrones (elles renvoient des Promise).
import { Room } from '../types/room.types';
import { apiFetch } from './apiClient';

export function getRooms(): Promise<Room[]> {
  return apiFetch<Room[]>('/rooms', { auth: false });
}

export function getRoomById(id: string): Promise<Room> {
  return apiFetch<Room>(`/rooms/${id}`, { auth: false });
}

export function addRoom(room: Omit<Room, 'id'>): Promise<Room> {
  return apiFetch<Room>('/rooms', { method: 'POST', body: room });
}

export function updateRoom(id: string, updates: Partial<Room>): Promise<Room> {
  return apiFetch<Room>(`/rooms/${id}`, { method: 'PUT', body: updates });
}

export function deleteRoom(id: string): Promise<void> {
  return apiFetch<void>(`/rooms/${id}`, { method: 'DELETE' });
}
