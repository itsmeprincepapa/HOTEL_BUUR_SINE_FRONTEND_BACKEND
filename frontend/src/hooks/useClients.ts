// src/hooks/useClients.ts
// Hook personnalisé qui encapsule l'état des clients et les opérations CRUD,
// désormais adossé à l'API backend (les appels sont asynchrones).
import { useState, useEffect, useCallback } from 'react';
import { Client } from '../types/client.types';
import * as clientService from '../services/clientService';

export function useClients() {
  const [clients, setClients] = useState<Client[]>([]);

  const refresh = useCallback(async () => {
    try {
      const data = await clientService.getClients();
      setClients(data);
    } catch (err) {
      console.error('Erreur lors du chargement des clients :', err);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addClient = async (client: Omit<Client, 'id' | 'historique'>): Promise<void> => {
    await clientService.addClient(client);
    await refresh();
  };

  const updateClient = async (id: string, updates: Partial<Client>): Promise<void> => {
    await clientService.updateClient(id, updates);
    await refresh();
  };

  const deleteClient = async (id: string): Promise<void> => {
    await clientService.deleteClient(id);
    await refresh();
  };

  return { clients, addClient, updateClient, deleteClient, refresh };
}
