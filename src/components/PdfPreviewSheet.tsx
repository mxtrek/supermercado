import React, { useState, useEffect } from 'react';
import {
  X,
  FileText,
  Share2,
  Download,
  Printer,
  MessageCircle,
  Copy,
  Check,
  Eye,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import { ExportLineItem } from '../types';
import {
  formatQty,
  getTodayStamp,
  triggerFileDownload,
} from '../utils/exportUtils';

interface PdfPreviewSheetProps {
  isOpen: boolean;
  listTitle: string;
  items: ExportLineItem[];
  file: File | null;
  whatsappUrl: string;
  whatsappText: string;
  includeAiInstructions: boolean;
  aiInstructions: string;
  onToggleAiInstructions: (enabled: boolean) => void;
  onAiInstructionsChange: (value: string) => void;
  onResetAiInstructions: () => void;
  onShareWhatsApp: () => Promise<'shared' | 'downloaded' | 'cancelled'>;
  onPrint: () => void;
  onClose: () => void;
}

export const PdfPreviewSheet: React.FC<PdfPreviewSheetProps> = ({
  isOpen,
  listTitle,
  items,
  file,
  whatsappUrl,
  whatsappText,
  includeAiInstructions,
  aiInstructions,
  onToggleAiInstructions,
  onAiInstructionsChange,
  onResetAiInstructions,
  onShareWhatsApp,
  onPrint,
  onClose,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'sheet' | 'native'>('sheet');
  const [isSharing, setIsSharing] = useState(false);
  const [downloadedForWa, setDownloadedForWa] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [showAiEditor, setShowAiEditor] = useState(false);

  useEffect(() => {
    if (!isOpen || !file) {
      setBlobUrl(null);
      setDownloadedForWa(false);
      setViewMode('sheet');
      setShowAiEditor(false);
      return;
    }

    const url = URL.createObjectURL(file);
    setBlobUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [isOpen, file]);

  if (!isOpen || !file) return null;

  const { displayDate } = getTodayStamp();
  const displayTitle = listTitle.trim() || 'Lista de Compras — Supermercado';
  const totalProducts = items.length;
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
  const hasNotes = items.some((item) => item.note.length > 0);

  const copyString = async (text: string, onDone: () => void) => {
    try {
      await navigator.clipboard.writeText(text);
      onDone();
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      onDone();
    }
  };

  const handleShareClick = async () => {
    setIsSharing(true);
    try {
      const mode = await onShareWhatsApp();
      if (mode === 'downloaded') {
        setDownloadedForWa(true);
      } else if (mode === 'shared') {
        onClose();
      }
    } finally {
      setIsSharing(false);
    }
  };

  const handleCopyText = () =>
    copyString(whatsappText, () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    });

  const handleCopyPrompt = () =>
    copyString(aiInstructions, () => {
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2200);
    });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-preview-title"
    >
      <div className="w-full sm:max-w-3xl bg-[#F2F4F1] rounded-t-3xl sm:rounded-2xl shadow-2xl border border-[#DCE1DC] h-[92dvh] sm:h-[88dvh] flex flex-col overflow-hidden">
        {/* Top Modal Header */}
        <div className="bg-white px-4 sm:px-5 py-3 border-b border-[#E5E8E3] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <FileText className="w-5 h-5 text-[#B91C1C] shrink-0" />
            <div className="min-w-0">
              <h2
                id="pdf-preview-title"
                className="text-sm sm:text-base font-bold text-[#141916] truncate"
              >
                Vista previa del PDF
              </h2>
              <p className="font-mono text-[11px] text-[#5A655E] truncate">
                {file.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Desktop toggle between instant mobile-safe sheet and native PDF embed */}
            <div className="hidden sm:inline-flex items-center p-0.5 rounded-lg bg-[#F0F2EF]">
              <button
                type="button"
                onClick={() => setViewMode('sheet')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  viewMode === 'sheet'
                    ? 'bg-white text-[#141916] shadow-2xs'
                    : 'text-[#5A655E] hover:text-[#141916]'
                }`}
              >
                Vista rápida
              </button>
              <button
                type="button"
                onClick={() => setViewMode('native')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                  viewMode === 'native'
                    ? 'bg-white text-[#141916] shadow-2xs'
                    : 'text-[#5A655E] hover:text-[#141916]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                PDF nativo
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] -mr-1.5 flex items-center justify-center rounded-xl text-[#5A655E] hover:bg-[#F2F4F1]"
              aria-label="Cerrar vista previa"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Hidden AI Instructions Control Strip */}
        <div className="bg-[#FAFBFA] border-b border-[#E5E8E3] px-4 sm:px-5 py-2.5 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none min-h-[34px]">
              <input
                type="checkbox"
                checked={includeAiInstructions}
                onChange={(e) => onToggleAiInstructions(e.target.checked)}
                className="w-4 h-4 rounded accent-[#157A4C] cursor-pointer"
              />
              <span className="text-xs font-semibold text-[#141916]">
                Incluir instrucciones ocultas para IA
              </span>
              <span className="hidden sm:inline text-xs text-[#5A655E]">
                · Lider vs Santa Isabel (no visibles al imprimir)
              </span>
            </label>

            <button
              type="button"
              onClick={() => setShowAiEditor((prev) => !prev)}
              className="min-h-[34px] px-2.5 rounded-lg text-xs font-medium text-[#157A4C] hover:bg-[#EDF5F0] inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>{showAiEditor ? 'Ocultar' : 'Ver / editar'}</span>
              {showAiEditor ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {showAiEditor && (
            <div className="mt-2.5 space-y-2 pb-1">
              <textarea
                value={aiInstructions}
                onChange={(e) => onAiInstructionsChange(e.target.value)}
                rows={4}
                disabled={!includeAiInstructions}
                aria-label="Instrucciones ocultas para análisis IA"
                className="w-full p-2.5 rounded-xl bg-white border border-[#DCE1DC] text-xs text-[#141916] leading-relaxed focus:outline-none focus:border-[#157A4C] disabled:opacity-50"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5A655E]">
                <span>
                  Se incrusta en la capa de texto invisible y metadatos del PDF.
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onResetAiInstructions}
                    className="min-h-[32px] px-2.5 rounded-lg border border-[#DCE1DC] bg-white text-[#3C4740] hover:bg-[#F2F4F1] inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restablecer</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className="min-h-[32px] px-2.5 rounded-lg border border-[#DCE1DC] bg-white text-[#141916] font-medium hover:bg-[#F2F4F1] inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    {copiedPrompt ? (
                      <>
                        <Check className="w-3 h-3 text-[#157A4C]" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copiar guía</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Document Preview Canvas */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-5">
          {viewMode === 'native' && blobUrl ? (
            <div className="w-full h-full min-h-[460px] bg-white rounded-xl border border-[#DCE1DC] overflow-hidden shadow-xs">
              <iframe
                src={blobUrl}
                title="Previsualización nativa de PDF"
                className="w-full h-full min-h-[460px] border-0"
              />
            </div>
          ) : (
            <div className="mx-auto max-w-[740px] bg-white rounded-xl border border-[#DCE1DC] shadow-sm overflow-hidden">
              {/* Matches exact jsPDF dark header band */}
              <div className="bg-[#141916] text-white px-4 sm:px-6 py-4">
                <h3 className="font-display text-base sm:text-lg font-bold leading-snug">
                  {displayTitle}
                </h3>
                <p className="mt-1 text-[11px] sm:text-xs text-[#D2E0D8] tabular-nums">
                  Fecha: {displayDate} &nbsp;|&nbsp; Productos: {totalProducts}{' '}
                  &nbsp;|&nbsp; Unidades totales: {formatQty(totalUnits)}
                </p>
              </div>

              {/* Matches exact jsPDF autoTable structure */}
              <div className="p-3 sm:p-5 overflow-x-auto">
                <table className="w-full border-collapse text-[11px] sm:text-xs">
                  <thead>
                    <tr className="bg-[#157A4C] text-white text-left">
                      <th className="py-2 px-1.5 border border-[#157A4C] text-center w-9">
                        OK
                      </th>
                      <th className="py-2 px-1.5 border border-[#157A4C] text-center w-9">
                        ID
                      </th>
                      <th className="py-2 px-2 border border-[#157A4C]">
                        Categoría
                      </th>
                      <th className="py-2 px-2 border border-[#157A4C]">
                        Producto
                      </th>
                      <th className="py-2 px-2 border border-[#157A4C]">
                        Marca
                      </th>
                      <th className="py-2 px-2 border border-[#157A4C]">
                        Formato
                      </th>
                      <th className="py-2 px-2 border border-[#157A4C] text-right w-14">
                        Cant.
                      </th>
                      {hasNotes && (
                        <th className="py-2 px-2 border border-[#157A4C]">
                          Nota
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => (
                      <tr
                        key={item.id}
                        className={idx % 2 === 1 ? 'bg-[#F7F8F6]' : 'bg-white'}
                      >
                        <td className="py-2 px-1.5 border border-[#DCE1DD] text-center font-mono text-[#5A655E]">
                          [&nbsp;&nbsp;]
                        </td>
                        <td className="py-2 px-1.5 border border-[#DCE1DD] text-center font-mono tabular-nums text-[#5A655E]">
                          {item.id}
                        </td>
                        <td className="py-2 px-2 border border-[#DCE1DD] text-[#3C4740]">
                          {item.category}
                        </td>
                        <td className="py-2 px-2 border border-[#DCE1DD] font-semibold text-[#141916]">
                          {item.name}
                        </td>
                        <td className="py-2 px-2 border border-[#DCE1DD] text-[#26302A]">
                          {item.brand}
                        </td>
                        <td className="py-2 px-2 border border-[#DCE1DD] text-[#46514A]">
                          {item.format}
                        </td>
                        <td className="py-2 px-2 border border-[#DCE1DD] text-right font-mono font-bold tabular-nums text-[#141916]">
                          {formatQty(item.quantity)}
                        </td>
                        {hasNotes && (
                          <td className="py-2 px-2 border border-[#DCE1DD] text-[#46514A]">
                            {item.note}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="mt-4 pt-2 border-t border-[#ECEFEA] flex items-center justify-between text-[10px] text-[#78827C]">
                  <span>Mi Super — Lista de Compras</span>
                  <span>Documento listo para compartir o imprimir</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Bar in Thumb Zone */}
        <div className="bg-white border-t border-[#E5E8E3] p-4 pb-safe shrink-0 space-y-2.5">
          {downloadedForWa ? (
            <div className="space-y-2.5">
              <div className="px-3.5 py-2.5 rounded-xl bg-[#F2F9F5] border border-[#C6E6D4] text-xs text-[#264D38]">
                <strong className="font-semibold text-[#141916]">
                  PDF descargado ({file.name}).
                </strong>{' '}
                Abre WhatsApp para enviar el resumen y adjuntar el archivo.
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#157A4C] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#10633D] active:scale-[0.98] transition-all whitespace-nowrap"
                >
                  <MessageCircle className="w-5 h-5 shrink-0" />
                  <span>Abrir WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyText}
                  className="min-h-[48px] px-3.5 rounded-xl border border-[#DCE1DC] bg-white text-xs font-semibold text-[#26302A] inline-flex items-center justify-center gap-1.5 hover:bg-[#F5F7F4] whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-[#157A4C]" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={isSharing}
              onClick={handleShareClick}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[#157A4C] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#10633D] disabled:opacity-50 active:scale-[0.98] transition-all whitespace-nowrap"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span>Compartir PDF por WhatsApp</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => triggerFileDownload(file)}
              className="min-h-[44px] px-3 rounded-xl border border-[#DCE1DC] bg-white text-xs font-semibold text-[#26302A] flex items-center justify-center gap-1.5 hover:bg-[#F5F7F4] whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>Descargar PDF</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                setTimeout(() => onPrint(), 150);
              }}
              className="min-h-[44px] px-3 rounded-xl border border-[#DCE1DC] bg-white text-xs font-semibold text-[#26302A] flex items-center justify-center gap-1.5 hover:bg-[#F5F7F4] whitespace-nowrap"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>Imprimir</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
