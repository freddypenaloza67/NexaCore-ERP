import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/heic',
  'image/heif',
  'application/pdf'
]);

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

type ParsedPackageType =
  | 'unidad'
  | 'kg'
  | 'display'
  | 'caja'
  | 'bulto'
  | 'paquete'
  | 'litro'
  | 'docena'
  | 'servicio';

const ALLOWED_PACKAGE_TYPES = new Set<ParsedPackageType>([
  'unidad',
  'kg',
  'display',
  'caja',
  'bulto',
  'paquete',
  'litro',
  'docena',
  'servicio'
]);

interface ParsedInvoiceItem {
  barcode: string;
  description: string;
  packageType: ParsedPackageType;
  unitsPerPackage: number;
  quantity: number;
  unitPriceUsd: number;
  unitCostUsd: number;
  unitPriceOriginal: number;
  ivaRate: 'general' | 'reduced' | 'exempt';
}

interface ParsedInvoicePayload {
  supplierName: string;
  supplierRif: string;
  supplierAddress: string;
  supplierPhone: string;
  invoiceNumber: string;
  controlNumber: string;
  date: string;
  documentType: 'compra' | 'nota_debito' | 'nota_credito';
  currency: 'USD' | 'BS';
  detectedExchangeRate: number;
  items: ParsedInvoiceItem[];
  notes: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  // Endpoint de lectura inteligente de facturas de compra (Imagen o PDF)
  app.post('/api/purchases/parse-invoice', async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        res.status(500).json({
          error:
            'No se encontró GEMINI_API_KEY configurada en el servidor. Configura tu clave en Settings > Secrets.'
        });
        return;
      }

      const body = req.body as {
        fileBase64?: string;
        mimeType?: string;
        exchangeRate?: number;
      };

      const rawBase64 = typeof body.fileBase64 === 'string' ? body.fileBase64.trim() : '';
      const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
      const exchangeRate =
        typeof body.exchangeRate === 'number' && Number.isFinite(body.exchangeRate) && body.exchangeRate > 0
          ? body.exchangeRate
          : 938.4;

      if (!rawBase64) {
        res.status(400).json({ error: 'Debes adjuntar una imagen o PDF válido.' });
        return;
      }

      if (!ALLOWED_MIME_TYPES.has(rawMime)) {
        res.status(400).json({
          error: 'Formato no soportado. Sube una imagen (PNG, JPG, WEBP) o un documento PDF.'
        });
        return;
      }

