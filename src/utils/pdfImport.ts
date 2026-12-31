import { CatalogProduct } from '../types';

export interface EmbeddedPdfPayload {
  v: 1;
  t: string;
  b: Array<{
    id: string;
    q: number;
    sb?: string;
    cb?: string;
    uc?: boolean;
    n?: string;
  }>;
  s: string[];
  c?: Array<{
    id: string;
    cat: string;
    name: string;
    brand: string;
    fmt: string;
  }>;
}

export interface ParsedPdfResult {
  source: 'embedded' | 'table';
  listTitle?: string;
  buyItems: Array<{
    productId: string;
    quantity: number;
    selectedBrand?: string;
    customBrand?: string;
    useCustomBrand?: boolean;
    note?: string;
  }>;
  doNotBuyIds: string[];
  customProducts: CatalogProduct[];
}

export const PDF_METADATA_PREFIX = 'MISUPER_V1:';

export function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decodeUtf8Base64(base64: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

function bytesToLatin1(bytes: Uint8Array): string {
  let out = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    out += String.fromCharCode(...chunk);
  }
  return out;
}

function unescapePdfLiteral(raw: string): string {
  let result = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch !== '\\') {
      result += ch;
      continue;
    }
    const next = raw[i + 1];
    if (next === undefined) break;
    if (next === 'n') {
      result += '\n';
      i++;
    } else if (next === 'r') {
      result += '\r';
      i++;
    } else if (next === 't') {
      result += '\t';
      i++;
    } else if (next === '(' || next === ')' || next === '\\') {
      result += next;
      i++;
    } else if (/[0-7]/.test(next)) {
      const oct = raw.slice(i + 1, i + 4).match(/^[0-7]{1,3}/)?.[0] ?? next;
      result += String.fromCharCode(parseInt(oct, 8));
      i += oct.length;
    } else {
      result += next;
      i++;
    }
  }
  return result;
}

function decodeHexString(hex: string): string {
  const clean = hex.replace(/\s+/g, '');
  if (clean.length < 4) return '';
  // UTF-16BE BOM FEFF
  if (clean.toUpperCase().startsWith('FEFF')) {
    let out = '';
    for (let i = 4; i + 3 < clean.length; i += 4) {
      out += String.fromCharCode(parseInt(clean.slice(i, i + 4), 16));
    }
    return out;
  }
  let out = '';
  for (let i = 0; i + 1 < clean.length; i += 2) {
    out += String.fromCharCode(parseInt(clean.slice(i, i + 2), 16));
  }
  return out;
}

async function inflateBytes(compressed: Uint8Array): Promise<string | null> {
  if (typeof DecompressionStream === 'undefined') return null;
  for (const algo of ['deflate', 'deflate-raw'] as const) {
    try {
      const ds = new DecompressionStream(algo);
      const writer = ds.writable.getWriter();
      const copy = new Uint8Array(compressed.byteLength);
      copy.set(compressed);
      writer.write(copy);
      writer.close();
      const buffer = await new Response(ds.readable).arrayBuffer();
      return bytesToLatin1(new Uint8Array(buffer));
    } catch {
      // Try next algorithm
    }
  }
  return null;
}

function extractEmbeddedPayloadFromText(rawText: string): EmbeddedPdfPayload | null {
  // 1. Direct ASCII match (standard jsPDF output)
  const directMatch = rawText.match(/MISUPER_V1:([A-Za-z0-9+/=]+)/);
  if (directMatch?.[1]) {
    try {
      const json = decodeUtf8Base64(directMatch[1]);
      const parsed = JSON.parse(json) as EmbeddedPdfPayload;
      if (parsed && parsed.v === 1 && Array.isArray(parsed.b)) {
        return parsed;
      }
    } catch {
      // Fall through
    }
  }

  // 2. Hex-encoded /Keywords <FEFF...> (in case a PDF viewer re-saved metadata in UTF-16BE)
  const hexKeywords = rawText.match(/\/Keywords\s*<([0-9A-Fa-f\s]+)>/);
  if (hexKeywords?.[1]) {
    const decoded = decodeHexString(hexKeywords[1]);
    const innerMatch = decoded.match(/MISUPER_V1:([A-Za-z0-9+/=]+)/);
    if (innerMatch?.[1]) {
      try {
        const json = decodeUtf8Base64(innerMatch[1]);
        const parsed = JSON.parse(json) as EmbeddedPdfPayload;
        if (parsed && parsed.v === 1 && Array.isArray(parsed.b)) {
          return parsed;
        }
      } catch {
        // Fall through
      }
    }
  }

  return null;
}

