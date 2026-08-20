// src/services/authService.ts
// Appels API liés à l'authentification staff (login JWT, profil).
import { User } from '../types/auth.types';
import { apiFetch } from './apiClient';

interface LoginResponse {
  token: string;
  user: User;
}

export function login(email: string, password: string): Promise<LoginResponse> {
  return apiFetch<LoginResponse>('/auth/login', { method: 'POST', body: { email, password }, auth: false });
}

export function getMe(): Promise<User> {
  return apiFetch<User>('/auth/me');
}

export function updateMe(updates: Partial<Omit<User, 'id' | 'role'>>): Promise<User> {
  return apiFetch<User>('/auth/me', { method: 'PUT', body: updates });
}
