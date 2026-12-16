import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  const VALID_CATEGORIES = [
    'Videojuego',
    'Película',
    'Serie',
    'Libro',
    'Tienda',
    'Restaurante',
    'Página Web',
  ] as const;

  const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return null;
    return new GoogleGenAI({
      apiKey,
      httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
    });
  };

  const formatGeminiError = (error: unknown): {status: number; message: string} => {
    const raw = error instanceof Error ? error.message : String(error || 'Error inesperado');
    const lower = raw.toLowerCase();
    if (raw.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
      return {
        status: 429,
        message:
          'Se alcanzó el límite de cuota de la API de Gemini (429). Verifica tu plan o clave habilitada en Settings > Secrets, o inténtalo más tarde.',
      };
    }
    if (
      raw.includes('403') ||
      lower.includes('permission_denied') ||
      raw.includes('400') ||
      lower.includes('api_key_invalid') ||
      lower.includes('api key not valid')
    ) {
      return {
        status: 403,
        message:
          'La clave GEMINI_API_KEY no tiene permisos o no es válida. Revísala en Settings > Secrets.',
      };
    }
    return {status: 500, message: raw};
  };

  app.get('/api/ai-status', (_req, res) => {
    res.json({configured: Boolean(process.env.GEMINI_API_KEY)});
  });

  app.post('/api/generate-opinion', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({error: 'Prompt is required'});
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY no está configurada en Settings > Secrets.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt.slice(0, 24000),
        system_instruction:
          'Eres el analista principal de Cisteks Studio Analysis. Responde en español en máximo 2 párrafos bien estructurados, directos y objetivos, sin viñetas ni markdown excesivo.',
        store: false,
      });

      const text = interaction.output_text?.trim() || '';
      if (!text) {
        res.status(502).json({error: 'Empty response from Gemini'});
        return;
      }

      res.json({text});
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({error: formatted.message});
    }
  });

  app.post('/api/search-work', async (req, res) => {
    const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const requestedCategory =
      typeof req.body?.category === 'string' ? req.body.category.trim() : 'ALL';

    if (rawQuery.length < 2) {
      res.status(400).json({error: 'Escribe al menos 2 caracteres para buscar en internet.'});
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY no está configurada en Settings > Secrets.',
      });
      return;
    }

    const categoryHint =
      requestedCategory && requestedCategory !== 'ALL'
        ? `Prioriza coincidencias en la categoría "${requestedCategory}", pero incluye otras si corresponden claramente.`
        : 'Identifica automáticamente la categoría exacta entre las válidas.';

    const searchPrompt = `
Busca en internet información real y verificada sobre: "${rawQuery.slice(0, 200)}".
${categoryHint}

Categorías válidas (usa exactamente una de estas cadenas):
"Videojuego", "Película", "Serie", "Libro", "Tienda", "Restaurante", "Página Web"

Si encuentras coincidencias reales en internet, devuelve EXCLUSIVAMENTE un objeto JSON válido (sin texto adicional ni explicaciones fuera del JSON) con esta estructura:
{
  "found": true,
  "results": [
    {
      "title": "Nombre oficial completo",
      "category": "Una de las 7 categorías válidas",
      "platform": "Plataforma, streaming, editorial, ciudad/dirección o dominio URL según la categoría",
      "genre": "Género, estudio, autor, tipo de cocina o rubro",
      "releaseInfo": "Año, duración, temporadas o dato clave breve",
      "summary": "Resumen objetivo en español de 1 a 2 oraciones sobre qué es",
      "officialUrl": "URL oficial o ficha verificada si existe, o cadena vacía"
    }
  ]
}

Si NO existe o no se encuentra nada verificable para "${rawQuery.slice(0, 200)}", responde con:
{"found": false, "results": []}
Máximo 5 resultados relevantes.
    `.trim();

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: searchPrompt,
        tools: [{type: 'google_search'}],
        store: false,
      });

      const groundedSources: Array<{title: string; url: string}> = [];
      const seenUrls = new Set<string>();
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url && !seenUrls.has(ann.url)) {
                  seenUrls.add(ann.url);
                  groundedSources.push({
                    title: typeof ann.title === 'string' && ann.title.trim() ? ann.title.trim() : ann.url,
                    url: ann.url,
                  });
                }
              }
            }
          }
        }
      }

      const rawText = (interaction.output_text || '').trim();
      let parsed: {found?: boolean; results?: Array<Record<string, unknown>>} = {
        found: false,
        results: [],
      };

      const cleanedJson = rawText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      const tryParse = (candidate: string) => {
        try {
          return JSON.parse(candidate);
        } catch {
          return null;
        }
      };

      let obj = tryParse(cleanedJson);
      if (!obj) {
        const firstBrace = cleanedJson.indexOf('{');
        const lastBrace = cleanedJson.lastIndexOf('}');
        if (firstBrace >= 0 && lastBrace > firstBrace) {
          obj = tryParse(cleanedJson.slice(firstBrace, lastBrace + 1));
        }
      }

      if (obj && typeof obj === 'object') {
        parsed = obj;
      }

      const validCategorySet = new Set<string>(VALID_CATEGORIES);
      const rawResults = Array.isArray(parsed.results) ? parsed.results : [];
      const sanitizedResults = rawResults
        .slice(0, 5)
        .map((item) => {
          const catRaw = typeof item.category === 'string' ? item.category.trim() : '';
          const fallbackCat = validCategorySet.has(requestedCategory)
            ? requestedCategory
            : 'Videojuego';
          const category = validCategorySet.has(catRaw) ? catRaw : fallbackCat;
          const title = typeof item.title === 'string' ? item.title.trim().slice(0, 250) : '';
          if (!title) return null;
          const officialUrl =
            typeof item.officialUrl === 'string' && /^https?:\/\//i.test(item.officialUrl.trim())
              ? item.officialUrl.trim().slice(0, 500)
              : '';
          return {
            title,
            category,
            platform:
              typeof item.platform === 'string' ? item.platform.trim().slice(0, 150) : '',
            genre:
              typeof item.genre === 'string' ? item.genre.trim().slice(0, 150) : '',
            releaseInfo:
              typeof item.releaseInfo === 'string' ? item.releaseInfo.trim().slice(0, 150) : '',
            summary:
              typeof item.summary === 'string' ? item.summary.trim().slice(0, 2000) : '',
            officialUrl,
            sourceUrls: groundedSources.slice(0, 6),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      res.json({
        found: sanitizedResults.length > 0 && parsed.found !== false,
        results: sanitizedResults,
        groundedSources: groundedSources.slice(0, 8),
      });
    } catch (error) {
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({error: formatted.message});
    }
  });

  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cisteks Studio Analysis server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
