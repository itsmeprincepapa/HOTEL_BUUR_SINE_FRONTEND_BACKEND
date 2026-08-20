// src/context/AuthContext.tsx
// Context d'authentification du staff (admin/réceptionniste), désormais basé sur l'API
// backend : login() récupère un vrai token JWT, stocké dans localStorage, et transmis
// automatiquement à chaque appel API par apiClient.ts.
import { createContext, useState, useEffect, ReactNode } from 'react';
import { User, AuthContextType } from '../types/auth.types';
import * as authService from '../services/authService';
import { setToken, clearToken, getToken } from '../services/apiClient';

const USER_STORAGE_KEY = 'buur_sine_user';

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);

  // Au premier montage : si un token est présent, on vérifie qu'il est toujours valide
  // auprès du serveur (GET /api/auth/me) avant de restaurer la session. Si le token a
  // expiré ou n'est plus valide, on nettoie tout pour repartir sur un état déconnecté.
  useEffect(() => {
    const token = getToken();
    if (!token) return;

    const storedUser = localStorage.getItem(USER_STORAGE_KEY);
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser) as User); // affichage immédiat, pas d'attente réseau
      } catch {
        localStorage.removeItem(USER_STORAGE_KEY);
      }
    }

    authService
      .getMe()
      .then((freshUser) => {
        setUser(freshUser);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(freshUser));
      })
      .catch(() => {
        // token invalide/expiré : on déconnecte proprement
        clearToken();
        localStorage.removeItem(USER_STORAGE_KEY);
        setUser(null);
      });
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const { token, user: loggedInUser } = await authService.login(email, password);
      setToken(token);
      setUser(loggedInUser);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(loggedInUser));
      return true;
    } catch {
      return false;
    }
  };

  const logout = (): void => {
    setUser(null);
    clearToken();
    localStorage.removeItem(USER_STORAGE_KEY);
  };

  // Utilisé par la page Profil : met à jour nom/prénom/email côté serveur, puis localement
  const updateUser = async (updates: Partial<Omit<User, 'id' | 'role'>>): Promise<void> => {
    const updated = await authService.updateMe(updates);
    setUser(updated);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updated));
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: user !== null,
    login,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
