/**
 * Valida el formato de un RIF venezolano.
 * Formato esperado: J-12345678-9, V-12345678-9, G-12345678-9, E-12345678-9, P-12345678-9
 */
export const validateRIF = (rif: string): { isValid: boolean; error?: string } => {
  const cleaned = rif.trim().toUpperCase();
  const rifRegex = /^[JVEGP]-\d{8}-\d$/;

  if (!cleaned) {
    return { isValid: false, error: 'El RIF es obligatorio' };
  }

  if (!rifRegex.test(cleaned)) {
    return {
      isValid: false,
      error: 'Formato de RIF inválido. Debe ser X-12345678-9 (Letra J, V, E, G o P + 8 dígitos + guion + dígito verificador)'
    };
  }

  return { isValid: true };
};

/**
 * Formatea valores monetarios a 2 decimales según requerimiento contable.
 */
export const formatMoney = (amount: number, currency: 'BS' | 'USD' = 'BS'): string => {
  const rounded = Math.round((amount + Number.EPSILON) * 100) / 100;
  const formatted = rounded.toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return currency === 'BS' ? `Bs. ${formatted}` : `$ ${formatted}`;
};

/**
 * Redondeo a 2 decimales para cálculos financieros.
 */
export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;
