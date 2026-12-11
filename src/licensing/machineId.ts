/**
 * ============================================================================
 * GENERACIÓN Y PERSISTENCIA DEL MACHINE ID (IDENTIFICADOR ÚNICO DEL EQUIPO)
 * ============================================================================
 *
 * Genera una huella única para esta instalación/dispositivo y la guarda de forma
 * persistente en localStorage para que NO cambie al recargar o reiniciar el ERP.
 */

const MACHINE_ID_STORAGE_KEY = 'nexacore_machine_id';

/**
 * Normaliza un Machine ID para comparaciones seguras (elimina espacios y pasa a mayúsculas).
 */
export const normalizeMachineId = (value: string): string => {
  return value.trim().toUpperCase();
};

/**
 * Función determinística rápida (FNV-1a 32-bit) para mezclar características del entorno
 * con entropía aleatoria criptográfica al crear el Machine ID inicial.
 */
const fnv1aHex = (input: string): string => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
};

/**
 * Construye un nuevo Machine ID único con formato legible: NXC-XXXX-XXXX-XXXX-XXXX
 */
const generateNewMachineId = (): string => {
  const fingerprintParts = [
    typeof navigator !== 'undefined' ? navigator.userAgent : 'node',
    typeof navigator !== 'undefined' ? navigator.language : 'es',
    typeof navigator !== 'undefined' ? String(navigator.hardwareConcurrency || 0) : '0',
    typeof screen !== 'undefined' ? `${screen.width}x${screen.height}x${screen.colorDepth}` : '0x0',
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC'
  ].join('|');

  // Entropía aleatoria criptográfica para garantizar unicidad incluso entre equipos idénticos
  const randomBytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(randomBytes);
  } else {
    for (let i = 0; i < randomBytes.length; i++) {
      randomBytes[i] = Math.floor(Math.random() * 256);
    }
  }

  const randomHex = Array.from(randomBytes)
    .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
    .join('');

  const envHash = fnv1aHex(fingerprintParts);
  const combined = `${envHash}${randomHex}`.slice(0, 16);

  return `NXC-${combined.slice(0, 4)}-${combined.slice(4, 8)}-${combined.slice(8, 12)}-${combined.slice(12, 16)}`;
};

/**
 * Obtiene el Machine ID persistente de esta instalación.
 * Si aún no existe, lo genera una sola vez y lo guarda en localStorage.
 */
export const getOrCreateMachineId = (): string => {
  if (typeof localStorage !== 'undefined') {
    const existing = localStorage.getItem(MACHINE_ID_STORAGE_KEY);
    if (existing && existing.trim().length >= 8) {
      return normalizeMachineId(existing);
    }

    const created = generateNewMachineId();
    localStorage.setItem(MACHINE_ID_STORAGE_KEY, created);
    return created;
  }

  return generateNewMachineId();
};
