// src/hooks/useRooms.ts
// Hook personnalisé centralisant l'état des chambres et les opérations CRUD,
// désormais adossé à l'API backend (les appels sont asynchrones).
import { useState, useEffect, useCallback } from 'react';
import { Room } from '../types/room.types';
import * as roomService from '../services/roomService';

export function useRooms() {
  const [rooms, setRooms] = useState<Room[]>([]);

  const refresh = useCallback(async () => {
    try {
      const data = await roomService.getRooms();
      setRooms(data);
    } catch (err) {
      console.error('Erreur lors du chargement des chambres :', err);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addRoom = async (room: Omit<Room, 'id'>): Promise<void> => {
    await roomService.addRoom(room);
    await refresh();
  };

  const updateRoom = async (id: string, updates: Partial<Room>): Promise<void> => {
    await roomService.updateRoom(id, updates);
    await refresh();
  };

  const deleteRoom = async (id: string): Promise<void> => {
    await roomService.deleteRoom(id);
    await refresh();
  };

  return { rooms, addRoom, updateRoom, deleteRoom, refresh };
}
