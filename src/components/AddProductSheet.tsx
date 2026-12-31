import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { CATEGORIES } from '../data/products';

interface AddProductSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (data: {
    name: string;
    category: string;
    brand: string;
    format: string;
    quantity: number;
  }) => void;
}

export const AddProductSheet: React.FC<AddProductSheetProps> = ({
  isOpen,
  onClose,
  onAdd,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[3]); // Abarrotes default
  const [brand, setBrand] = useState('');
  const [format, setFormat] = useState('');
  const [quantity, setQuantity] = useState('1');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const parsedQty = Number(quantity.replace(',', '.'));
    const safeQty = !Number.isNaN(parsedQty) && parsedQty > 0 ? parsedQty : 1;

    onAdd({
      name: trimmedName,
      category,
      brand: brand.trim() || 'Genérico',
      format: format.trim() || '1 unidad',
      quantity: safeQty,
    });

    setName('');
    setBrand('');
    setFormat('');
    setQuantity('1');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-product-title"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-[#E5E8E3] max-h-[90dvh] flex flex-col">
        <div className="sm:hidden w-10 h-1.5 bg-[#D3D9D4] rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#ECEFEA]">
          <h2
            id="add-product-title"
            className="text-base font-bold text-[#141916]"
          >
            Agregar producto nuevo
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#5A655E] hover:bg-[#F2F4F1]"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          <div>
            <label
              htmlFor="new-prod-name"
              className="block text-xs font-medium text-[#46514A] mb-1.5"
            >
              Nombre del producto *
            </label>
            <input
              id="new-prod-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Tomate larga vida, Agua mineral..."
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F7F8F6] border border-[#DCE1DC] text-sm text-[#141916] focus:bg-white focus:outline-none focus:border-[#157A4C]"
            />
          </div>

          <div>
            <label
              htmlFor="new-prod-cat"
              className="block text-xs font-medium text-[#46514A] mb-1.5"
            >
              Categoría
            </label>
            <select
              id="new-prod-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F7F8F6] border border-[#DCE1DC] text-sm text-[#141916] focus:bg-white focus:outline-none focus:border-[#157A4C]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
              <option value="Otros">Otros</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-prod-brand"
                className="block text-xs font-medium text-[#46514A] mb-1.5"
              >
                Marca
              </label>
              <input
                id="new-prod-brand"
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Ej: Genérico, Colun..."
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F7F8F6] border border-[#DCE1DC] text-sm text-[#141916] focus:bg-white focus:outline-none focus:border-[#157A4C]"
              />
            </div>

            <div>
              <label
                htmlFor="new-prod-qty"
                className="block text-xs font-medium text-[#46514A] mb-1.5"
              >
                Cantidad
              </label>
              <input
                id="new-prod-qty"
                type="text"
                inputMode="decimal"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F7F8F6] border border-[#DCE1DC] font-mono text-sm tabular-nums text-[#141916] focus:bg-white focus:outline-none focus:border-[#157A4C]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="new-prod-format"
              className="block text-xs font-medium text-[#46514A] mb-1.5"
            >
              Formato / Gramaje (opcional)
            </label>
            <input
              id="new-prod-format"
              type="text"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              placeholder="Ej: 1 kg, 500 g, Botella 1,5 L..."
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F7F8F6] border border-[#DCE1DC] text-sm text-[#141916] focus:bg-white focus:outline-none focus:border-[#157A4C]"
            />
          </div>

          <div className="pt-2 flex items-center gap-3 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[46px] rounded-xl border border-[#DCE1DC] text-sm font-medium text-[#3C4740] hover:bg-[#F5F7F4]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[46px] rounded-xl bg-[#157A4C] text-white text-sm font-semibold flex items-center justify-center gap-1.5 hover:bg-[#10633D] active:scale-[0.98] transition-all"
            >
              <Plus className="w-4 h-4" />
              Agregar a la lista
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
