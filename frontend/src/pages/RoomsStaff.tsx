// src/pages/RoomsStaff.tsx
// Page CRUD complète des chambres (back-office) : Consulter (tableau + recherche/filtre),
// Ajouter, Modifier (même formulaire, pré-rempli) et Supprimer.
import { useState, useMemo, ChangeEvent } from 'react';
import { useRooms } from '../hooks/useRooms';
import { RoomTable } from '../components/RoomTable';
import { RoomForm, RoomFormData } from '../components/RoomForm';
import { Room, RoomType } from '../types/room.types';

export function RoomsStaff() {
  const { rooms, addRoom, updateRoom, deleteRoom } = useRooms();

  const [recherche, setRecherche] = useState<string>('');
  const [filtreType, setFiltreType] = useState<RoomType | 'tous'>('tous');
  const [formulaireOuvert, setFormulaireOuvert] = useState<boolean>(false);
  const [roomAModifier, setRoomAModifier] = useState<Room | null>(null); // null = mode ajout
  const [erreur, setErreur] = useState<string>('');

  const handleRechercheChange = (e: ChangeEvent<HTMLInputElement>): void => {
    setRecherche(e.target.value);
  };

  // useMemo : le filtrage n'est recalculé que si la liste de chambres ou les filtres changent
  const roomsFiltrees = useMemo(() => {
    const terme = recherche.trim().toLowerCase();
    return rooms.filter((r) => {
      const matchTerme = !terme || r.numero.toLowerCase().includes(terme);
      const matchType = filtreType === 'tous' || r.type === filtreType;
      return matchTerme && matchType;
    });
  }, [rooms, recherche, filtreType]);

  const ouvrirAjout = (): void => {
    setRoomAModifier(null);
    setFormulaireOuvert(true);
  };

  const ouvrirModification = (room: Room): void => {
    setRoomAModifier(room);
    setFormulaireOuvert(true);
  };

  // Un même formulaire/handler sert à la fois l'ajout et la modification
  const handleSubmit = async (data: RoomFormData): Promise<void> => {
    try {
      if (roomAModifier) {
        await updateRoom(roomAModifier.id, data);
      } else {
        await addRoom(data);
      }
      setFormulaireOuvert(false);
    } catch (err) {
      setErreur(err instanceof Error ? err.message : "Impossible d'enregistrer cette chambre.");
      setTimeout(() => setErreur(''), 4000);
    }
  };

  // La suppression peut être refusée par le serveur si la chambre a des réservations
  // associées (contrainte de clé étrangère côté base de données)
  const handleDelete = async (room: Room): Promise<void> => {
    if (!window.confirm(`Supprimer la chambre ${room.numero} ? Cette action est irréversible.`)) return;
    try {
      await deleteRoom(room.id);
    } catch (err) {
      setErreur(err instanceof Error ? err.message : 'Impossible de supprimer cette chambre.');
      setTimeout(() => setErreur(''), 4000);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">Chambres</h1>
          <p className="text-gray-500 dark:text-gray-400">Gestion des chambres de l'Hôtel Buur Sine</p>
        </div>
        <button
          onClick={ouvrirAjout}
          className="bg-[#8A5A34] hover:bg-[#6b4527] text-white font-medium px-4 py-2 rounded-lg transition-colors"
        >
          + Ajouter une chambre
        </button>
      </div>

      {erreur && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2">
          {erreur}
        </div>
      )}

      <div className="flex flex-wrap gap-3 mb-5">
        <input
          type="text"
          value={recherche}
          onChange={handleRechercheChange}
          placeholder="Rechercher par numéro..."
          className="w-full max-w-md rounded-lg border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B8923E]"
        />
        <select
          value={filtreType}
          onChange={(e) => setFiltreType(e.target.value as RoomType | 'tous')}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="tous">Tous les types</option>
          <option value="Standard">Standard</option>
          <option value="Confort">Confort</option>
          <option value="Suite">Suite</option>
          <option value="Suite Vue Lagune">Suite Vue Lagune</option>
        </select>
      </div>

      <RoomTable rooms={roomsFiltrees} onEdit={ouvrirModification} onDelete={handleDelete} />

      {/* Rendu conditionnel : la modale (ajout/modif) ne s'affiche que si formulaireOuvert est vrai */}
      {formulaireOuvert && (
        <RoomForm
          roomAModifier={roomAModifier}
          onSubmit={handleSubmit}
          onClose={() => setFormulaireOuvert(false)}
        />
      )}
    </div>
  );
}
