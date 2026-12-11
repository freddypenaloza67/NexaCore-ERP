import React, { useState, useRef } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Copy,
  Check,
  Upload,
  KeyRound,
  Lock,
  Cpu,
  AlertTriangle,
  Clock,
  FileText
} from 'lucide-react';
import {
  validateLicenseOffline,
  saveLicenseToken,
  type LicenseValidationResult
} from '../licensing/licenseValidator';
import { isPublicKeyConfigured } from '../licensing/publicKey';
import { ThemeToggle } from './ThemeToggle';

interface ActivationScreenProps {
  machineId: string;
  initialResult: LicenseValidationResult;
  onActivated: (result: LicenseValidationResult) => void;
}

export const ActivationScreen: React.FC<ActivationScreenProps> = ({
  machineId,
  initialResult,
  onActivated
}) => {
  const [licenseInput, setLicenseInput] = useState('');
  const [validationResult, setValidationResult] = useState<LicenseValidationResult | null>(
    initialResult.status !== 'MISSING' ? initialResult : null
  );
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [loadedFileName, setLoadedFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const keyReady = isPublicKeyConfigured();

  const handleCopyMachineId = async () => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(machineId);
      } else {
        const temp = document.createElement('textarea');
        temp.value = machineId;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignorar si el navegador bloquea el portapapeles
    }
  };

  const evaluateAndActivate = (rawText: string) => {
    const result = validateLicenseOffline(rawText, machineId);
    setValidationResult(result);

    if (result.valid) {
      saveLicenseToken(rawText);
      // Breve pausa para mostrar el mensaje "Licencia válida y activa." antes de desbloquear
      window.setTimeout(() => {
        onActivated(result);
      }, 650);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    evaluateAndActivate(licenseInput);
  };

  const handleFileRead = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setLoadedFileName(file.name);
      setLicenseInput(content);
      evaluateAndActivate(content);
    };
    reader.readAsText(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileRead(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileRead(file);
    }
  };

  const renderStatusBanner = () => {
    if (!validationResult) return null;

    if (validationResult.status === 'VALID') {
      return (
        <div className="p-4 rounded-xl border bg-[var(--erp-fir-100)] border-[var(--erp-fir-border)] text-[var(--erp-fir-text)] flex items-start gap-3">
          <ShieldCheck size={20} className="shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <p className="font-extrabold text-sm">{validationResult.message}</p>
            <p className="opacity-90">
              Desbloqueando NexaCore-ERP...
              {validationResult.data?.expiresAt
                ? ` Vigencia hasta: ${validationResult.data.expiresAt}.`
                : ''}
            </p>
          </div>
        </div>
      );
    }

    const icon =
      validationResult.status === 'EXPIRED' ? (
        <Clock size={20} className="shrink-0 mt-0.5" />
      ) : validationResult.status === 'MACHINE_MISMATCH' ? (
        <AlertTriangle size={20} className="shrink-0 mt-0.5" />
      ) : (
        <ShieldAlert size={20} className="shrink-0 mt-0.5" />
      );

    return (
      <div className="p-4 rounded-xl border bg-[var(--erp-tomato-100)] border-[var(--erp-tomato-border)] text-[var(--erp-tomato-700)] flex items-start gap-3">
        {icon}
        <div className="text-xs space-y-1 min-w-0">
          <p className="font-extrabold text-sm">{validationResult.message}</p>
          {validationResult.status === 'MACHINE_MISMATCH' && validationResult.data?.machineId && (
            <p className="font-mono break-all opacity-90">
              Machine ID en licencia: {validationResult.data.machineId}
            </p>
          )}
          {validationResult.status === 'EXPIRED' && validationResult.data?.expiresAt && (
            <p className="font-mono opacity-90">
              Fecha de vencimiento: {validationResult.data.expiresAt}
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen w-full bg-[var(--erp-bg-canvas)] text-[var(--erp-text-primary)] flex flex-col justify-between p-4 md:p-8 overflow-y-auto">
      {/* Barra superior minimalista */}
      <div className="max-w-2xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--erp-fir-900)] p-1.5 flex items-center justify-center border border-[var(--erp-border)] shadow-sm">
            <img
              src="/assets/aistudio/image_e247f22f.png"
              alt="AITech Soluciones"
              className="w-full h-full object-contain bg-white rounded-md p-0.5"
            />
          </div>
          <div>
            <p className="text-sm font-extrabold tracking-tight text-[var(--erp-text-primary)]">
              NexaCore-ERP
            </p>
            <p className="text-[11px] font-semibold text-[var(--erp-text-secondary)]">
              AITech Soluciones · Activación Offline Ed25519
            </p>
          </div>
        </div>
        <ThemeToggle />
      </div>

      {/* Tarjeta central de Activación y Bloqueo */}
      <div className="max-w-2xl w-full mx-auto my-6 erp-card overflow-hidden">
        <div className="bg-[var(--erp-fir-900)] text-[#F7F1E3] px-6 py-5 flex items-center justify-between gap-4 border-b border-white/10">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#235741] border border-white/15 flex items-center justify-center shrink-0">
              <Lock size={22} className="text-[var(--erp-tomato-500)]" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight">
                Activación de Licencia Requerida
              </h1>
              <p className="text-xs text-[#C8DFD1] mt-0.5">
                Verificación criptográfica local sin conexión a internet (Ed25519)
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Aviso si falta pegar la llave pública en código */}
          {!keyReady && (
            <div className="p-3.5 rounded-xl border border-[var(--erp-tomato-border)] bg-[var(--erp-tomato-100)] text-[var(--erp-tomato-700)] text-xs flex items-start gap-2.5">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold">Llave pública Ed25519 pendiente de configurar</p>
                <p className="mt-0.5">
                  Pega tu llave pública real en <code className="font-mono font-bold">src/licensing/publicKey.ts</code> para validar licencias emitidas por tu miniapp.
                </p>
              </div>
            </div>
          )}

          {/* Bloque 1: Machine ID persistente */}
          <div className="erp-surface-alt p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--erp-text-secondary)]">
                <Cpu size={15} className="text-[var(--erp-fir-text)]" />
                <span>MACHINE ID DE ESTE EQUIPO</span>
              </div>
              <span className="text-[11px] font-semibold text-[var(--erp-text-muted)]">
                Persistente en esta instalación
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="flex-1 bg-[var(--erp-bg-surface)] border border-[var(--erp-border-strong)] rounded-xl px-4 py-3 font-mono text-base font-extrabold tracking-wider text-[var(--erp-fir-text)] select-all text-center sm:text-left">
                {machineId}
              </div>
              <button
                type="button"
                onClick={() => void handleCopyMachineId()}
                className="erp-btn-primary py-3 px-4 shrink-0"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                <span>{copied ? '¡Copiado!' : 'Copiar Machine ID'}</span>
              </button>
            </div>

            <p className="text-[11px] text-[var(--erp-text-muted)]">
              Copia este identificador y envíalo al administrador o introdúcelo en la miniapp generadora para emitir la licencia de esta máquina.
            </p>
          </div>

          {/* Bloque 2: Pegar código o subir archivo de licencia */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="license-code-input"
                className="text-xs font-bold text-[var(--erp-text-secondary)] flex items-center gap-2"
              >
                <KeyRound size={15} className="text-[var(--erp-tomato-600)]" />
                <span>CÓDIGO O ARCHIVO DE LICENCIA</span>
              </label>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="erp-btn-secondary py-1.5 px-3"
              >
                <Upload size={14} />
                <span>Cargar archivo (.lic / .json / .txt)</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".lic,.json,.txt,application/json,text/plain"
                onChange={handleFileInputChange}
                className="hidden"
              />
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-xl transition-colors ${
                isDragging ? 'ring-2 ring-[var(--erp-fir-800)] bg-[var(--erp-fir-100)]/40' : ''
              }`}
            >
              <textarea
                id="license-code-input"
                rows={5}
                value={licenseInput}
                onChange={(e) => setLicenseInput(e.target.value)}
                placeholder="Pega aquí el código de licencia (formato Token Base64.Firma o JSON) o arrastra tu archivo .lic / .json..."
                className="erp-input font-mono text-xs resize-y leading-relaxed"
              />
            </div>

            {loadedFileName && (
              <div className="flex items-center gap-2 text-[11px] text-[var(--erp-text-secondary)]">
                <FileText size={13} className="text-[var(--erp-fir-text)]" />
                <span>Archivo cargado: <strong>{loadedFileName}</strong></span>
              </div>
            )}

            {/* Resultado de la verificación */}
            {renderStatusBanner()}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-[var(--erp-text-muted)]">
                El sistema permanecerá bloqueado hasta ingresar una licencia válida.
              </span>
              <button
                type="submit"
                disabled={!licenseInput.trim()}
                className="erp-btn-primary py-3 px-6 text-xs"
              >
                <ShieldCheck size={16} />
                <span>Validar y Activar ERP</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Pie discreto */}
      <div className="max-w-2xl w-full mx-auto text-center text-[11px] text-[var(--erp-text-muted)]">
        NexaCore-ERP · Validación criptográfica offline Ed25519 · AITech Soluciones
      </div>
    </div>
  );
};
