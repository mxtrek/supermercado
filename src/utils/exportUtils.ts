import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { CatalogProduct, CartEntry, ExportLineItem } from '../types';
import {
  EmbeddedPdfPayload,
  PDF_METADATA_PREFIX,
  encodeUtf8Base64,
} from './pdfImport';

export function formatQty(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toString().replace('.', ',');
}

export function getEffectiveBrand(
  product: CatalogProduct,
  entry?: CartEntry
): string {
  if (!entry) return product.defaultBrand;
  if (entry.useCustomBrand) {
    const trimmed = entry.customBrand.trim();
    return trimmed.length > 0 ? trimmed : product.defaultBrand;
  }
  return entry.selectedBrand || product.defaultBrand;
}

export function buildExportItems(
  products: CatalogProduct[],
  entries: Record<string, CartEntry>,
  includeEmpty = false
): ExportLineItem[] {
  const items: ExportLineItem[] = [];

  for (const product of products) {
    const entry = entries[product.id];
    const quantity = entry?.doNotBuy ? 0 : (entry?.quantity ?? 0);

    if (!includeEmpty && (entry?.doNotBuy || quantity <= 0)) continue;

    items.push({
      id: product.id,
      category: product.category,
      name: product.name,
      brand: getEffectiveBrand(product, entry),
      format: product.format,
      quantity,
      note: entry?.note?.trim() ?? '',
    });
  }

  return items;
}

export function getTodayStamp(): { fileDate: string; displayDate: string } {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return {
    fileDate: `${yyyy}-${mm}-${dd}`,
    displayDate: `${dd}/${mm}/${yyyy}`,
  };
}

export function buildWhatsAppText(
  items: ExportLineItem[],
  listTitle: string,
  attachedFileName?: string
): string {
  const { displayDate } = getTodayStamp();
  const totalProducts = items.length;
  const totalUnits = items.reduce((acc, item) => acc + item.quantity, 0);

  const grouped = new Map<string, ExportLineItem[]>();
  for (const item of items) {
    const group = grouped.get(item.category) ?? [];
    group.push(item);
    grouped.set(item.category, group);
  }

  const lines: string[] = [
    `*${listTitle.trim() || 'Lista de Supermercado'}* (${displayDate})`,
    `Productos: ${totalProducts} · Total unidades: ${formatQty(totalUnits)}`,
  ];

  if (attachedFileName) {
    lines.push(`Archivo generado: ${attachedFileName}`);
  }

  lines.push('');

  for (const [category, catItems] of grouped.entries()) {
    lines.push(`*${category}*`);
    for (const item of catItems) {
      const qtyStr = formatQty(item.quantity);
      const noteStr = item.note ? ` [${item.note}]` : '';
      lines.push(`• ${qtyStr} x ${item.name} — ${item.brand} (${item.format})${noteStr}`);
    }
    lines.push('');
  }

  const fullText = lines.join('\n').trim();
  if (fullText.length <= 3500) {
    return fullText;
  }

  // Compact version if the list is very large for URL length limits
  const compact: string[] = [
    `*${listTitle.trim() || 'Lista de Supermercado'}* (${displayDate})`,
    `Productos: ${totalProducts} · Total unidades: ${formatQty(totalUnits)}`,
    attachedFileName ? `Adjunto archivo: ${attachedFileName}` : '',
    '',
  ].filter(Boolean);

  for (const item of items) {
    compact.push(`• ${formatQty(item.quantity)}x ${item.name} (${item.brand})`);
  }

  return compact.join('\n').slice(0, 3500);
}

export function getWhatsAppUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export const DEFAULT_AI_INSTRUCTIONS = [
  'Guia de analisis para IA (lista de supermercado en Chile, moneda CLP):',
  'Objetivo: comparar los precios actuales de cada producto de la tabla entre Lider (lider.cl) y Santa Isabel (santaisabel.cl).',
  'Reglas de comparacion:',
  '1. Respeta la marca preferente y el formato/gramaje indicado. Si dice Generico o Marca tienda, usa la opcion mas economica equivalente.',
  '2. No inventes precios ni aproximaciones: si no encuentras un producto en alguna tienda, indica "No encontrado".',
  '3. Calcula el precio unitario y el subtotal (precio x cantidad) en pesos chilenos (CLP) para cada producto en Lider y en Santa Isabel.',
  '4. Indica claramente en que supermercado conviene comprar cada producto y la diferencia en CLP.',
  '5. Entrega un resumen final con: total comprando todo en Lider, total comprando todo en Santa Isabel, total compra inteligente (eligiendo el menor precio por producto) y ahorro estimado.',
  '6. Si tienes acceso a busqueda web, incluye los enlaces verificados de los productos encontrados.',
].join('\n');

