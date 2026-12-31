import React, { useState } from 'react';
import {
  FileText,
  FileSpreadsheet,
  Printer,
  Trash2,
  Plus,
  Minus,
  ShoppingBasket,
  Share2,
  FileUp,
  Scale,
} from 'lucide-react';
import { CatalogProduct, CartEntry, ExportLineItem } from '../types';
import { formatQty, getEffectiveBrand } from '../utils/exportUtils';

interface SummaryPanelProps {
  listTitle: string;
  onListTitleChange: (title: string) => void;
  selectedItems: ExportLineItem[];
  productsById: Record<string, CatalogProduct>;
  entries: Record<string, CartEntry>;
  excelIncludeAll: boolean;
  onToggleExcelIncludeAll: (includeAll: boolean) => void;
  onQuantityChange: (productId: string, nextQty: number) => void;
  onExportPdf: () => void;
  onExportExcel: () => void;
  onImportPdf: () => void;
  onOpenCompare: () => void;
  onPrint: () => void;
  onClearList: () => void;
  onGoToCatalog?: () => void;
  isExporting: boolean;
}

export const SummaryPanel: React.FC<SummaryPanelProps> = ({
  listTitle,
  onListTitleChange,
  selectedItems,
  productsById,
  entries,
  excelIncludeAll,
  onToggleExcelIncludeAll,
  onQuantityChange,
  onExportPdf,
  onExportExcel,
  onImportPdf,
  onOpenCompare,
  onPrint,
  onClearList,
  onGoToCatalog,
  isExporting,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  const totalProducts = selectedItems.length;
  const totalUnits = selectedItems.reduce((sum, item) => sum + item.quantity, 0);

  // Group selected items by category preserving catalog order
  const grouped = new Map<string, ExportLineItem[]>();
  for (const item of selectedItems) {
    const bucket = grouped.get(item.category) ?? [];
    bucket.push(item);
    grouped.set(item.category, bucket);
  }

  return (
    <div className="space-y-4">
      {/* Export & Title Card */}
      <div className="bg-white rounded-2xl border border-[#E5E8E3] p-4 sm:p-5 space-y-4">
        <div>
          <label
            htmlFor="shopping-list-title"
            className="block text-xs font-medium text-[#5A655E] mb-1"
          >
            Nombre de la lista
          </label>
          <input
            id="shopping-list-title"
            type="text"
            value={listTitle}
            onChange={(e) => onListTitleChange(e.target.value)}
            placeholder="Lista de Supermercado"
            className="w-full min-h-[42px] px-3 rounded-xl bg-[#F7F8F6] border border-[#DCE1DC] text-sm font-semibold text-[#141916] focus:bg-white focus:outline-none focus:border-[#157A4C]"
          />
          <div className="mt-2 flex items-center gap-2 text-xs text-[#5A655E]">
            <span className="font-mono font-semibold text-[#141916] tabular-nums">
              {totalProducts}
            </span>
            <span>{totalProducts === 1 ? 'producto' : 'productos'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-[#141916] tabular-nums">
              {formatQty(totalUnits)}
            </span>
            <span>unidades totales</span>
          </div>
        </div>

        {/* Main PDF + Excel WhatsApp Export Buttons */}
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={totalProducts === 0 || isExporting}
            onClick={onExportPdf}
            className="w-full min-h-[48px] px-4 rounded-xl bg-[#B91C1C] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#991B1B] disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>PDF y enviar por WhatsApp</span>
            <Share2 className="w-3.5 h-3.5 opacity-80 shrink-0" />
          </button>

          <button
            type="button"
            disabled={(totalProducts === 0 && !excelIncludeAll) || isExporting}
            onClick={onExportExcel}
            className="w-full min-h-[48px] px-4 rounded-xl bg-[#157A4C] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#10633D] disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span>Excel y enviar por WhatsApp</span>
            <Share2 className="w-3.5 h-3.5 opacity-80 shrink-0" />
          </button>

          <button
            type="button"
            disabled={totalProducts === 0}
            onClick={onOpenCompare}
            className="w-full min-h-[46px] px-4 rounded-xl bg-white border border-[#CFD6D0] text-[#141916] text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#F5F7F4] disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <Scale className="w-4 h-4 text-[#0057B8] shrink-0" />
            <span>Comparar Lider vs Santa Isabel</span>
          </button>
        </div>

        {/* Excel Scope Toggle + Direct Print */}
        <div className="pt-2 border-t border-[#ECEFEA] flex flex-wrap items-center justify-between gap-2">
          <div
            className="inline-flex items-center p-0.5 rounded-lg bg-[#F0F2EF]"
            role="group"
            aria-label="Filas a incluir en Excel"
          >
            <button
              type="button"
              onClick={() => onToggleExcelIncludeAll(false)}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                !excelIncludeAll
                  ? 'bg-white text-[#141916] shadow-2xs'
                  : 'text-[#5A655E] hover:text-[#141916]'
              }`}
            >
              Excel: Solo elegidos
            </button>
            <button
              type="button"
              onClick={() => onToggleExcelIncludeAll(true)}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                excelIncludeAll
                  ? 'bg-white text-[#141916] shadow-2xs'
                  : 'text-[#5A655E] hover:text-[#141916]'
              }`}
            >
              Excel: Todos (117)
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onImportPdf}
              className="min-h-[36px] px-3 rounded-lg text-xs font-semibold text-[#157A4C] hover:bg-[#F2F9F5] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <FileUp className="w-3.5 h-3.5" />
              Cargar PDF
            </button>

            <button
              type="button"
              disabled={totalProducts === 0}
              onClick={onPrint}
              className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-[#3C4740] hover:bg-[#F2F4F1] disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir
            </button>
          </div>
        </div>
      </div>

      {/* Selected Items List */}
      {totalProducts === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5E8E3] p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F2F4F1] text-[#6E7A72] mx-auto flex items-center justify-center mb-3">
            <ShoppingBasket className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-[#141916]">
            Tu lista está vacía
          </h3>
          <p className="mt-1 text-xs text-[#5A655E] max-w-[240px] mx-auto leading-relaxed">
            Agrega productos desde el catálogo con el botón + y elige la marca
            que prefieras.
          </p>
          {onGoToCatalog && (
            <button
              type="button"
              onClick={onGoToCatalog}
              className="mt-4 min-h-[44px] px-5 rounded-xl bg-[#141916] text-white text-xs font-semibold hover:bg-[#26302A]"
            >
              Ver catálogo de productos
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E5E8E3] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#ECEFEA] flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#141916]">
              Productos seleccionados
            </h3>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Limpiar
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[34px] px-2.5 rounded-lg text-xs font-medium text-[#5A655E] bg-[#F2F4F1]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearList();
                    setConfirmClear(false);
                  }}
                  className="min-h-[34px] px-2.5 rounded-lg text-xs font-semibold text-white bg-[#B91C1C]"
                >
                  Sí, vaciar
                </button>
              </div>
            )}
          </div>

          <div className="divide-y divide-[#ECEFEA] lg:max-h-[calc(100vh-370px)] lg:overflow-y-auto">
            {Array.from(grouped.entries()).map(([category, catItems]) => (
              <div key={category} className="p-3.5 sm:p-4 space-y-2.5">
                <p className="text-xs font-semibold text-[#157A4C]">
                  {category}
                </p>
                <div className="space-y-2.5">
                  {catItems.map((item) => {
                    const product = productsById[item.id];
                    const brand = product
                      ? getEffectiveBrand(product, entries[item.id])
                      : item.brand;

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[#141916] leading-snug">
                            {item.name}
                          </p>
                          <p className="text-xs text-[#5A655E] truncate">
                            {brand} · {item.format}
                            {item.note ? ` · ${item.note}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center bg-[#F7F8F6] border border-[#E2E6E0] rounded-lg shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onQuantityChange(
                                item.id,
                                Math.max(
                                  0,
                                  Math.round((item.quantity - 1) * 100) / 100
                                )
                              )
                            }
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#26302A] hover:bg-[#EAECE9]"
                            aria-label={`Restar ${item.name}`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="min-w-[28px] text-center font-mono text-xs font-semibold text-[#141916] tabular-nums">
                            {formatQty(item.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onQuantityChange(
                                item.id,
                                Math.round((item.quantity + 1) * 100) / 100
                              )
                            }
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#157A4C] hover:bg-[#E7F4EC]"
                            aria-label={`Sumar ${item.name}`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
