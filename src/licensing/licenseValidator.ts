import nacl from 'tweetnacl';
import { ED25519_PUBLIC_KEY, isPublicKeyConfigured } from './publicKey';
import { normalizeMachineId } from './machineId';

/**
 * ============================================================================
 * VALIDADOR OFFLINE DE LICENCIAS CON FIRMA CRIPTOGRÁFICA Ed25519
 * ============================================================================
 *
 * Verifica licencias 100% offline usando `tweetnacl` (sin llamadas a internet
 * y compatible tanto en HTTPS como en redes locales HTTP).
 *
 * Comprobaciones en orden estricto:
 *   a) Autenticidad criptográfica Ed25519 de la firma sobre el contenido exacto.
 *   b) Coincidencia exacta del Machine ID contenido en la licencia con el del equipo.
 *   c) Vigencia de la fecha de vencimiento (si el formato incluye fecha de expiración).
 */

const LICENSE_STORAGE_KEY = 'nexacore_license_token';

/** Encabezado ASN.1 SPKI estándar de 12 bytes para llaves públicas Ed25519 */
const ED25519_SPKI_PREFIX = [0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00];

export type LicenseValidationStatus =
  | 'NOT_CONFIGURED'
  | 'MISSING'
  | 'VALID'
  | 'INVALID_OR_TAMPERED'
  | 'MACHINE_MISMATCH'
  | 'EXPIRED';

export interface ParsedLicenseData {
  machineId: string;
  expiresAt: string | null;
  customerName?: string;
  plan?: string;
  licenseId?: string;
  rawPayload: Record<string, unknown>;
}

export interface LicenseValidationResult {
  valid: boolean;
  status: LicenseValidationStatus;
  message: string;
  data?: ParsedLicenseData;
}

// ----------------------------------------------------------------------------
// Utilidades de codificación (UTF-8, Hex, Base64, Base64URL)
// ----------------------------------------------------------------------------

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8', { fatal: false });

const utf8ToBytes = (str: string): Uint8Array => textEncoder.encode(str);

const isHexString = (str: string): boolean => /^[0-9a-fA-F]+$/.test(str) && str.length % 2 === 0;