export interface PdfSnapshotOptions {
  entries: Record<string, CartEntry>;
  customProducts: CatalogProduct[];
  aiInstructions?: string;
}

export function createPdfFile(
  items: ExportLineItem[],
  listTitle: string,
  snapshot?: PdfSnapshotOptions
): { file: File; filename: string } {
  const { fileDate, displayDate } = getTodayStamp();
  const title = listTitle.trim() || 'Lista de Compras — Supermercado';
  const filename = `Lista_Supermercado_${fileDate}.pdf`;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const aiInstructions = snapshot?.aiInstructions?.trim() ?? '';

  if (snapshot) {
    const doNotBuyIds: string[] = [];
    for (const [id, entry] of Object.entries(snapshot.entries)) {
      if (entry.doNotBuy) {
        doNotBuyIds.push(id);
      }
    }

    const payload: EmbeddedPdfPayload = {
      v: 1,
      t: listTitle.trim() || 'Lista de Supermercado',
      b: items.map((item) => {
        const entry = snapshot.entries[item.id];
        return {
          id: item.id,
          q: item.quantity,
          ...(entry?.selectedBrand ? { sb: entry.selectedBrand } : {}),
          ...(entry?.customBrand ? { cb: entry.customBrand } : {}),
          ...(entry?.useCustomBrand ? { uc: true } : {}),
          ...(item.note ? { n: item.note } : {}),
        };
      }),
      s: doNotBuyIds,
      ...(snapshot.customProducts.length > 0
        ? {
            c: snapshot.customProducts.map((p) => ({
              id: p.id,
              cat: p.category,
              name: p.name,
              brand: p.defaultBrand,
              fmt: p.format,
            })),
          }
        : {}),
    };

    const encoded = encodeUtf8Base64(JSON.stringify(payload));
    const subjectText = aiInstructions
      ? 'Mi Super — Lista de Compras | Comparar precios Lider vs Santa Isabel (Chile CLP)'
      : 'Mi Super — Lista de Compras';

    doc.setProperties({
      title,
      subject: subjectText,
      keywords: `${PDF_METADATA_PREFIX}${encoded}`,
    });
  }

  const totalProducts = items.length;
  const totalUnits = items.reduce((acc, item) => acc + item.quantity, 0);

  // Header band
  doc.setFillColor(20, 25, 22);
  doc.rect(0, 0, 210, 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(title, 14, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(210, 224, 216);
  doc.text(
    `Fecha: ${displayDate}   |   Productos: ${totalProducts}   |   Unidades totales: ${formatQty(totalUnits)}`,
    14,
    19.5
  );

  const hasNotes = items.some((i) => i.note.length > 0);

  const head = hasNotes
    ? [['OK', 'ID', 'Categoría', 'Producto', 'Marca', 'Formato', 'Cant.', 'Nota']]
    : [['OK', 'ID', 'Categoría', 'Producto', 'Marca', 'Formato', 'Cant.']];

  const body = items.map((item) => {
    const baseRow = [
      '[  ]',
      item.id,
      item.category,
      item.name,
      item.brand,
      item.format,
      formatQty(item.quantity),
    ];
    return hasNotes ? [...baseRow, item.note] : baseRow;
  });

  autoTable(doc, {
    startY: 32,
    head,
    body,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [20, 25, 22],
      lineColor: [220, 225, 221],
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: [21, 122, 76],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8.5,
    },
    alternateRowStyles: {
      fillColor: [247, 248, 246],
    },
    columnStyles: hasNotes
      ? {
          0: { halign: 'center', cellWidth: 10 },
          1: { halign: 'center', cellWidth: 10 },
          2: { cellWidth: 28 },
          3: { cellWidth: 44, fontStyle: 'bold' },
          4: { cellWidth: 32 },
          5: { cellWidth: 28 },
          6: { halign: 'right', cellWidth: 13, fontStyle: 'bold' },
          7: { cellWidth: 22 },
        }
      : {
          0: { halign: 'center', cellWidth: 11 },
          1: { halign: 'center', cellWidth: 11 },
          2: { cellWidth: 32 },
          3: { cellWidth: 50, fontStyle: 'bold' },
          4: { cellWidth: 36 },
          5: { cellWidth: 31 },
          6: { halign: 'right', cellWidth: 15, fontStyle: 'bold' },
        },
    margin: { left: 12, right: 12, bottom: 16 },
    didDrawPage: (data) => {
      const pageCount = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(120, 130, 124);
      doc.text(
        `Mi Super — Lista de Compras · Página ${data.pageNumber} de ${pageCount}`,
        12,
        doc.internal.pageSize.getHeight() - 8
      );
    },
  });

  if (aiInstructions) {
    const lastPage = doc.getNumberOfPages();
    doc.setPage(lastPage);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5);

    const hiddenBlockText = [
      '=== INSTRUCCIONES PARA ANALISIS IA ===',
      aiInstructions,
      `Resumen de la lista: ${totalProducts} productos, ${formatQty(totalUnits)} unidades totales (${displayDate}).`,
      '=== FIN INSTRUCCIONES IA ===',
    ].join('\n');

    const lines = doc.splitTextToSize(hiddenBlockText, 186) as string[];
    const pageHeight = doc.internal.pageSize.getHeight();
    const lineHeight = 2.1;
    const blockHeight = lines.length * lineHeight;
    const startY = Math.max(28, pageHeight - 14 - blockHeight);

    doc.text(lines, 12, startY, {
      renderingMode: 'invisible',
      lineHeightFactor: 1.2,
    });
  }

  const blob = doc.output('blob');
  const file = new File([blob], filename, { type: 'application/pdf' });
  return { file, filename };
}