function extractPdfStringsFromStream(streamText: string): string[] {
  const tokens: string[] = [];
  const regex = /\(((?:\\.|[^\\()])*)\)\s*Tj|\[((?:[^\]])*?)\]\s*TJ/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(streamText)) !== null) {
    if (match[1] !== undefined) {
      const val = unescapePdfLiteral(match[1]).trim();
      if (val) tokens.push(val);
    } else if (match[2] !== undefined) {
      const parts: string[] = [];
      const inner = /\(((?:\\.|[^\\()])*)\)/g;
      let innerMatch: RegExpExecArray | null;
      while ((innerMatch = inner.exec(match[2])) !== null) {
        parts.push(unescapePdfLiteral(innerMatch[1]));
      }
      const joined = parts.join('').trim();
      if (joined) tokens.push(joined);
    }
  }
  return tokens;
}

function parseLegacyTableTokens(
  tokens: string[],
  catalogProducts: CatalogProduct[]
): ParsedPdfResult | null {
  const byId = new Map<string, CatalogProduct>();
  for (const p of catalogProducts) {
    byId.set(p.id, p);
  }

  const buyItems: ParsedPdfResult['buyItems'] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    // Each table row in our PDF starts with "[  ]" followed by ID ("01".."117")
    if (token === '[  ]' || token === '[ ]') {
      const candidateId = tokens[i + 1]?.trim();
      if (!candidateId || !byId.has(candidateId) || seenIds.has(candidateId)) {
        continue;
      }

      // Look ahead until the next "[  ]" or footer to find the numeric quantity
      let endIdx = Math.min(tokens.length, i + 18);
      for (let j = i + 2; j < endIdx; j++) {
        if (
          tokens[j] === '[  ]' ||
          tokens[j] === '[ ]' ||
          tokens[j].startsWith('Mi Super —')
        ) {
          endIdx = j;
          break;
        }
      }

      const rowSlice = tokens.slice(i + 2, endIdx);
      // Find the rightmost pure numeric quantity token (e.g. "1", "2", "1,5", "0,5")
      let qty = 1;
      for (let k = rowSlice.length - 1; k >= 0; k--) {
        const candidate = rowSlice[k].replace(',', '.');
        if (/^\d+(\.\d+)?$/.test(candidate)) {
          const parsed = Number(candidate);
          if (parsed > 0 && parsed < 10000) {
            qty = parsed;
            break;
          }
        }
      }

      seenIds.add(candidateId);
      buyItems.push({
        productId: candidateId,
        quantity: qty,
      });
    }
  }

  if (buyItems.length === 0) return null;

  return {
    source: 'table',
    buyItems,
    doNotBuyIds: [],
    customProducts: [],
  };
}

export async function parsePdfShoppingList(
  file: File,
  catalogProducts: CatalogProduct[]
): Promise<ParsedPdfResult | null> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const rawText = bytesToLatin1(bytes);

  // Strategy 1: Lossless embedded metadata generated by Mi Super
  const embedded = extractEmbeddedPayloadFromText(rawText);
  if (embedded) {
    const customProducts: CatalogProduct[] = (embedded.c ?? []).map((item) => {
      const brandOptions = item.brand
        .split('/')
        .map((s) => s.trim())
        .filter(Boolean);
      return {
        id: item.id,
        category: item.cat,
        name: item.name,
        defaultBrand: item.brand,
        brandOptions: brandOptions.length > 0 ? brandOptions : ['Genérico'],
        format: item.fmt,
        isCustom: true,
      };
    });

    return {
      source: 'embedded',
      listTitle: embedded.t || undefined,
      buyItems: embedded.b.map((item) => ({
        productId: item.id,
        quantity: item.q,
        selectedBrand: item.sb,
        customBrand: item.cb,
        useCustomBrand: item.uc,
        note: item.n,
      })),
      doNotBuyIds: Array.isArray(embedded.s) ? embedded.s : [],
      customProducts,
    };
  }

  // Strategy 2: Parse uncompressed or Flate-compressed PDF content streams (for older PDFs)
  const collectedTokens: string[] = extractPdfStringsFromStream(rawText);

  if (collectedTokens.length < 4) {
    // Attempt to inflate any FlateDecode streams
    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let streamMatch: RegExpExecArray | null;
    while ((streamMatch = streamRegex.exec(rawText)) !== null) {
      const content = streamMatch[1];
      const streamBytes = new Uint8Array(content.length);
      for (let i = 0; i < content.length; i++) {
        streamBytes[i] = content.charCodeAt(i) & 0xff;
      }
      const inflated = await inflateBytes(streamBytes);
      if (inflated) {
        collectedTokens.push(...extractPdfStringsFromStream(inflated));
      }
    }
  }

  return parseLegacyTableTokens(collectedTokens, catalogProducts);
}
