const SKU_SEQ_STORAGE_KEY = 'nexacore_last_sku_seq';

function extractMaxSkuNumber(codes: string[]): number {
  let maxNum = 0;
  for (const raw of codes) {
    const match = /^SKU-(\d+)$/i.exec(raw.trim());
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxNum) {
        maxNum = n;
      }
    }
  }
  return maxNum;
}

function formatSku(seq: number): string {
  return `SKU-${String(seq).padStart(5, '0')}`;
}

function getStoredSequence(): number {
  try {
    const raw = localStorage.getItem(SKU_SEQ_STORAGE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveStoredSequence(seq: number): void {
  try {
    localStorage.setItem(SKU_SEQ_STORAGE_KEY, String(seq));
  } catch {
    // Ignorar errores de almacenamiento en entornos restringidos
  }
}

/**
 * Reserva N códigos SKU consecutivos garantizando que nunca se repitan
 * ni contra el historial persistido ni contra los códigos actuales del sistema.
 */
export function allocateUniqueSkus(count: number, existingCodes: string[] = []): string[] {
  const safeCount = Math.max(1, count);
  const usedSet = new Set(
    existingCodes.map(c => c.trim().toUpperCase()).filter(Boolean)
  );

  let seq = Math.max(getStoredSequence(), extractMaxSkuNumber(existingCodes));
  const generated: string[] = [];

  for (let i = 0; i < safeCount; i++) {
    seq += 1;
    let candidate = formatSku(seq);
    while (usedSet.has(candidate.toUpperCase())) {
      seq += 1;
      candidate = formatSku(seq);
    }
    usedSet.add(candidate.toUpperCase());
    generated.push(candidate);
  }

  saveStoredSequence(seq);
  return generated;
}

export function allocateSingleUniqueSku(existingCodes: string[] = []): string {
  return allocateUniqueSkus(1, existingCodes)[0];
}
