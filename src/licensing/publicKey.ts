/**
 * ============================================================================
 * LLAVE PÚBLICA Ed25519 DE LA MINIAPP GENERADORA DE LICENCIAS
 * ============================================================================
 *
 * INSTRUCCIONES:
 * 1. Abre tu miniapp generadora de licencias y copia únicamente tu LLAVE PÚBLICA
 *    Ed25519 (NUNCA pegues la llave privada aquí).
 * 2. Reemplaza el texto de ejemplo de abajo por tu llave pública real.
 *
 * FORMATOS SOPORTADOS AUTOMÁTICAMENTE:
 * - Formato PEM completo:
 *   `-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEA...\n-----END PUBLIC KEY-----`
 * - Base64 / Base64URL (44 caracteres SPKI o 32 bytes crudos en Base64)
 * - Hexadecimal (64 caracteres = 32 bytes crudos, o 88 caracteres SPKI)
 */

export const ED25519_PUBLIC_KEY_PLACEHOLDER = 'PEGA_AQUI_TU_LLAVE_PUBLICA_ED25519';

export const ED25519_PUBLIC_KEY: string = ED25519_PUBLIC_KEY_PLACEHOLDER;

/**
 * Indica si el desarrollador ya reemplazó el texto de ejemplo por una llave pública real.
 */
export const isPublicKeyConfigured = (): boolean => {
  const clean = ED25519_PUBLIC_KEY.trim();
  return clean.length > 0 && clean !== ED25519_PUBLIC_KEY_PLACEHOLDER;
};