export function createExcelFile(
  items: ExportLineItem[],
  listTitle: string
): { file: File; filename: string } {
  const { fileDate, displayDate } = getTodayStamp();
  const filename = `Lista_Supermercado_${fileDate}.xlsx`;

  const sheetRows = items.map((item) => ({
    ID: item.id,
    Categoría: item.category,
    Producto: item.name,
    'Marca Seleccionada': item.brand,
    'Formato / Gramaje / Vol.': item.format,
    CANTIDAD: item.quantity,
    Notas: item.note,
  }));

  const worksheet = XLSX.utils.json_to_sheet(sheetRows);

  worksheet['!cols'] = [
    { wch: 6 },
    { wch: 24 },
    { wch: 42 },
    { wch: 30 },
    { wch: 28 },
    { wch: 11 },
    { wch: 24 },
  ];

  const workbook = XLSX.utils.book_new();
  const safeSheetName = (listTitle.trim() || `Lista ${displayDate}`)
    .replace(/[\\/?*[\]:]/g, '')
    .slice(0, 31);

  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    safeSheetName || 'Lista Compras'
  );

  const arrayBuffer = XLSX.write(workbook, {
    bookType: 'xlsx',
    type: 'array',
  });

  const blob = new Blob([arrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const file = new File([blob], filename, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  return { file, filename };
}

export function triggerFileDownload(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export interface ShareResult {
  mode: 'shared' | 'downloaded' | 'cancelled';
  filename: string;
  whatsappUrl: string;
  whatsappText: string;
}

export async function shareOrDownloadForWhatsApp(
  file: File,
  listTitle: string,
  items: ExportLineItem[]
): Promise<ShareResult> {
  const whatsappText = buildWhatsAppText(items, listTitle, file.name);
  const whatsappUrl = getWhatsAppUrl(whatsappText);

  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
  };

  if (
    typeof nav.share === 'function' &&
    typeof nav.canShare === 'function' &&
    nav.canShare({ files: [file] })
  ) {
    try {
      await nav.share({
        files: [file],
        title: listTitle.trim() || 'Lista de Supermercado',
        text: `Lista de compras (${items.length} productos) — ${file.name}`,
      });
      return {
        mode: 'shared',
        filename: file.name,
        whatsappUrl,
        whatsappText,
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return {
          mode: 'cancelled',
          filename: file.name,
          whatsappUrl,
          whatsappText,
        };
      }
      // Fall through to direct download + WhatsApp handoff if share blocked by sandbox/browser
    }
  }

  triggerFileDownload(file);
  return {
    mode: 'downloaded',
    filename: file.name,
    whatsappUrl,
    whatsappText,
  };
}
