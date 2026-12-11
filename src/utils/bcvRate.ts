import { round2 } from './formatters';

export interface BcvQuoteResult {
  rate: number;
  updatedAt: string;
  source: string;
}

/**
 * Obtiene la cotización oficial del dólar del Banco Central de Venezuela (BCV)
 * desde el endpoint público con soporte CORS de DolarAPI Venezuela.
 */
export async function fetchBcvOfficialRate(): Promise<BcvQuoteResult> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch('https://ve.dolarapi.com/v1/dolares/oficial', {
      method: 'GET',
      signal: controller.signal,
      headers: {
        Accept: 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status} al consultar BCV`);
    }

    const data = (await response.json()) as {
      promedio?: number;
      fechaActualizacion?: string;
      nombre?: string;
    };

    const rawRate = typeof data.promedio === 'number' ? data.promedio : Number(data.promedio);
    if (!Number.isFinite(rawRate) || rawRate <= 0) {
      throw new Error('La respuesta del BCV no contiene un valor numérico válido');
    }

    return {
      rate: round2(rawRate),
      updatedAt: data.fechaActualizacion || new Date().toISOString(),
      source: 'BCV Oficial'
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
