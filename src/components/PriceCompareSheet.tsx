import React, { useState, useMemo } from 'react';
import {
  X,
  Scale,
  Search,
  ExternalLink,
  Loader2,
  MessageCircle,
  Trash2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  ExportLineItem,
  SupermarketPriceEntry,
  GroundedSource,
} from '../types';
import { formatQty, getWhatsAppUrl } from '../utils/exportUtils';
import {
  formatClp,
  getLiderSearchUrl,
  getSantaIsabelSearchUrl,
  computePriceSummary,
  buildPriceComparisonWhatsAppText,
} from '../utils/priceUtils';

interface PriceCompareSheetProps {
  isOpen: boolean;
  listTitle: string;
  items: ExportLineItem[];
  prices: Record<string, SupermarketPriceEntry>;
  onUpdatePrice: (
    productId: string,
    store: 'lider' | 'santaIsabel',
    value: number | null,
    note?: string
  ) => void;
  onBatchUpdatePrices: (
    updates: Array<{
      id: string;
      liderPrice: number | null;
      santaIsabelPrice: number | null;
      liderNote?: string;
      santaIsabelNote?: string;
    }>
  ) => void;
  onClearPrices: () => void;
  onClose: () => void;
}

export const PriceCompareSheet: React.FC<PriceCompareSheetProps> = ({
  isOpen,
  listTitle,
  items,
  prices,
  onUpdatePrice,
  onBatchUpdatePrices,
  onClearPrices,
  onClose,
}) => {
  const [isSearching, setIsSearching] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'info' | 'error' | 'success';
    text: string;
  } | null>(null);
  const [sources, setSources] = useState<GroundedSource[]>([]);
  const [confirmClear, setConfirmClear] = useState(false);

  const summary = useMemo(
    () => computePriceSummary(items, prices),
    [items, prices]
  );

  const whatsappUrl = useMemo(() => {
    const text = buildPriceComparisonWhatsAppText(listTitle, items, prices);
    return getWhatsAppUrl(text);
  }, [listTitle, items, prices]);

  if (!isOpen) return null;

  const handleAutoLookup = async () => {
    if (items.length === 0 || isSearching) return;

    setIsSearching(true);
    setStatusMessage(null);
    setSources([]);

    const batchSize = 6;
    const allSources = new Map<string, GroundedSource>();
    let foundAnyPrice = 0;

    try {
      for (let i = 0; i < items.length; i += batchSize) {
        const batch = items.slice(i, i + batchSize);
        setProgressText(
          `Consultando ${Math.min(i + batch.length, items.length)} de ${items.length} productos...`
        );

        const response = await fetch('/api/compare-prices', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: batch.map((it) => ({
              id: it.id,
              name: it.name,
              brand: it.brand,
              format: it.format,
              quantity: it.quantity,
            })),
          }),
        });

        const contentType = response.headers.get('content-type') ?? '';

        if (response.status === 404 || !contentType.includes('application/json')) {
          setStatusMessage({
            type: 'info',
            text: 'La búsqueda automática online requiere el servidor activo (AI Studio / Cloud Run). Aquí puedes tocar Lider.cl o SantaIsabel.cl en cada producto para ver el precio y anotarlo.',
          });
          return;
        }

        const data = (await response.json()) as {
          results?: Array<{
            id: string;
            liderPrice: number | null;
            santaIsabelPrice: number | null;
            liderNote?: string;
            santaIsabelNote?: string;
          }>;
          sources?: GroundedSource[];
          error?: string;
        };

        if (!response.ok) {
          setStatusMessage({
            type: 'error',
            text:
              data.error ||
              'No se pudieron obtener los precios online en este momento.',
          });
          return;
        }

        if (Array.isArray(data.results)) {
          const updates = data.results.filter(
            (r) => r.liderPrice !== null || r.santaIsabelPrice !== null
          );
          foundAnyPrice += updates.length;
          if (updates.length > 0) {
            onBatchUpdatePrices(updates);
          }
        }

        if (Array.isArray(data.sources)) {
          for (const src of data.sources) {
            if (src.url) {
              allSources.set(src.url, src);
            }
          }
        }
      }

      setSources(Array.from(allSources.values()));
      if (foundAnyPrice > 0) {
        setStatusMessage({
          type: 'success',
          text: `Se encontraron precios de referencia para ${foundAnyPrice} de ${items.length} productos. Puedes editar cualquier valor a mano.`,
        });
      } else {
        setStatusMessage({
          type: 'info',
          text: 'No se encontraron precios exactos en los resultados web. Usa los enlaces directos a Lider.cl y SantaIsabel.cl en cada producto.',
        });
      }
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'No se pudo conectar con el servicio de búsqueda. Puedes abrir Lider.cl y SantaIsabel.cl directamente desde cada producto.',
      });
    } finally {
      setIsSearching(false);
      setProgressText('');
    }
  };

  const handlePriceInput = (
    productId: string,
    store: 'lider' | 'santaIsabel',
    raw: string
  ) => {
    const digits = raw.replace(/[^0-9]/g, '');
    if (!digits) {
      onUpdatePrice(productId, store, null);
      return;
    }
    const parsed = Number(digits);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onUpdatePrice(productId, store, parsed);
    }
  };

  const hasAnyPrice =
    summary.liderPricedCount > 0 || summary.santaIsabelPricedCount > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-prices-title"
    >
      <div className="w-full sm:max-w-3xl bg-[#F7F8F6] rounded-t-3xl sm:rounded-2xl shadow-2xl border border-[#DCE1DC] h-[94dvh] sm:h-[90dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white px-4 sm:px-5 py-3.5 border-b border-[#E5E8E3] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Scale className="w-5 h-5 text-[#157A4C] shrink-0" />
            <div className="min-w-0">
              <h2
                id="compare-prices-title"
                className="text-sm sm:text-base font-bold text-[#141916] truncate"
              >
                Comparar Lider vs Santa Isabel
              </h2>
              <p className="text-xs text-[#5A655E] truncate">
                {items.length}{' '}
                {items.length === 1 ? 'producto' : 'productos'} en tu lista de compra
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] -mr-1.5 flex items-center justify-center rounded-xl text-[#5A655E] hover:bg-[#F2F4F1]"
            aria-label="Cerrar comparador"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4">
          {/* 3-Card Totals Dashboard */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div
              className={`rounded-2xl border p-3.5 ${
                summary.cheaperSingleStore === 'lider'
                  ? 'bg-[#EFF5FC] border-[#96BFEF]'
                  : 'bg-white border-[#E5E8E3]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-bold text-[#0057B8]">Lider</span>
                <span className="font-mono text-[11px] text-[#5A655E] tabular-nums">
                  {summary.liderPricedCount}/{items.length} precios
                </span>
              </div>
              <p className="mt-1 font-mono text-xl font-bold text-[#141916] tabular-nums">
                {summary.liderPricedCount > 0 ? formatClp(summary.liderTotal) : '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-[#46514A]">
                {summary.cheaperSingleStore === 'lider'
                  ? 'Más conveniente en 1 tienda'
                  : summary.liderCheaperCount > 0
                    ? `Gana en ${summary.liderCheaperCount} ítems`
                    : 'Ingresa o busca precios'}
              </p>
            </div>

            <div
              className={`rounded-2xl border p-3.5 ${
                summary.cheaperSingleStore === 'santaIsabel'
                  ? 'bg-[#FDF2F4] border-[#EAA6B1]'
                  : 'bg-white border-[#E5E8E3]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-bold text-[#C8102E]">
                  Santa Isabel
                </span>
                <span className="font-mono text-[11px] text-[#5A655E] tabular-nums">
                  {summary.santaIsabelPricedCount}/{items.length} precios
                </span>
              </div>
              <p className="mt-1 font-mono text-xl font-bold text-[#141916] tabular-nums">
                {summary.santaIsabelPricedCount > 0
                  ? formatClp(summary.santaIsabelTotal)
                  : '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-[#46514A]">
                {summary.cheaperSingleStore === 'santaIsabel'
                  ? 'Más conveniente en 1 tienda'
                  : summary.santaIsabelCheaperCount > 0
                    ? `Gana en ${summary.santaIsabelCheaperCount} ítems`
                    : 'Ingresa o busca precios'}
              </p>
            </div>

            <div className="rounded-2xl border border-[#B7DEC9] bg-[#F2F9F5] p-3.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-bold text-[#157A4C]">
                  Compra inteligente
                </span>
                {summary.savingsVsExpensive > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-[#157A4C] tabular-nums">
                    -{formatClp(summary.savingsVsExpensive)}
                  </span>
                )}
              </div>
              <p className="mt-1 font-mono text-xl font-bold text-[#141916] tabular-nums">
                {hasAnyPrice ? formatClp(summary.smartSplitTotal) : '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-[#325E46]">
                {summary.savingsVsExpensive > 0
                  ? `Ahorras ${formatClp(summary.savingsVsExpensive)} combinando ambos`
                  : 'Elige el menor precio en cada ítem'}
              </p>
            </div>
          </div>

          {/* Automatic Lookup Action */}
          <div className="bg-white rounded-2xl border border-[#E5E8E3] p-3.5 sm:p-4 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#141916]">
                  Búsqueda automática de precios (Chile CLP)
                </p>
                <p className="text-xs text-[#5A655E]">
                  Consulta precios referenciales en lider.cl y santaisabel.cl o
                  ingresa los valores exactos manualmente abajo.
                </p>
              </div>
              <button
                type="button"
                disabled={isSearching || items.length === 0}
                onClick={handleAutoLookup}
                className="min-h-[44px] px-4 rounded-xl bg-[#141916] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#26302A] disabled:opacity-50 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
              >
                {isSearching ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>{progressText || 'Buscando...'}</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 shrink-0" />
                    <span>Buscar precios online</span>
                  </>
                )}
              </button>
            </div>

            {statusMessage && (
              <div
                className={`p-3 rounded-xl text-xs flex items-start gap-2 leading-relaxed ${
                  statusMessage.type === 'success'
                    ? 'bg-[#F2F9F5] border border-[#B7DEC9] text-[#1D5438]'
                    : statusMessage.type === 'error'
                      ? 'bg-[#FDF2F2] border border-[#EBC0C0] text-[#8F1D1D]'
                      : 'bg-[#F4F6F4] border border-[#DCE1DC] text-[#3C4740]'
                }`}
              >
                {statusMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#157A4C]" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{statusMessage.text}</span>
              </div>
            )}
          </div>

          {/* Product-by-Product Comparison List */}
          <div className="space-y-2.5">
            {items.map((item) => {
              const entry = prices[item.id];
              const liderVal = entry?.liderPrice ?? null;
              const santaVal = entry?.santaIsabelPrice ?? null;

              const liderSubtotal =
                liderVal !== null ? Math.round(liderVal * item.quantity) : null;
              const santaSubtotal =
                santaVal !== null ? Math.round(santaVal * item.quantity) : null;

              let winner: 'lider' | 'santaIsabel' | 'tie' | null = null;
              let diffSubtotal = 0;
              if (liderSubtotal !== null && santaSubtotal !== null) {
                if (liderSubtotal < santaSubtotal) {
                  winner = 'lider';
                  diffSubtotal = santaSubtotal - liderSubtotal;
                } else if (santaSubtotal < liderSubtotal) {
                  winner = 'santaIsabel';
                  diffSubtotal = liderSubtotal - santaSubtotal;
                } else {
                  winner = 'tie';
                }
              }

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-[#E5E8E3] p-3.5 sm:p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#141916] leading-snug">
                        {item.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#5A655E]">
                        <span className="font-mono font-semibold text-[#141916] tabular-nums">
                          {formatQty(item.quantity)}x
                        </span>{' '}
                        · {item.brand} · {item.format}
                      </p>
                    </div>
                  </div>

                  {/* Two side-by-side store inputs with direct search links */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Lider Input */}
                    <div
                      className={`p-2.5 rounded-xl border transition-colors ${
                        winner === 'lider'
                          ? 'bg-[#EFF5FC] border-[#96BFEF]'
                          : 'bg-[#F7F8F6] border-[#E2E6E0]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <label
                          htmlFor={`lider-price-${item.id}`}
                          className="text-xs font-bold text-[#0057B8]"
                        >
                          Lider
                        </label>
                        <a
                          href={getLiderSearchUrl(item)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-medium text-[#0057B8] hover:underline inline-flex items-center gap-0.5 whitespace-nowrap"
                          aria-label={`Buscar ${item.name} en Lider.cl`}
                        >
                          <span>Ver web</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </div>

                      <div className="relative">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-[#5A655E]">
                          $
                        </span>
                        <input
                          id={`lider-price-${item.id}`}
                          type="text"
                          inputMode="numeric"
                          value={liderVal !== null ? String(liderVal) : ''}
                          onChange={(e) =>
                            handlePriceInput(item.id, 'lider', e.target.value)
                          }
                          placeholder="Precio u."
                          className="w-full min-h-[40px] pl-6 pr-2.5 rounded-lg bg-white border border-[#D4DCD6] font-mono text-sm font-semibold tabular-nums text-[#141916] placeholder:font-sans placeholder:font-normal placeholder:text-xs placeholder:text-[#8E9992] focus:outline-none focus:border-[#0057B8]"
                        />
                      </div>

                      {entry?.liderNote && (
                        <p className="mt-1 text-[10px] text-[#4C6584] truncate">
                          Ref: {entry.liderNote}
                        </p>
                      )}
                    </div>

                    {/* Santa Isabel Input */}
                    <div
                      className={`p-2.5 rounded-xl border transition-colors ${
                        winner === 'santaIsabel'
                          ? 'bg-[#FDF2F4] border-[#EAA6B1]'
                          : 'bg-[#F7F8F6] border-[#E2E6E0]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <label
                          htmlFor={`santa-price-${item.id}`}
                          className="text-xs font-bold text-[#C8102E]"
                        >
                          Santa Isabel
                        </label>
                        <a
                          href={getSantaIsabelSearchUrl(item)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-medium text-[#C8102E] hover:underline inline-flex items-center gap-0.5 whitespace-nowrap"
                          aria-label={`Buscar ${item.name} en SantaIsabel.cl`}
                        >
                          <span>Ver web</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </div>

                      <div className="relative">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-[#5A655E]">
                          $
                        </span>
                        <input
                          id={`santa-price-${item.id}`}
                          type="text"
                          inputMode="numeric"
                          value={santaVal !== null ? String(santaVal) : ''}
                          onChange={(e) =>
                            handlePriceInput(
                              item.id,
                              'santaIsabel',
                              e.target.value
                            )
                          }
                          placeholder="Precio u."
                          className="w-full min-h-[40px] pl-6 pr-2.5 rounded-lg bg-white border border-[#D4DCD6] font-mono text-sm font-semibold tabular-nums text-[#141916] placeholder:font-sans placeholder:font-normal placeholder:text-xs placeholder:text-[#8E9992] focus:outline-none focus:border-[#C8102E]"
                        />
                      </div>

                      {entry?.santaIsabelNote && (
                        <p className="mt-1 text-[10px] text-[#84454F] truncate">
                          Ref: {entry.santaIsabelNote}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Per-item winner summary */}
                  {winner && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                      <span
                        className={
                          winner === 'lider'
                            ? 'font-semibold text-[#0057B8]'
                            : winner === 'santaIsabel'
                              ? 'font-semibold text-[#C8102E]'
                              : 'font-medium text-[#5A655E]'
                        }
                      >
                        {winner === 'lider'
                          ? `Conviene Lider · Ahorras ${formatClp(diffSubtotal)}`
                          : winner === 'santaIsabel'
                            ? `Conviene Santa Isabel · Ahorras ${formatClp(diffSubtotal)}`
                            : 'Mismo precio en ambos'}
                      </span>

                      {item.quantity !== 1 && (
                        <span className="font-mono text-[11px] text-[#5A655E] tabular-nums">
                          Subtotales: {formatClp(liderSubtotal)} vs{' '}
                          {formatClp(santaSubtotal)}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Grounded Web Sources (when returned by Google Search) */}
          {sources.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#E5E8E3] p-4 space-y-2">
              <p className="text-xs font-semibold text-[#46514A]">
                Fuentes web consultadas ({sources.length})
              </p>
              <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs">
                {sources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#157A4C] hover:underline inline-flex items-center gap-1 max-w-[260px]"
                  >
                    <span className="truncate">{src.title || src.url}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Footer */}
        <div className="bg-white border-t border-[#E5E8E3] p-4 pb-safe shrink-0 flex flex-wrap items-center justify-between gap-2.5">
          {!confirmClear ? (
            <button
              type="button"
              disabled={!hasAnyPrice}
              onClick={() => setConfirmClear(true)}
              className="min-h-[44px] px-3.5 rounded-xl border border-[#DCE1DC] text-xs font-medium text-[#5A655E] hover:text-[#B91C1C] hover:border-[#EBC0C0] disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpiar precios</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px] px-3 rounded-xl bg-[#F2F4F1] text-xs font-medium text-[#3C4740]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearPrices();
                  setConfirmClear(false);
                }}
                className="min-h-[44px] px-3 rounded-xl bg-[#B91C1C] text-white text-xs font-semibold"
              >
                Borrar precios
              </button>
            </div>
          )}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex-1 sm:flex-none min-h-[46px] px-5 rounded-xl bg-[#157A4C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#10633D] active:scale-[0.98] transition-all whitespace-nowrap ${
              !hasAnyPrice ? 'pointer-events-none opacity-45' : ''
            }`}
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Enviar comparativa por WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
};
