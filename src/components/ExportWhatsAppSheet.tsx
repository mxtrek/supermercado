import React, { useState } from 'react';
import {
  X,
  Check,
  Copy,
  Download,
  Printer,
  MessageCircle,
  FileText,
  FileSpreadsheet,
} from 'lucide-react';
import { ExportFormat } from '../types';

interface ExportWhatsAppSheetProps {
  isOpen: boolean;
  format: ExportFormat;
  filename: string;
  whatsappUrl: string;
  whatsappText: string;
  onDownloadAgain: () => void;
  onPrint?: () => void;
  onClose: () => void;
}

export const ExportWhatsAppSheet: React.FC<ExportWhatsAppSheetProps> = ({
  isOpen,
  format,
  filename,
  whatsappUrl,
  whatsappText,
  onDownloadAgain,
  onPrint,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const isPdf = format === 'pdf';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(whatsappText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback copy
      const area = document.createElement('textarea');
      area.value = whatsappText;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-sheet-title"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-[#E5E8E3] max-h-[90dvh] flex flex-col">
        <div className="sm:hidden w-10 h-1.5 bg-[#D3D9D4] rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#ECEFEA]">
          <div className="flex items-center gap-2.5 min-w-0">
            {isPdf ? (
              <FileText className="w-5 h-5 text-[#B91C1C] shrink-0" />
            ) : (
              <FileSpreadsheet className="w-5 h-5 text-[#157A4C] shrink-0" />
            )}
            <h2
              id="export-sheet-title"
              className="text-base font-bold text-[#141916] truncate"
            >
              {isPdf ? 'PDF listo para WhatsApp' : 'Excel listo para WhatsApp'}
            </h2>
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
          <div className="p-3.5 rounded-xl bg-[#F2F9F5] border border-[#C6E6D4]">
            <p className="text-sm font-semibold text-[#141916]">
              Archivo descargado en tu equipo
            </p>
            <p className="mt-0.5 font-mono text-xs text-[#2B5942] break-all">
              {filename}
            </p>
            <p className="mt-2 text-xs text-[#46594E] leading-relaxed">
              Toca el botón de WhatsApp abajo para enviar el listado escrito y
              adjuntar el archivo {isPdf ? 'PDF' : 'Excel (.xlsx)'} desde tus
              descargas.
            </p>
          </div>

          {/* Primary WhatsApp Direct Link (no window.open) */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[48px] px-4 rounded-xl bg-[#157A4C] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#10633D] active:scale-[0.98] transition-all"
          >
            <MessageCircle className="w-5 h-5 shrink-0" />
            Abrir WhatsApp y enviar lista
          </a>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onDownloadAgain}
              className="min-h-[44px] px-3 rounded-xl border border-[#DCE1DC] bg-white text-xs font-semibold text-[#26302A] flex items-center justify-center gap-1.5 hover:bg-[#F5F7F4]"
            >
              <Download className="w-4 h-4 shrink-0" />
              Descargar {isPdf ? 'PDF' : 'Excel'}
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] px-3 rounded-xl border border-[#DCE1DC] bg-white text-xs font-semibold text-[#26302A] flex items-center justify-center gap-1.5 hover:bg-[#F5F7F4]"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#157A4C] shrink-0" />
                  Texto copiado
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 shrink-0" />
                  Copiar texto
                </>
              )}
            </button>
          </div>

          {isPdf && onPrint && (
            <button
              type="button"
              onClick={() => {
                onClose();
                setTimeout(() => onPrint(), 150);
              }}
              className="w-full min-h-[44px] px-3 rounded-xl bg-[#F2F4F1] text-xs font-semibold text-[#26302A] flex items-center justify-center gap-2 hover:bg-[#E7EBE6]"
            >
              <Printer className="w-4 h-4 shrink-0" />
              Imprimir directo en papel / PDF del sistema
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
