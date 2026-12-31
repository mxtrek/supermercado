import { ExportLineItem, SupermarketPriceEntry } from '../types';
import { formatQty, getTodayStamp } from './exportUtils';

export function formatClp(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '—';
  }
  const rounded = Math.round(amount);
  return `$${rounded.toLocaleString('es-CL')}`;
}

export function buildSearchQuery(item: ExportLineItem): string {
  const brandLower = item.brand.toLowerCase();
  const isGeneric =
    brandLower.includes('genérico') ||
    brandLower.includes('marca tienda') ||
    brandLower.includes('/');
  if (isGeneric) {
    return item.name;
  }
  return `${item.name} ${item.brand}`.trim();
}

export function getLiderSearchUrl(item: ExportLineItem): string {
  return `https://www.lider.cl/supermercado/search?query=${encodeURIComponent(
    buildSearchQuery(item)
  )}`;
}

export function getSantaIsabelSearchUrl(item: ExportLineItem): string {
  return `https://www.santaisabel.cl/busqueda?ft=${encodeURIComponent(
    buildSearchQuery(item)
  )}`;
}

export interface PriceComparisonSummary {
  liderTotal: number;
  santaIsabelTotal: number;
  smartSplitTotal: number;
  liderPricedCount: number;
  santaIsabelPricedCount: number;
  bothPricedCount: number;
  liderCheaperCount: number;
  santaIsabelCheaperCount: number;
  tieCount: number;
  savingsVsExpensive: number;
  cheaperSingleStore: 'lider' | 'santaIsabel' | 'tie' | null;
}

export function computePriceSummary(
  items: ExportLineItem[],
  prices: Record<string, SupermarketPriceEntry>
): PriceComparisonSummary {
  let liderTotal = 0;
  let santaIsabelTotal = 0;
  let smartSplitTotal = 0;
  let liderPricedCount = 0;
  let santaIsabelPricedCount = 0;
  let bothPricedCount = 0;
  let liderCheaperCount = 0;
  let santaIsabelCheaperCount = 0;
  let tieCount = 0;

  for (const item of items) {
    const p = prices[item.id];
    const lider = p?.liderPrice ?? null;
    const santa = p?.santaIsabelPrice ?? null;

    if (lider !== null && lider > 0) {
      liderPricedCount++;
      liderTotal += lider * item.quantity;
    }
    if (santa !== null && santa > 0) {
      santaIsabelPricedCount++;
      santaIsabelTotal += santa * item.quantity;
    }

    if (lider !== null && lider > 0 && santa !== null && santa > 0) {
      bothPricedCount++;
      if (lider < santa) {
        liderCheaperCount++;
        smartSplitTotal += lider * item.quantity;
      } else if (santa < lider) {
        santaIsabelCheaperCount++;
        smartSplitTotal += santa * item.quantity;
      } else {
        tieCount++;
        smartSplitTotal += lider * item.quantity;
      }
    } else if (lider !== null && lider > 0) {
      smartSplitTotal += lider * item.quantity;
    } else if (santa !== null && santa > 0) {
      smartSplitTotal += santa * item.quantity;
    }
  }

  let cheaperSingleStore: 'lider' | 'santaIsabel' | 'tie' | null = null;
  let savingsVsExpensive = 0;

  if (bothPricedCount > 0) {
    if (liderTotal < santaIsabelTotal) {
      cheaperSingleStore = 'lider';
    } else if (santaIsabelTotal < liderTotal) {
      cheaperSingleStore = 'santaIsabel';
    } else {
      cheaperSingleStore = 'tie';
    }
    const maxSingle = Math.max(liderTotal, santaIsabelTotal);
    savingsVsExpensive = Math.max(0, Math.round(maxSingle - smartSplitTotal));
  }

  return {
    liderTotal: Math.round(liderTotal),
    santaIsabelTotal: Math.round(santaIsabelTotal),
    smartSplitTotal: Math.round(smartSplitTotal),
    liderPricedCount,
    santaIsabelPricedCount,
    bothPricedCount,
    liderCheaperCount,
    santaIsabelCheaperCount,
    tieCount,
    savingsVsExpensive,
    cheaperSingleStore,
  };
}

export function buildPriceComparisonWhatsAppText(
  listTitle: string,
  items: ExportLineItem[],
  prices: Record<string, SupermarketPriceEntry>
): string {
  const { displayDate } = getTodayStamp();
  const summary = computePriceSummary(items, prices);

  const lines: string[] = [
    `*Comparativa Lider vs Santa Isabel* (${displayDate})`,
    `${listTitle.trim() || 'Lista de Supermercado'} · ${items.length} productos`,
    '',
    `• Total Lider (${summary.liderPricedCount}/${items.length}): *${formatClp(summary.liderTotal)}*`,
    `• Total Santa Isabel (${summary.santaIsabelPricedCount}/${items.length}): *${formatClp(summary.santaIsabelTotal)}*`,
  ];

  if (summary.bothPricedCount > 0) {
    lines.push(
      `• Compra inteligente (mejor precio c/u): *${formatClp(summary.smartSplitTotal)}*`
    );
    if (summary.savingsVsExpensive > 0) {
      lines.push(`• Ahorro estimado: *${formatClp(summary.savingsVsExpensive)}*`);
    }
  }

  lines.push('');

  for (const item of items) {
    const p = prices[item.id];
    const l = p?.liderPrice ?? null;
    const s = p?.santaIsabelPrice ?? null;
    if (l === null && s === null) continue;

    let winner = '';
    if (l !== null && s !== null) {
      winner = l < s ? ' -> Conviene Lider' : s < l ? ' -> Conviene Santa Isabel' : ' -> Igual';
    }
    lines.push(
      `• ${formatQty(item.quantity)}x ${item.name} | Lider: ${formatClp(l)} | Sta. Isabel: ${formatClp(s)}${winner}`
    );
  }

  return lines.join('\n').slice(0, 3500);
}