const hexToBytes = (hex: string): Uint8Array | null => {
  if (!isHexString(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
};

const base64ToBytes = (input: string): Uint8Array | null => {
  try {
    // Normaliza Base64URL (- y _) a Base64 estándar (+ y /) con padding
    let normalized = input.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4;
    if (pad === 2) normalized += '==';
    else if (pad === 3) normalized += '=';
    else if (pad === 1) return null;

    const binary = atob(normalized);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
};

/**
 * Decodifica una llave pública Ed25519 desde PEM, Base64/Base64URL o Hex,
 * devolviendo siempre los 32 bytes crudos requeridos por nacl.sign.detached.verify.
 */
export const decodeEd25519PublicKey = (rawKey: string): Uint8Array | null => {
  const cleaned = rawKey
    .replace(/-----BEGIN PUBLIC KEY-----/gi, '')
    .replace(/-----END PUBLIC KEY-----/gi, '')
    .replace(/\s+/g, '')
    .trim();

  if (!cleaned) return null;

  let bytes: Uint8Array | null = null;
  if (isHexString(cleaned) && (cleaned.length === 64 || cleaned.length === 88)) {
    bytes = hexToBytes(cleaned);
  } else {
    bytes = base64ToBytes(cleaned);
  }

  if (!bytes) return null;

  // Llave cruda de 32 bytes
  if (bytes.length === nacl.sign.publicKeyLength) {
    return bytes;
  }

  // Llave DER/SPKI de 44 bytes (12 bytes de encabezado ASN.1 + 32 bytes de llave)
  if (
    bytes.length === 44 &&
    ED25519_SPKI_PREFIX.every((prefixByte, idx) => bytes![idx] === prefixByte)
  ) {
    return bytes.slice(12);
  }

  return null;
};

/**
 * Decodifica la firma Ed25519 (64 bytes) desde Hex, Base64 o Base64URL.
 */
const decodeSignature = (rawSig: string): Uint8Array | null => {
  const cleaned = rawSig.replace(/\s+/g, '').trim();
  if (!cleaned) return null;

  let bytes: Uint8Array | null = null;
  if (isHexString(cleaned) && cleaned.length === 128) {
    bytes = hexToBytes(cleaned);
  } else {
    bytes = base64ToBytes(cleaned);
  }

  if (!bytes || bytes.length !== nacl.sign.signatureLength) {
    return null;
  }
  return bytes;
};

/**
 * Serialización JSON canónica (claves ordenadas alfabéticamente) para mantener
 * compatibilidad con generadores que ordenan propiedades antes de firmar.
 */
const canonicalJsonStringify = (value: unknown): string => {
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJsonStringify(item)).join(',')}]`;
  }
  if (value !== null && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj).sort();
    return `{${keys
      .map((k) => `${JSON.stringify(k)}:${canonicalJsonStringify(obj[k])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
};

// ----------------------------------------------------------------------------
// Extracción del sobre de licencia (Token Base64.Firma o JSON)
// ----------------------------------------------------------------------------

interface ExtractedEnvelope {
  payloadObj: Record<string, unknown>;
  signatureBytes: Uint8Array;
  candidateMessages: Uint8Array[];
}

const parseLicenseEnvelope = (rawLicense: string): ExtractedEnvelope | null => {
  const trimmed = rawLicense.trim();
  if (!trimmed) return null;

  // CASO 1: Formato JSON (archivo .lic / .json o texto JSON pegado)
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      const sigRaw =
        typeof parsed.signature === 'string'
          ? parsed.signature
          : typeof parsed.sig === 'string'
          ? parsed.sig
          : '';
      const signatureBytes = decodeSignature(sigRaw);
      if (!signatureBytes) return null;

      // Subcaso 1A: { payload: {...} | "...", signature: "..." } o { data: ..., signature: "..." }
      const nestedContainer = parsed.payload !== undefined ? parsed.payload : parsed.data;
      if (nestedContainer !== undefined) {
        if (typeof nestedContainer === 'string') {
          const payloadObj = JSON.parse(nestedContainer) as Record<string, unknown>;
          if (!payloadObj || typeof payloadObj !== 'object' || Array.isArray(payloadObj)) return null;
          return {
            payloadObj,
            signatureBytes,
            candidateMessages: [
              utf8ToBytes(nestedContainer),
              utf8ToBytes(JSON.stringify(payloadObj)),
              utf8ToBytes(canonicalJsonStringify(payloadObj))
            ]
          };
        }

        if (nestedContainer && typeof nestedContainer === 'object' && !Array.isArray(nestedContainer)) {
          const payloadObj = nestedContainer as Record<string, unknown>;
          return {
            payloadObj,
            signatureBytes,
            candidateMessages: [
              utf8ToBytes(JSON.stringify(payloadObj)),
              utf8ToBytes(canonicalJsonStringify(payloadObj))
            ]
          };
        }
        return null;
      }

      // Subcaso 1B: JSON plano { machineId: "...", expiresAt: "...", signature: "..." }
      const payloadWithoutSig: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(parsed)) {
        if (key !== 'signature' && key !== 'sig') {
          payloadWithoutSig[key] = val;
        }
      }
      return {
        payloadObj: payloadWithoutSig,
        signatureBytes,
        candidateMessages: [
          utf8ToBytes(JSON.stringify(payloadWithoutSig)),
          utf8ToBytes(canonicalJsonStringify(payloadWithoutSig))
        ]
      };
    } catch {
      return null;
    }
  }

  // CASO 2: Token compacto separado por punto: <PAYLOAD_BASE64>.<FIRMA>
  // (También soporta <HEADER>.<PAYLOAD>.<FIRMA>)
  const compact = trimmed.replace(/\s+/g, '');
  const parts = compact.split('.');
  if (parts.length !== 2 && parts.length !== 3) {
    return null;
  }

  const payloadSegment = parts.length === 3 ? parts[1] : parts[0];
  const signatureSegment = parts.length === 3 ? parts[2] : parts[1];
  const signedHeaderPlusPayload = parts.length === 3 ? `${parts[0]}.${parts[1]}` : parts[0];

  const signatureBytes = decodeSignature(signatureSegment);
  const payloadBytes = base64ToBytes(payloadSegment);
  if (!signatureBytes || !payloadBytes) return null;

  try {
    const payloadJsonText = textDecoder.decode(payloadBytes);
    const payloadObj = JSON.parse(payloadJsonText) as Record<string, unknown>;
    if (!payloadObj || typeof payloadObj !== 'object' || Array.isArray(payloadObj)) {
      return null;
    }

    return {
      payloadObj,
      signatureBytes,
      candidateMessages: [
        utf8ToBytes(signedHeaderPlusPayload),
        payloadBytes,
        utf8ToBytes(JSON.stringify(payloadObj)),
        utf8ToBytes(canonicalJsonStringify(payloadObj))
      ]
    };
  } catch {
    return null;
  }
};

// ----------------------------------------------------------------------------
// Extracción normalizada de campos de la licencia
// ----------------------------------------------------------------------------

const pickFirstString = (obj: Record<string, unknown>, keys: string[]): string | undefined => {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'string' && val.trim()) {
      return val.trim();
    }
  }
  return undefined;
};

/**
 * Parsea la fecha de vencimiento si la licencia la incluye.
 * Devuelve:
 * - { hasExpiration: false } si la licencia es perpetua / no incluye vencimiento.
 * - { hasExpiration: true, timestampMs, displayIso } si incluye vencimiento.
 * - { hasExpiration: true, timestampMs: NaN } si el campo existe pero está dañado.
 */
const parseExpiration = (
  obj: Record<string, unknown>
): { hasExpiration: boolean; timestampMs: number; displayIso: string | null } => {
  const keys = [
    'expiresAt',
    'expires_at',
    'expirationDate',
    'expiration_date',
    'exp',
    'validUntil',
    'valid_until',
    'fechaVencimiento',
    'fecha_vencimiento'
  ];

  let rawValue: unknown = undefined;
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') {
      rawValue = obj[k];
      break;
    }
  }

  if (rawValue === undefined) {
    return { hasExpiration: false, timestampMs: Infinity, displayIso: null };
  }

  if (typeof rawValue === 'number' && Number.isFinite(rawValue)) {
    // Si es timestamp Unix en segundos (< 10^12), convertir a milisegundos
    const ms = rawValue < 1_000_000_000_000 ? rawValue * 1000 : rawValue;
    return {
      hasExpiration: true,
      timestampMs: ms,
      displayIso: new Date(ms).toISOString().split('T')[0]
    };
  }

  if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    // Si es fecha corta YYYY-MM-DD, se considera vigente hasta las 23:59:59.999 de ese día
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const endOfDayMs = new Date(`${trimmed}T23:59:59.999`).getTime();
      return {
        hasExpiration: true,
        timestampMs: endOfDayMs,
        displayIso: trimmed
      };
    }

    const parsedMs = Date.parse(trimmed);
    if (Number.isFinite(parsedMs)) {
      return {
        hasExpiration: true,
        timestampMs: parsedMs,
        displayIso: new Date(parsedMs).toISOString().split('T')[0]
      };
    }
  }

  return { hasExpiration: true, timestampMs: NaN, displayIso: null };
};

// ----------------------------------------------------------------------------
// API Pública del Validador Offline
// ----------------------------------------------------------------------------

/**
 * Valida una licencia completamente offline contra la llave pública Ed25519
 * y el Machine ID actual del equipo.
 */
export const validateLicenseOffline = (
  rawLicense: string,
  currentMachineId: string,
  publicKeyOverride?: string
): LicenseValidationResult => {
  const keyToUse = (publicKeyOverride ?? ED25519_PUBLIC_KEY).trim();
  const configured = publicKeyOverride ? keyToUse.length > 0 : isPublicKeyConfigured();

  if (!configured) {
    return {
      valid: false,
      status: 'NOT_CONFIGURED',
      message: 'Falta configurar tu llave pública Ed25519 en src/licensing/publicKey.ts.'
    };
  }

  const publicKeyBytes = decodeEd25519PublicKey(keyToUse);
  if (!publicKeyBytes) {
    return {
      valid: false,
      status: 'NOT_CONFIGURED',
      message: 'La llave pública Ed25519 configurada no tiene un formato válido (PEM, Base64 o Hex).'
    };
  }

  if (!rawLicense || !rawLicense.trim()) {
    return {
      valid: false,
      status: 'MISSING',
      message: 'Ingresa o carga tu código de licencia para activar el sistema.'
    };
  }

  // 1. Parsear sobre y firma
  const envelope = parseLicenseEnvelope(rawLicense);
  if (!envelope) {
    return {
      valid: false,
      status: 'INVALID_OR_TAMPERED',
      message: 'Licencia inválida o alterada.'
    };
  }

  // 2. Comprobación (a): Verificar firma criptográfica Ed25519 offline
  const signatureIsAuthentic = envelope.candidateMessages.some((msgBytes) =>
    nacl.sign.detached.verify(msgBytes, envelope.signatureBytes, publicKeyBytes)
  );

  if (!signatureIsAuthentic) {
    return {
      valid: false,
      status: 'INVALID_OR_TAMPERED',
      message: 'Licencia inválida o alterada.'
    };
  }

  // 3. Extraer datos del payload autenticado
  const licenseMachineId = pickFirstString(envelope.payloadObj, [
    'machineId',
    'machine_id',
    'hardwareId',
    'hardware_id',
    'hwid',
    'deviceId',
    'device_id'
  ]);

  const expiration = parseExpiration(envelope.payloadObj);
  const customerName = pickFirstString(envelope.payloadObj, [
    'clientName',
    'customerName',
    'customer',
    'company',
    'empresa',
    'cliente',
    'titular'
  ]);
  const plan = pickFirstString(envelope.payloadObj, ['plan', 'edition', 'type', 'tier']);
  const licenseId = pickFirstString(envelope.payloadObj, ['licenseId', 'license_id', 'id', 'serial']);

  const parsedData: ParsedLicenseData = {
    machineId: licenseMachineId ?? '',
    expiresAt: expiration.displayIso,
    customerName,
    plan,
    licenseId,
    rawPayload: envelope.payloadObj
  };

  // 4. Comprobación (b): Verificar que el Machine ID coincida exactamente con el equipo actual
  if (!licenseMachineId || normalizeMachineId(licenseMachineId) !== normalizeMachineId(currentMachineId)) {
    return {
      valid: false,
      status: 'MACHINE_MISMATCH',
      message: 'Licencia pertenece a otra máquina (Machine ID no coincide).',
      data: parsedData
    };
  }

  // 5. Comprobación (c): Verificar fecha de vencimiento (si existe en la licencia)
  if (expiration.hasExpiration) {
    if (!Number.isFinite(expiration.timestampMs) || Date.now() > expiration.timestampMs) {
      return {
        valid: false,
        status: 'EXPIRED',
        message: 'Licencia vencida.',
        data: parsedData
      };
    }
  }

  return {
    valid: true,
    status: 'VALID',
    message: 'Licencia válida y activa.',
    data: parsedData
  };
};

// ----------------------------------------------------------------------------
// Persistencia de licencia en localStorage
// ----------------------------------------------------------------------------

export const saveLicenseToken = (rawLicense: string): void => {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(LICENSE_STORAGE_KEY, rawLicense.trim());
  }
};

export const getStoredLicenseToken = (): string | null => {
  if (typeof localStorage !== 'undefined') {
    return localStorage.getItem(LICENSE_STORAGE_KEY);
  }
  return null;
};

export const clearStoredLicense = (): void => {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(LICENSE_STORAGE_KEY);
  }
};

export const loadAndValidateStoredLicense = (currentMachineId: string): LicenseValidationResult => {
  const stored = getStoredLicenseToken();
  if (!stored) {
    return {
      valid: false,
      status: isPublicKeyConfigured() ? 'MISSING' : 'NOT_CONFIGURED',
      message: isPublicKeyConfigured()
        ? 'Sistema pendiente de activación. Ingresa o carga una licencia válida.'
        : 'Falta configurar tu llave pública Ed25519 en src/licensing/publicKey.ts.'
    };
  }
  return validateLicenseOffline(stored, currentMachineId);
};
