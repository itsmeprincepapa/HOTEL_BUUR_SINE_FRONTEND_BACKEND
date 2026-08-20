// src/components/RoomTable.tsx
// Tableau listant les chambres (back-office), avec actions Modifier/Supprimer par ligne.
// Les callbacks onEdit/onDelete remontent l'action au composant parent (page RoomsStaff.tsx).
import { Room } from '../types/room.types';
import { StatusBadge } from './StatusBadge';

interface RoomTableProps {
  rooms: Room[];
  onEdit: (room: Room) => void;
  onDelete: (room: Room) => void;
}

export function RoomTable({ rooms, onEdit, onDelete }: RoomTableProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 dark:bg-gray-700 text-gray-500 dark:text-gray-400 text-left">
          <tr>
            <th className="px-4 py-3">Numéro</th>
            <th className="px-4 py-3">Type</th>
            <th className="px-4 py-3">Prix / nuit</th>
            <th className="px-4 py-3">Capacité</th>
            <th className="px-4 py-3">Statut</th>
            <th className="px-4 py-3">Actions</th>
          </tr>
        </thead>
        <tbody>
          {/* Une ligne de tableau générée dynamiquement par chambre, via map() */}
          {rooms.map((room) => (
            <tr key={room.id} className="border-t border-gray-100 dark:border-gray-700">
              <td className="px-4 py-3 font-medium text-gray-800 dark:text-gray-100">{room.numero}</td>
              <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{room.type}</td>
              <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{room.prix.toLocaleString('fr-FR')} FCFA</td>
              <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{room.capacite} pers.</td>
              <td className="px-4 py-3">
                <StatusBadge statut={room.statut} />
              </td>
              <td className="px-4 py-3 space-x-2">
                <button
                  onClick={() => onEdit(room)}
                  className="text-xs bg-[#8A5A34] hover:bg-[#6b4527] text-white px-3 py-1.5 rounded-lg transition-colors"
                >
                  Modifier
                </button>
                <button
                  onClick={() => onDelete(room)}
                  className="text-xs bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg transition-colors"
                >
                  Supprimer
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Rendu conditionnel : message affiché uniquement si la recherche/filtrage ne retourne rien */}
      {rooms.length === 0 && (
        <p className="text-center text-gray-400 dark:text-gray-500 py-10">Aucune chambre trouvée.</p>
      )}
    </div>
  );
}