      const cleanBase64 = rawBase64.includes(',') ? rawBase64.split(',')[1] : rawBase64;
      const normalizedMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      });

      const promptText = [
        'Analiza esta factura o documento de compra y extrae todos sus datos fiscales y líneas de detalle.',
        `La tasa BCV de referencia actual del sistema es Bs. ${exchangeRate.toFixed(2)} por 1 USD.`,
        'Reglas obligatorias:',
        '1. Si la factura está emitida en Bolívares (Bs. / VES) y los precios están en Bs., usa la tasa impresa en la factura (si existe) o la tasa BCV de referencia para calcular unitPriceUsd = unitPriceOriginal / tasa, redondeado a 2 decimales, y coloca currency = "BS".',
        '2. Si la factura está emitida en Dólares (USD / $), coloca unitPriceUsd igual al precio unitario en dólares y currency = "USD".',
        '3. Extrae el RIF venezolano del proveedor en formato X-12345678-9 si está visible (ej. J-12345678-9). Si no tiene guiones, normalízalo.',
        '4. Extrae Nº de Factura y Nº de Control SENIAT (si aparece).',
        '5. Formatea la fecha siempre como YYYY-MM-DD. Si no hay fecha legible, usa la fecha de hoy.',
        '6. Para cada ítem, clasifica ivaRate como "general" (16%), "reduced" (8%) o "exempt" (0% / Exento / E).',
        '7. Para cada ítem, identifica la presentación o empaque en "packageType" usando exactamente uno de: "unidad", "kg", "display", "caja", "bulto", "paquete", "litro", "docena", "servicio".',
        '8. Para cada ítem, determina "unitsPerPackage" (cuántas unidades vendibles trae cada presentación facturada). Ejemplos: "CAJA X 24" o "24 UND" -> packageType="caja", unitsPerPackage=24; "DISPLAY X 12" -> packageType="display", unitsPerPackage=12; "DOCENA" -> packageType="docena", unitsPerPackage=12; "BULTO 20X1KG" -> packageType="bulto", unitsPerPackage=20; si es por unidad suelta, kilos ("KG") o litros ("LT"), coloca unitsPerPackage=1 (salvo que indique explícitamente un saco o bidón con varios kg/litros a fraccionar). Si no se indica contenido en un empaque, usa 1.',
        '9. Si la línea muestra un código de barras (EAN-13, UPC o código numérico de producto del fabricante, no un código interno corto de línea), inclúyelo en "barcode"; si no aparece, devuelve "".',
        '10. Si la factura solo muestra un total o concepto resumido sin desglose por artículo, genera al menos 1 ítem con la descripción principal y el monto base sin IVA.',
        '11. En "notes", resume en español cualquier conversión realizada, empaques detectados o campos poco legibles que el usuario deba verificar.'
      ].join('\n');

      const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

      const isTransientError = (err: unknown): boolean => {
        const msg = err instanceof Error ? err.message : String(err);
        return (
          msg.includes('503') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('high demand') ||
          msg.includes('502') ||
          msg.includes('500') ||
          msg.includes('ECONNRESET') ||
          msg.includes('ETIMEDOUT')
        );
      };

      const callModel = async (modelName: string) => {
        return ai.models.generateContent({
          model: modelName,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: normalizedMime,
                  data: cleanBase64
                }
              },
              {
                text: promptText
              }
            ]
          },
          config: {
            systemInstruction:
              'Eres un asistente contable experto en facturación fiscal venezolana (SENIAT). Responde estrictamente con el JSON estructurado del esquema solicitado.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                supplierName: { type: Type.STRING, description: 'Razón social o nombre del proveedor' },
                supplierRif: { type: Type.STRING, description: 'RIF del proveedor en formato J-12345678-9' },
                supplierAddress: { type: Type.STRING, description: 'Dirección fiscal del proveedor si aparece' },
                supplierPhone: { type: Type.STRING, description: 'Teléfono del proveedor si aparece' },
                invoiceNumber: { type: Type.STRING, description: 'Número de factura' },
                controlNumber: { type: Type.STRING, description: 'Número de control fiscal' },
                date: { type: Type.STRING, description: 'Fecha de emisión en formato YYYY-MM-DD' },
                documentType: {
                  type: Type.STRING,
                  description: 'Tipo de documento: compra, nota_debito o nota_credito'
                },
                currency: { type: Type.STRING, description: 'Moneda original del documento: USD o BS' },
                detectedExchangeRate: {
                  type: Type.NUMBER,
                  description: 'Tasa de cambio impresa en la factura si existe, o 0 si no aparece'
                },
                items: {
                  type: Type.ARRAY,
                  description: 'Líneas de artículos o servicios de la factura',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      barcode: {
                        type: Type.STRING,
                        description: 'Código de barras impreso en la línea si existe, o cadena vacía'
                      },
                      description: { type: Type.STRING, description: 'Descripción del artículo o servicio' },
                      packageType: {
                        type: Type.STRING,
                        description:
                          'Presentación facturada: unidad, kg, display, caja, bulto, paquete, litro, docena o servicio'
                      },
                      unitsPerPackage: {
                        type: Type.NUMBER,
                        description: 'Unidades individuales contenidas en cada presentación facturada (>= 1)'
                      },
                      quantity: { type: Type.NUMBER, description: 'Cantidad facturada según la presentación' },
                      unitPriceUsd: {
                        type: Type.NUMBER,
                        description: 'Precio facturado por cada presentación sin IVA en USD (2 decimales)'
                      },
                      unitPriceOriginal: {
                        type: Type.NUMBER,
                        description: 'Precio facturado por cada presentación sin IVA en la moneda original'
                      },
                      ivaRate: {
                        type: Type.STRING,
                        description: 'Alícuota IVA: general, reduced o exempt'
                      }
                    },
                    required: ['description', 'packageType', 'unitsPerPackage', 'quantity', 'unitPriceUsd', 'ivaRate']
                  }
                },
                notes: { type: Type.STRING, description: 'Notas breves de verificación para el usuario' }
              },
              required: ['supplierName', 'invoiceNumber', 'date', 'documentType', 'currency', 'items']
            }
          }
        });
      };

      const candidatePlan = [
        { model: 'gemini-4-hydrogen', delayBeforeMs: 0 },
        { model: 'gemini-4-hydrogen', delayBeforeMs: 900 },
        { model: 'gemini-3.5-flash-lite', delayBeforeMs: 600 },
        { model: 'gemini-3.5-flash-lite', delayBeforeMs: 1400 }
      ];

      let response: Awaited<ReturnType<typeof callModel>> | null = null;
      let lastError: unknown = null;

      for (const step of candidatePlan) {
        if (step.delayBeforeMs > 0) {
          await sleep(step.delayBeforeMs);
        }
        try {
          response = await callModel(step.model);
          break;
        } catch (err) {
          lastError = err;
          if (!isTransientError(err)) {
            throw err;
          }
        }
      }

      if (!response) {
        throw lastError ?? new Error('503 UNAVAILABLE');
      }

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'La IA no devolvió datos legibles de la factura.' });
        return;
      }

      const parsed = JSON.parse(rawText) as Partial<ParsedInvoicePayload>;
      const todayStr = new Date().toISOString().split('T')[0];
      const safeDate =
        typeof parsed.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date.trim())
          ? parsed.date.trim()
          : todayStr;

      const safeDocType: 'compra' | 'nota_debito' | 'nota_credito' =
        parsed.documentType === 'nota_debito' || parsed.documentType === 'nota_credito'
          ? parsed.documentType
          : 'compra';

      const safeCurrency: 'USD' | 'BS' = parsed.currency === 'BS' ? 'BS' : 'USD';
      const safeItems: ParsedInvoiceItem[] = Array.isArray(parsed.items)
        ? parsed.items
            .filter(item => item && typeof item.description === 'string' && item.description.trim())
            .map(item => {
              const qty = Number(item.quantity);
              const priceUsd = Number(item.unitPriceUsd);
              const priceOrig = Number(item.unitPriceOriginal);
              const rawPkg = typeof item.packageType === 'string' ? item.packageType.trim().toLowerCase() : 'unidad';
              const pkgType: ParsedPackageType = ALLOWED_PACKAGE_TYPES.has(rawPkg as ParsedPackageType)
                ? (rawPkg as ParsedPackageType)
                : 'unidad';
              const rawUnitsPerPkg = Number(item.unitsPerPackage);
              const defaultUnits = pkgType === 'docena' ? 12 : 1;
              const unitsPerPackage =
                Number.isFinite(rawUnitsPerPkg) && rawUnitsPerPkg > 0
                  ? round2(rawUnitsPerPkg)
                  : defaultUnits;
              const safePriceUsd = Number.isFinite(priceUsd) && priceUsd >= 0 ? round2(priceUsd) : 0;
              const unitCostUsd = round2(safePriceUsd / unitsPerPackage);
              const iva: 'general' | 'reduced' | 'exempt' =
                item.ivaRate === 'reduced' || item.ivaRate === 'exempt' ? item.ivaRate : 'general';
              return {
                barcode: typeof item.barcode === 'string' ? item.barcode.trim() : '',
                description: item.description.trim(),
                packageType: pkgType,
                unitsPerPackage,
                quantity: Number.isFinite(qty) && qty > 0 ? round2(qty) : 1,
                unitPriceUsd: safePriceUsd,
                unitCostUsd,
                unitPriceOriginal: Number.isFinite(priceOrig) && priceOrig >= 0 ? round2(priceOrig) : 0,
                ivaRate: iva
              };
            })
        : [];

      const result: ParsedInvoicePayload = {
        supplierName: typeof parsed.supplierName === 'string' ? parsed.supplierName.trim() : '',
        supplierRif: typeof parsed.supplierRif === 'string' ? parsed.supplierRif.trim().toUpperCase() : '',
        supplierAddress: typeof parsed.supplierAddress === 'string' ? parsed.supplierAddress.trim() : '',
        supplierPhone: typeof parsed.supplierPhone === 'string' ? parsed.supplierPhone.trim() : '',
        invoiceNumber: typeof parsed.invoiceNumber === 'string' ? parsed.invoiceNumber.trim() : '',
        controlNumber: typeof parsed.controlNumber === 'string' ? parsed.controlNumber.trim() : '',
        date: safeDate,
        documentType: safeDocType,
        currency: safeCurrency,
        detectedExchangeRate:
          typeof parsed.detectedExchangeRate === 'number' && Number.isFinite(parsed.detectedExchangeRate)
            ? round2(parsed.detectedExchangeRate)
            : 0,
        items: safeItems,
        notes: typeof parsed.notes === 'string' ? parsed.notes.trim() : ''
      };

      res.json(result);
    } catch (err) {
      console.error('Error al analizar factura con Gemini:', err);
      const message = err instanceof Error ? err.message : 'Error interno al analizar la factura';
      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
        res.status(403).json({
          error:
            'La clave de API de Gemini no es válida o no tiene permisos. Verifica tu clave en Settings > Secrets.'
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'Se alcanzó el límite temporal de solicitudes de la IA. Intenta nuevamente en unos segundos.'
        });
        return;
      }
      if (message.includes('503') || message.includes('UNAVAILABLE') || message.includes('high demand')) {
        res.status(503).json({
          error:
            'El servicio de lectura con IA está experimentando alta demanda temporalmente. Espera unos segundos y pulsa "Reintentar".'
        });
        return;
      }
      res.status(500).json({ error: 'No se pudo leer la factura automáticamente. Intenta nuevamente o ingresa los datos manualmente.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.use((_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NexaCore-ERP server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
