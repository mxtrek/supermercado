import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Minus,
  ChevronDown,
  ChevronUp,
  Pencil,
  Trash2,
} from 'lucide-react';
import { CatalogProduct, CartEntry } from '../types';
import { formatQty, getEffectiveBrand } from '../utils/exportUtils';

interface ProductRowProps {
  product: CatalogProduct;
  entry?: CartEntry;
  onQuantityChange: (productId: string, nextQty: number) => void;
  onSelectBrand: (productId: string, brand: string) => void;
  onCustomBrandChange: (productId: string, customBrand: string) => void;
  onToggleCustomBrand: (productId: string, useCustom: boolean) => void;
  onNoteChange: (productId: string, note: string) => void;
  onDeleteCustomProduct?: (productId: string) => void;
}

export const ProductRow: React.FC<ProductRowProps> = ({
  product,
  entry,
  onQuantityChange,
  onSelectBrand,
  onCustomBrandChange,
  onToggleCustomBrand,
  onNoteChange,
  onDeleteCustomProduct,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [rawInput, setRawInput] = useState<string | null>(null);
  const customBrandInputRef = useRef<HTMLInputElement>(null);

  const quantity = entry?.quantity ?? 0;
  const isSelected = quantity > 0;
  const effectiveBrand = getEffectiveBrand(product, entry);
  const useCustomBrand = entry?.useCustomBrand ?? false;
  const selectedBrand = entry?.selectedBrand ?? product.defaultBrand;
  const customBrand = entry?.customBrand ?? '';
  const note = entry?.note ?? '';

  useEffect(() => {
    if (expanded && useCustomBrand && customBrandInputRef.current) {
      customBrandInputRef.current.focus();
    }
  }, [expanded, useCustomBrand]);

  const handleStep = (delta: number) => {
    const next = Math.max(0, Math.round((quantity + delta) * 100) / 100);
    setRawInput(null);
    onQuantityChange(product.id, next);
  };

  const handleDirectInputChange = (val: string) => {
    setRawInput(val);
    const normalized = val.replace(',', '.').trim();
    if (normalized === '') {
      onQuantityChange(product.id, 0);
      return;
    }
    const parsed = Number(normalized);
    if (!Number.isNaN(parsed) && parsed >= 0) {
      onQuantityChange(product.id, Math.round(parsed * 100) / 100);
    }
  };

  const handleInputBlur = () => {
    setRawInput(null);
  };

  const displayInputValue = rawInput !== null ? rawInput : formatQty(quantity);
  const hasMultipleBrands = product.brandOptions.length > 1;

  return (
    <div
      className={`rounded-2xl border transition-colors duration-150 ${
        isSelected
          ? 'bg-[#F2F9F5] border-[#B7DEC9]'
          : 'bg-white border-[#E5E8E3]'
      }`}
    >
      <div className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
        {/* Left: Product info + brand trigger */}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[11px] text-[#6E7A72] tabular-nums shrink-0">
              {product.id}
            </span>
            <h3 className="text-[15px] font-semibold text-[#141916] leading-snug break-words">
              {product.name}
            </h3>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A655E]">
            <span>{product.format}</span>
            {note && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#157A4C] font-medium truncate max-w-[180px]">
                  {note}
                </span>
              </>
            )}
          </div>

          {/* Interactive Brand Selector Trigger */}
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="mt-2 inline-flex items-center gap-1.5 min-h-[34px] -ml-1.5 px-1.5 py-1 rounded-lg text-left text-xs transition-colors hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#157A4C] max-w-full"
            aria-expanded={expanded}
          >
            <span className="text-[#6E7A72] shrink-0">Marca:</span>
            <span
              className={`font-medium truncate ${
                useCustomBrand && customBrand.trim()
                  ? 'text-[#157A4C]'
                  : 'text-[#26302A]'
              }`}
            >
              {effectiveBrand}
            </span>
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#5A655E] shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#5A655E] shrink-0" />
            )}
          </button>
        </div>

        {/* Right: Thumb-friendly Quantity Control */}
        <div className="shrink-0 flex items-center">
          {!isSelected ? (
            <button
              type="button"
              onClick={() => handleStep(1)}
              className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl bg-[#157A4C] text-white text-sm font-semibold flex items-center justify-center gap-1.5 hover:bg-[#10633D] active:scale-[0.97] transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#157A4C] whitespace-nowrap"
              aria-label={`Agregar ${product.name}`}
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden xs:inline sm:inline">Agregar</span>
            </button>
          ) : (
            <div className="flex items-center bg-white border border-[#B7DEC9] rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                className="min-w-[42px] min-h-[44px] flex items-center justify-center text-[#141916] hover:bg-[#F2F9F5] active:bg-[#E1F2E8] transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#157A4C]"
                aria-label={`Disminuir cantidad de ${product.name}`}
              >
                <Minus className="w-4 h-4" />
              </button>

              <input
                type="text"
                inputMode="decimal"
                value={displayInputValue}
                onChange={(e) => handleDirectInputChange(e.target.value)}
                onBlur={handleInputBlur}
                onFocus={(e) => e.currentTarget.select()}
                aria-label={`Cantidad de ${product.name}`}
                className="w-12 min-h-[44px] text-center font-mono text-sm font-semibold text-[#157A4C] tabular-nums bg-transparent focus:outline-none focus:bg-[#F7FBF9]"
              />

              <button
                type="button"
                onClick={() => handleStep(1)}
                className="min-w-[42px] min-h-[44px] flex items-center justify-center bg-[#157A4C] text-white hover:bg-[#10633D] active:scale-95 transition-all focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#157A4C]"
                aria-label={`Aumentar cantidad de ${product.name}`}
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Expandable Brand Selection + Manual Input + Quick Weight/Notes */}
      {expanded && (
        <div className="px-3.5 sm:px-4 pb-4 pt-3 border-t border-[#E5E8E3]/80 space-y-3">
          {/* Quick brand buttons from spreadsheet */}
          <div>
            <p className="text-xs font-medium text-[#5A655E] mb-2">
              Elegir marca sugerida o escribir otra:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {hasMultipleBrands && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleCustomBrand(product.id, false);
                    onSelectBrand(product.id, product.defaultBrand);
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                    !useCustomBrand && selectedBrand === product.defaultBrand
                      ? 'bg-[#141916] text-white'
                      : 'bg-[#F0F2EF] text-[#2B352F] hover:bg-[#E4E8E2]'
                  }`}
                >
                  Cualquiera ({product.brandOptions.length})
                </button>
              )}

              {product.brandOptions.map((option) => {
                const active = !useCustomBrand && selectedBrand === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      onToggleCustomBrand(product.id, false);
                      onSelectBrand(product.id, option);
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#157A4C] text-white'
                        : 'bg-[#F0F2EF] text-[#2B352F] hover:bg-[#E4E8E2]'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => onToggleCustomBrand(product.id, true)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  useCustomBrand
                    ? 'bg-[#157A4C] text-white'
                    : 'bg-white border border-[#CFD6D0] text-[#26302A] hover:bg-[#F5F7F4]'
                }`}
              >
                <Pencil className="w-3.5 h-3.5" />
                Otra marca
              </button>
            </div>
          </div>

          {/* Manual Brand Input */}
          {useCustomBrand && (
            <div>
              <label
                htmlFor={`custom-brand-${product.id}`}
                className="block text-xs font-medium text-[#5A655E] mb-1"
              >
                Escribe la marca a mano
              </label>
              <input
                ref={customBrandInputRef}
                id={`custom-brand-${product.id}`}
                type="text"
                value={customBrand}
                onChange={(e) => onCustomBrandChange(product.id, e.target.value)}
                placeholder={`Ej: ${product.brandOptions[0] || 'Marca preferida'}...`}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#B7DEC9] text-sm text-[#141916] placeholder:text-[#8E9992] focus:outline-none focus:ring-2 focus:ring-[#157A4C]/30 focus:border-[#157A4C]"
              />
            </div>
          )}

          {/* Quick Fractional Quantities for Weighable / kg items */}
          {product.isWeighable && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[#5A655E] mr-1">Cantidad rápida:</span>
              {[0.5, 1, 1.5, 2, 3].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setRawInput(null);
                    onQuantityChange(product.id, preset);
                  }}
                  className={`min-h-[36px] min-w-[44px] px-2.5 rounded-lg font-mono text-xs font-medium tabular-nums transition-colors ${
                    quantity === preset
                      ? 'bg-[#157A4C] text-white'
                      : 'bg-[#F0F2EF] text-[#26302A] hover:bg-[#E4E8E2]'
                  }`}
                >
                  {formatQty(preset)}
                </button>
              ))}
            </div>
          )}

          {/* Optional Note + Delete Custom Product */}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={note}
              onChange={(e) => onNoteChange(product.id, e.target.value)}
              placeholder="Nota opcional (ej: maduras, sin sal, oferta...)"
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-white border border-[#DCE1DC] text-xs text-[#141916] placeholder:text-[#8E9992] focus:outline-none focus:border-[#157A4C]"
            />
            {product.isCustom && onDeleteCustomProduct && (
              <button
                type="button"
                onClick={() => onDeleteCustomProduct(product.id)}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-[#F1C9C9] text-[#B91C1C] bg-white hover:bg-[#FEF2F2] flex items-center justify-center transition-colors"
                aria-label={`Eliminar ${product.name}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
