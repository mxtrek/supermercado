import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface CompareRequestItem {
  id: string;
  name: string;
  brand: string;
  format: string;
  quantity: number;
}

interface CompareResultItem {
  id: string;
  liderPrice: number | null;
  santaIsabelPrice: number | null;
  liderNote?: string;
  santaIsabelNote?: string;
}

interface GroundedSource {
  url: string;
  title?: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function sanitizeClpPrice(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 50 && value <= 500000) {
    return Math.round(value);
  }
  if (typeof value === 'string') {
    const cleaned = value.replace(/[^0-9]/g, '');
    if (!cleaned) return null;
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed) && parsed >= 50 && parsed <= 500000) {
      return Math.round(parsed);
    }
  }
  return null;
}

function extractJsonBlock(rawText: string): unknown {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  try {
    return JSON.parse(trimmed);
  } catch {
    // Try fenced JSON block or first JSON object/array
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      try {
        return JSON.parse(fenced[1].trim());
      } catch {
        // continue
      }
    }
    const objMatch = trimmed.match(/\{[\s\S]*\}/);
    if (objMatch?.[0]) {
      try {
        return JSON.parse(objMatch[0]);
      } catch {
        // continue
      }
    }
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(getGeminiClient()) });
  });

  app.post('/api/compare-prices', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'No hay una clave GEMINI_API_KEY configurada en el servidor para buscar precios online.',
      });
      return;
    }

    const rawItems = req.body?.items;
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      res.status(400).json({ error: 'Debes enviar al menos un producto.' });
      return;
    }

    const items: CompareRequestItem[] = rawItems
      .slice(0, 12)
      .filter(
        (item): item is CompareRequestItem =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.name === 'string'
      )
      .map((item) => ({
        id: item.id.slice(0, 20),
        name: item.name.slice(0, 120),
        brand: typeof item.brand === 'string' ? item.brand.slice(0, 80) : '',
        format: typeof item.format === 'string' ? item.format.slice(0, 60) : '',
        quantity: typeof item.quantity === 'number' && item.quantity > 0 ? item.quantity : 1,
      }));

    if (items.length === 0) {
      res.status(400).json({ error: 'Lista de productos inválida.' });
      return;
    }

    const productLines = items
      .map(
        (it) =>
          `- ID "${it.id}": ${it.name} | Marca ref: ${it.brand || 'Genérico'} | Formato: ${it.format || 'unidad'}`
      )
      .join('\n');

    const systemInstruction = `Eres un asistente de comparación de precios de supermercados en Chile (CLP, pesos chilenos).
Usa Google Search para buscar precios reales y actuales en los sitios chilenos lider.cl y santaisabel.cl para cada producto de la lista.
Reglas estrictas:
1. Devuelve SOLO un objeto JSON válido (sin texto adicional fuera del JSON) con la forma:
   { "results": [ { "id": "01", "liderPrice": 3990, "santaIsabelPrice": 4290, "liderNote": "1 kg", "santaIsabelNote": "1 kg" } ] }
2. Los precios deben ser números enteros en pesos chilenos (CLP) por unidad/formato solicitado (ej: 1990, NO "1.990").
3. Si NO encuentras un precio confiable en Google Search para un producto en Lider o en Santa Isabel, coloca null en ese campo. NUNCA inventes precios.
4. En liderNote / santaIsabelNote indica brevemente el producto/formato encontrado (máx 45 caracteres) si encontraste precio.`;

    const userPrompt = `Busca los precios actuales en Chile (en pesos chilenos CLP) en Lider (lider.cl) y Santa Isabel (santaisabel.cl) para estos productos:\n${productLines}\n\nDevuelve únicamente el JSON con la clave "results" incluyendo todos los IDs solicitados.`;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: systemInstruction,
        input: userPrompt,
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const sourcesByUrl = new Map<string, GroundedSource>();
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url) {
                  sourcesByUrl.set(ann.url, {
                    url: ann.url,
                    title: ann.title,
                  });
                }
              }
            }
          }
        }
      }

      const rawOutput = interaction.output_text ?? '';
      const parsed = extractJsonBlock(rawOutput) as {
        results?: Array<Record<string, unknown>>;
      } | null;

      const parsedRows = Array.isArray(parsed?.results) ? parsed.results : [];
      const rowById = new Map<string, Record<string, unknown>>();
      for (const row of parsedRows) {
        if (typeof row?.id === 'string') {
          rowById.set(row.id, row);
        }
      }

      const results: CompareResultItem[] = items.map((item) => {
        const match = rowById.get(item.id);
        return {
          id: item.id,
          liderPrice: sanitizeClpPrice(match?.liderPrice),
          santaIsabelPrice: sanitizeClpPrice(match?.santaIsabelPrice),
          liderNote:
            typeof match?.liderNote === 'string'
              ? match.liderNote.slice(0, 60)
              : undefined,
          santaIsabelNote:
            typeof match?.santaIsabelNote === 'string'
              ? match.santaIsabelNote.slice(0, 60)
              : undefined,
        };
      });

      res.json({
        results,
        sources: Array.from(sourcesByUrl.values()).slice(0, 20),
      });
    } catch (err) {
      console.error('Error comparing prices with Gemini:', err);
      const message =
        err instanceof Error ? err.message : 'Error consultando precios';
      res.status(502).json({
        error: `No se pudieron consultar los precios online: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
