import React, { useState, useEffect } from 'react';
import { X, FileUp, CheckCircle2, Ban } from 'lucide-react';
import { ParsedPdfResult } from '../utils/pdfImport';

interface ImportPdfSheetProps {
  isOpen: boolean;
  filename: string;
  parsed: ParsedPdfResult | null;
  totalCatalogCount: number;
  onConfirm: (markRestAsDoNotBuy: boolean) => void;
  onClose: () => void;
}

export const ImportPdfSheet: React.FC<ImportPdfSheetProps> = ({
  isOpen,
  filename,
  parsed,
  totalCatalogCount,
  onConfirm,
  onClose,
}) => {
  const [markRestAsDoNotBuy, setMarkRestAsDoNotBuy] = useState(false);

  useEffect(() => {
    if (!parsed) return;
    // If the PDF already contains explicit "No comprar" IDs, default to exact restore;
    // otherwise default to marking all products not in the PDF as "No comprar".
    setMarkRestAsDoNotBuy(parsed.doNotBuyIds.length === 0);
  }, [parsed]);

  if (!isOpen || !parsed) return null;

  const buyCount = parsed.buyItems.length;
  const savedSkipCount = parsed.doNotBuyIds.length;
  const totalAfterCustom = totalCatalogCount + parsed.customProducts.length;
  const restAsSkipCount = Math.max(0, totalAfterCustom - buyCount);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-pdf-title"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-[#E5E8E3] max-h-[90dvh] flex flex-col">
        <div className="sm:hidden w-10 h-1.5 bg-[#D3D9D4] rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#ECEFEA]">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileUp className="w-5 h-5 text-[#157A4C] shrink-0" />
            <div className="min-w-0">
              <h2
                id="import-pdf-title"
                className="text-base font-bold text-[#141916]"
              >
                Cargar lista desde PDF
              </h2>
              <p className="font-mono text-[11px] text-[#5A655E] truncate">
                {filename}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#5A655E] hover:bg-[#F2F4F1]"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto pb-safe">
          {/* Detected summary */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-[#F2F9F5] border border-[#B7DEC9]">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#157A4C]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Se compran</span>
              </div>
              <p className="mt-1 font-mono text-2xl font-bold text-[#141916] tabular-nums">
                {buyCount}
              </p>
              <p className="text-[11px] text-[#46594E]">
                En verde con cantidades
              </p>
            </div>

            <div className="p-3 rounded-xl bg-[#FDF2F2] border border-[#EBC0C0]">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C]">
                <Ban className="w-4 h-4 shrink-0" />
                <span>No comprar</span>
              </div>
              <p className="mt-1 font-mono text-2xl font-bold text-[#7F1D1D] tabular-nums">
                {markRestAsDoNotBuy ? restAsSkipCount : savedSkipCount}
              </p>
              <p className="text-[11px] text-[#8C4545]">
                Marcados en rojo
              </p>
            </div>
          </div>

          {/* Mode selection */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#46514A]">
              ¿Cómo quieres marcar los productos que no están en el PDF?
            </p>

            {savedSkipCount > 0 && (
              <button
                type="button"
                onClick={() => setMarkRestAsDoNotBuy(false)}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                  !markRestAsDoNotBuy
                    ? 'bg-[#F2F9F5] border-[#157A4C]'
                    : 'bg-white border-[#DCE1DC] hover:bg-[#F7F8F6]'
                }`}
              >
                <p className="text-sm font-semibold text-[#141916]">
                  Restaurar exacto ({buyCount} verde · {savedSkipCount} rojo)
                </p>
                <p className="mt-0.5 text-xs text-[#5A655E]">
                  Mantiene solo los que ya habías marcado como No comprar y deja el resto sin marcar.
                </p>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMarkRestAsDoNotBuy(true)}
              className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                markRestAsDoNotBuy
                  ? 'bg-[#F2F9F5] border-[#157A4C]'
                  : 'bg-white border-[#DCE1DC] hover:bg-[#F7F8F6]'
              }`}
            >
              <p className="text-sm font-semibold text-[#141916]">
                Marcar todo el resto como &ldquo;No comprar&rdquo;
              </p>
              <p className="mt-0.5 text-xs text-[#5A655E]">
                Pone en verde los {buyCount} productos del PDF y en rojo los {restAsSkipCount} restantes.
              </p>
            </button>

            {savedSkipCount === 0 && (
              <button
                type="button"
                onClick={() => setMarkRestAsDoNotBuy(false)}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                  !markRestAsDoNotBuy
                    ? 'bg-[#F2F9F5] border-[#157A4C]'
                    : 'bg-white border-[#DCE1DC] hover:bg-[#F7F8F6]'
                }`}
              >
                <p className="text-sm font-semibold text-[#141916]">
                  Solo marcar los del PDF en verde
                </p>
                <p className="mt-0.5 text-xs text-[#5A655E]">
                  Carga los {buyCount} productos para comprar y deja el resto sin marcar.
                </p>
              </button>
            )}
          </div>

          <div className="pt-1 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[46px] rounded-xl border border-[#DCE1DC] text-sm font-medium text-[#3C4740] hover:bg-[#F5F7F4]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => onConfirm(markRestAsDoNotBuy)}
              className="flex-1 min-h-[46px] rounded-xl bg-[#157A4C] text-white text-sm font-semibold hover:bg-[#10633D] active:scale-[0.98] transition-all"
            >
              Aplicar a mi lista
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
