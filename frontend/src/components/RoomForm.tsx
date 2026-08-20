// src/components/RoomForm.tsx
// Formulaire d'ajout/modification d'une chambre (back-office). Le même formulaire sert
// aux deux cas : si roomAModifier est fourni, les champs sont pré-remplis (mode modification).
import { useState, FormEvent, ChangeEvent } from 'react';
import { Room, RoomType, RoomStatus } from '../types/room.types';

export interface RoomFormData {
  numero: string;
  type: RoomType;
  prix: number;
  capacite: number;
  statut: RoomStatus;
  equipements: string[];
  image: string;
  description: string;
}

interface RoomFormProps {
  roomAModifier: Room | null; // null = mode ajout, sinon mode modification
  onSubmit: (data: RoomFormData) => void;
  onClose: () => void;
}

export function RoomForm({ roomAModifier, onSubmit, onClose }: RoomFormProps) {
  // Initialisation du state à partir de la chambre à modifier (si elle existe), sinon valeurs par défaut
  const [formData, setFormData] = useState({
    numero: roomAModifier?.numero ?? '',
    type: roomAModifier?.type ?? ('Standard' as RoomType),
    prix: roomAModifier?.prix ?? 0,
    capacite: roomAModifier?.capacite ?? 2,
    statut: roomAModifier?.statut ?? ('libre' as RoomStatus),
    // les équipements sont stockés en tableau côté données, mais édités comme une liste
    // séparée par des virgules dans le formulaire (plus simple qu'un multi-select)
    equipementsTexte: roomAModifier?.equipements.join(', ') ?? '',
    image: roomAModifier?.image ?? '',
    description: roomAModifier?.description ?? '',
  });

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>): void => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'prix' || name === 'capacite' ? Number(value) : value,
    }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const equipements = formData.equipementsTexte
      .split(',')
      .map((e) => e.trim())
      .filter((e) => e.length > 0);

    onSubmit({
      numero: formData.numero,
      type: formData.type,
      prix: formData.prix,
      capacite: formData.capacite,
      statut: formData.statut,
      equipements,
      image: formData.image,
      description: formData.description,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-800">
            {/* Rendu conditionnel du titre selon le mode (ajout ou modification) */}
            {roomAModifier ? 'Modifier la chambre' : 'Ajouter une chambre'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">×</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Numéro</label>
              <input
                name="numero" type="text" required value={formData.numero} onChange={handleChange}
                placeholder="ex: 101"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B8923E]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select
                name="type" required value={formData.type} onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B8923E]"
              >
                <option value="Standard">Standard</option>
                <option value="Confort">Confort</option>
                <option value="Suite">Suite</option>
                <option value="Suite Vue Lagune">Suite Vue Lagune</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Prix / nuit (FCFA)</label>
              <input
                name="prix" type="number" min={0} required value={formData.prix} onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B8923E]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Capacité (pers.)</label>
              <input
                name="capacite" type="number" min={1} required value={formData.capacite} onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B8923E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
            <select
              name="statut" required value={formData.statut} onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B8923E]"
            >
              <option value="libre">Libre</option>
              <option value="occupee">Occupée</option>
              <option value="en_nettoyage">En nettoyage</option>
              <option value="hors_service">Hors service</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Équipements (séparés par une virgule)</label>
            <input
              name="equipementsTexte" type="text" value={formData.equipementsTexte} onChange={handleChange}
              placeholder="Wifi, Climatisation, Mini-bar"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B8923E]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Image (chemin)</label>
            <input
              name="image" type="text" value={formData.image} onChange={handleChange}
              placeholder="/images/chambre-101.jpg"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B8923E]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              name="description" rows={2} value={formData.description} onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B8923E]"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-[#8A5A34] hover:bg-[#6b4527] text-white font-medium rounded-lg py-2.5 mt-2 transition-colors"
          >
            {roomAModifier ? 'Enregistrer les modifications' : 'Ajouter la chambre'}
          </button>
        </form>
      </div>
    </div>
  );
}
