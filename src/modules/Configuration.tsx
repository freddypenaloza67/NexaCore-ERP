import React, { useState, useEffect } from 'react';
import {
  Building2,
  Coins,
  Save,
  Check,
  Percent,
  ShieldAlert,
  AlertCircle,
  History,
  DollarSign,
  RotateCcw,
  RefreshCw,
  KeyRound,
  ShieldCheck,
  Copy,
  LogOut
} from 'lucide-react';
import { useApp } from '../AppContext';
import { formatMoney, validateRIF } from '../utils/formatters';
import type { LicenseValidationResult } from '../licensing/licenseValidator';

interface ConfigurationProps {
  machineId?: string;
  licenseState?: LicenseValidationResult;
  onDeactivateLicense?: () => void;
}

export const Configuration: React.FC<ConfigurationProps> = ({
  machineId = '',
  licenseState,
  onDeactivateLicense
}) => {
  const [activeTab, setActiveTab] = useState<'empresa' | 'fiscal' | 'licencia'>('empresa');
  const [copiedId, setCopiedId] = useState(false);
  const {
    state,
    bcvSyncStatus,
    setCompany,
    updateExchangeRate,
    syncBcvRate,
    setAutoBcvSync,
    updateTaxRates
  } = useApp();

  const [name, setName] = useState('');
  const [rif, setRif] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [rifError, setRifError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const [newRate, setNewRate] = useState<string>('');
  const [generalIva, setGeneralIva] = useState<number>(state.taxRates?.general ?? 16.00);
  const [reducedIva, setReducedIva] = useState<number>(state.taxRates?.reduced ?? 8.00);
  const [taxFeedback, setTaxFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (state.company) {
      setName(state.company.name);
      setRif(state.company.rif);
      setAddress(state.company.address);
      setPhone(state.company.phone);
    }
  }, [state.company]);

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateRIF(rif);
    if (!validation.isValid) {
      setRifError(validation.error || 'RIF inválido');
      return;
    }

    setRifError(null);
    setCompany({
      id: state.company?.id || 'main-company',
      name: name.trim(),
      rif: rif.trim().toUpperCase(),
      address: address.trim(),
      phone: phone.trim()
    });
    setSaveFeedback('Datos de empresa actualizados correctamente');
    setTimeout(() => setSaveFeedback(null), 3000);
  };

  const handleUpdateRate = () => {
    const rateValue = parseFloat(newRate.replace(',', '.'));
    if (isNaN(rateValue) || rateValue <= 0) {
      setTaxFeedback('Ingrese una tasa válida mayor a cero');
      return;
    }
    updateExchangeRate(rateValue, 'Manual');
    setTaxFeedback(`Tasa actualizada a Bs. ${formatMoney(rateValue)} / USD`);
    setNewRate('');
    setTimeout(() => setTaxFeedback(null), 3000);
  };

  const handleSyncBcv = async () => {
    const res = await syncBcvRate();
    if (res.success && res.rate !== undefined) {
      setTaxFeedback(`Tasa sincronizada automáticamente con BCV: Bs. ${formatMoney(res.rate)} / USD`);
    } else {
      setTaxFeedback(res.error || 'No se pudo consultar la cotización BCV');
    }
    setTimeout(() => setTaxFeedback(null), 4000);
  };

  const handleUpdateTaxRates = () => {
    updateTaxRates({ general: generalIva, reduced: reducedIva, exempt: 0 });
    setTaxFeedback('Alícuotas de IVA actualizadas');
    setTimeout(() => setTaxFeedback(null), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--erp-border)] pb-5">
        <h1 className="text-2xl font-extrabold text-[var(--erp-text-primary)] tracking-tight">
          Configuración General
        </h1>
        <p className="text-sm text-[var(--erp-text-secondary)] mt-1">
          Identidad fiscal de la empresa, tasa oficial BCV y alícuotas vigentes en NexaCore-ERP.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[var(--erp-border)] overflow-x-auto pb-px">
        <button
          type="button"
          onClick={() => setActiveTab('empresa')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'empresa'
              ? 'border-[var(--erp-tomato-600)] text-[var(--erp-fir-text)] bg-[var(--erp-bg-surface)] rounded-t-xl'
              : 'border-transparent text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
          }`}
        >
          <Building2 size={15} />
          Datos de Mi Empresa
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('fiscal')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'fiscal'
              ? 'border-[var(--erp-tomato-600)] text-[var(--erp-fir-text)] bg-[var(--erp-bg-surface)] rounded-t-xl'
              : 'border-transparent text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
          }`}
        >
          <Coins size={15} />
          Parámetros Fiscales y Moneda
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('licencia')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'licencia'
              ? 'border-[var(--erp-tomato-600)] text-[var(--erp-fir-text)] bg-[var(--erp-bg-surface)] rounded-t-xl'
              : 'border-transparent text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
          }`}
        >
          <KeyRound size={15} />
          Licencia Offline (Ed25519)
        </button>
      </div>

      <div className="erp-card p-6">
        {activeTab === 'empresa' && (
          <form onSubmit={handleSaveCompany} className="space-y-5 max-w-3xl">
            <div className="border-b border-[var(--erp-border)] pb-4">
              <h2 className="text-lg font-extrabold text-[var(--erp-text-primary)]">Datos de Empresa</h2>
              <p className="text-xs text-[var(--erp-text-secondary)] mt-0.5">Configuración de identidad fiscal para libros y comprobantes</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                Razón Social *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="erp-input"
                placeholder="Ej: Mi Empresa, C.A."
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                RIF *
              </label>
              <input
                type="text"
                value={rif}
                onChange={(e) => {
                  setRif(e.target.value.toUpperCase());
                  if (rifError) setRifError(null);
                }}
                className={`erp-input font-mono ${rifError ? 'border-[var(--erp-tomato-600)] bg-[var(--erp-tomato-100)]' : ''}`}
                placeholder="Ej: J-12345678-9"
              />
              {rifError && (
                <div className="flex items-center gap-2 mt-1.5 text-[var(--erp-tomato-600)] text-xs font-semibold">
                  <AlertCircle size={14} />
                  <span>{rifError}</span>
                </div>
              )}
              <p className="text-[11px] text-[var(--erp-text-muted)] mt-1">
                Formato: J/V/E/G/P + guion + 8 números + guion + dígito verificador
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                  Dirección Fiscal
                </label>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="erp-input resize-none"
                  placeholder="Dirección completa"
                  rows={2}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                  Teléfono
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="erp-input"
                  placeholder="Ej: 0212-5551111"
                />
              </div>
            </div>

            {saveFeedback && (
              <div className="flex items-center gap-2 p-3 bg-[var(--erp-fir-100)] border border-[var(--erp-fir-border)] text-[var(--erp-fir-text)] rounded-xl text-xs font-semibold">
                <Check size={15} />
                <span>{saveFeedback}</span>
              </div>
            )}

            <button type="submit" className="erp-btn-primary">
              <Save size={15} />
              Guardar Configuración
            </button>
          </form>
        )}

        {activeTab === 'fiscal' && (
          <div className="space-y-6">
            <div className="border-b border-[var(--erp-border)] pb-4">
              <h2 className="text-lg font-extrabold text-[var(--erp-text-primary)]">Parámetros Fiscales</h2>
              <p className="text-xs text-[var(--erp-text-secondary)] mt-0.5">Configuración de IVA y tasas de cambio oficiales</p>
            </div>

            {/* Tasa de Cambio */}
            <div className="erp-surface-alt p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-[var(--erp-fir-100)] text-[var(--erp-fir-text)] rounded-xl flex items-center justify-center">
                    <DollarSign size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--erp-text-primary)]">Tipo de Cambio BCV</h3>
                    <p className="text-[11px] text-[var(--erp-text-muted)]">
                      Origen: {state.exchangeRate.source || 'BCV Oficial'} ·{' '}
                      {state.exchangeRate.autoSync !== false ? 'Sincronización automática activa' : 'Modo manual'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAutoBcvSync(state.exchangeRate.autoSync === false)}
                    className="erp-btn-secondary py-2"
                  >
                    {state.exchangeRate.autoSync !== false ? 'Auto BCV: Activo' : 'Auto BCV: Inactivo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSyncBcv()}
                    disabled={bcvSyncStatus.loading}
                    className="erp-btn-primary py-2"
                  >
                    <RefreshCw size={14} className={bcvSyncStatus.loading ? 'animate-spin' : ''} />
                    <span>{bcvSyncStatus.loading ? 'Sincronizando...' : 'Sincronizar BCV'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div>
                  <p className="text-xs text-[var(--erp-text-secondary)] mb-1">Tasa actual</p>
                  <p className="text-xl font-extrabold font-mono tabular-nums text-[var(--erp-fir-text)]">
                    Bs. {formatMoney(state.exchangeRate.rate)} / USD
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">Ajuste manual</label>
                  <input
                    type="number"
                    value={newRate}
                    onChange={(e) => setNewRate(e.target.value)}
                    className="erp-input text-right font-mono font-bold text-base"
                    placeholder="0.00"
                    step="0.01"
                  />
                </div>
                <div>
                  <button type="button" onClick={handleUpdateRate} className="erp-btn-secondary w-full py-2.5">
                    <RotateCcw size={15} />
                    Aplicar Tasa Manual
                  </button>
                </div>
              </div>

              {state.exchangeRate.history && state.exchangeRate.history.length > 0 && (
                <div className="pt-3 border-t border-[var(--erp-border)]">
                  <h4 className="text-xs font-bold text-[var(--erp-text-secondary)] mb-2 flex items-center gap-2">
                    <History size={14} />
                    Historial reciente
                  </h4>
                  <div className="max-h-40 overflow-y-auto divide-y divide-[var(--erp-border)]">
                    {state.exchangeRate.history.slice(0, 10).map((rate) => (
                      <div key={rate.id} className="flex justify-between items-center py-1.5 text-xs">
                        <span className="font-mono text-[var(--erp-text-secondary)]">
                          {new Date(rate.date).toLocaleDateString('es-VE')}
                        </span>
                        <span className="font-bold font-mono tabular-nums text-[var(--erp-text-primary)]">
                          Bs. {formatMoney(rate.rate)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Alícuotas de IVA */}
            <div className="erp-surface-alt p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[var(--erp-fir-100)] text-[var(--erp-fir-text)] rounded-xl flex items-center justify-center">
                  <Percent size={18} />
                </div>
                <h3 className="text-sm font-bold text-[var(--erp-text-primary)]">Alícuotas de IVA</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">IVA General (%)</label>
                  <input
                    type="number"
                    value={generalIva}
                    onChange={(e) => setGeneralIva(parseFloat(e.target.value) || 0)}
                    className="erp-input text-right font-mono font-bold text-base"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">IVA Reducido (%)</label>
                  <input
                    type="number"
                    value={reducedIva}
                    onChange={(e) => setReducedIva(parseFloat(e.target.value) || 0)}
                    className="erp-input text-right font-mono font-bold text-base"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">IVA Exento (%)</label>
                  <div className="erp-input text-right font-mono font-bold text-base opacity-75">
                    0.00
                  </div>
                </div>
              </div>

              <button type="button" onClick={handleUpdateTaxRates} className="erp-btn-primary">
                <Save size={15} />
                Guardar Alícuotas
              </button>
            </div>

            {/* Retenciones */}
            <div className="erp-surface-alt p-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[var(--erp-tomato-100)] text-[var(--erp-tomato-600)] rounded-xl flex items-center justify-center">
                  <ShieldAlert size={18} />
                </div>
                <h3 className="text-sm font-bold text-[var(--erp-text-primary)]">Retenciones SENIAT</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-[var(--erp-text-muted)] mb-0.5">Retención IVA Proveedores</p>
                  <p className="font-bold text-[var(--erp-text-primary)]">75% (art. 4° Resolución 431/2015)</p>
                </div>
                <div>
                  <p className="text-[var(--erp-text-muted)] mb-0.5">Retención IVA Clientes</p>
                  <p className="font-bold text-[var(--erp-text-primary)]">75% — Por cobrar</p>
                </div>
              </div>
            </div>

            {taxFeedback && (
              <div className="flex items-center gap-2 p-3 bg-[var(--erp-fir-100)] border border-[var(--erp-fir-border)] text-[var(--erp-fir-text)] rounded-xl text-xs font-semibold">
                <Check size={15} />
                <span>{taxFeedback}</span>
              </div>
            )}
          </div>
        )}

        {activeTab === 'licencia' && (
          <div className="space-y-5 max-w-3xl">
            <div className="border-b border-[var(--erp-border)] pb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[var(--erp-text-primary)]">
                  Estado de Licencia Offline (Ed25519)
                </h2>
                <p className="text-xs text-[var(--erp-text-secondary)] mt-0.5">
                  Validación criptográfica local vinculada al Machine ID de este equipo
                </p>
              </div>
              {licenseState?.valid && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--erp-fir-100)] border border-[var(--erp-fir-border)] text-[var(--erp-fir-text)] text-xs font-extrabold">
                  <ShieldCheck size={15} />
                  {licenseState.message}
                </span>
              )}
            </div>

            <div className="erp-surface-alt p-5 space-y-3">
              <p className="text-xs font-bold text-[var(--erp-text-secondary)]">
                MACHINE ID DEL EQUIPO ACTUAL
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="flex-1 bg-[var(--erp-bg-surface)] border border-[var(--erp-border-strong)] rounded-xl px-4 py-2.5 font-mono text-sm font-extrabold text-[var(--erp-fir-text)] select-all">
                  {machineId || 'No disponible'}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!machineId) return;
                    void navigator.clipboard?.writeText(machineId);
                    setCopiedId(true);
                    window.setTimeout(() => setCopiedId(false), 2000);
                  }}
                  className="erp-btn-secondary py-2.5 px-4 shrink-0"
                >
                  {copiedId ? <Check size={15} /> : <Copy size={15} />}
                  <span>{copiedId ? '¡Copiado!' : 'Copiar'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="erp-surface-alt p-4">
                <p className="text-[var(--erp-text-muted)] mb-1">Vigencia / Vencimiento</p>
                <p className="font-mono font-extrabold text-sm text-[var(--erp-text-primary)]">
                  {licenseState?.data?.expiresAt || 'Sin vencimiento'}
                </p>
              </div>
              <div className="erp-surface-alt p-4">
                <p className="text-[var(--erp-text-muted)] mb-1">Titular</p>
                <p className="font-bold text-sm text-[var(--erp-text-primary)] truncate">
                  {licenseState?.data?.customerName || state.company?.name || 'Autorizado'}
                </p>
              </div>
              <div className="erp-surface-alt p-4">
                <p className="text-[var(--erp-text-muted)] mb-1">Plan / Tipo</p>
                <p className="font-bold text-sm text-[var(--erp-text-primary)]">
                  {licenseState?.data?.plan || 'Estándar'}
                </p>
              </div>
            </div>

            {onDeactivateLicense && (
              <div className="pt-2 border-t border-[var(--erp-border)] flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[var(--erp-text-secondary)]">
                  Si necesitas cambiar de licencia o probar otra firma, puedes cerrar la licencia actual y volver a la pantalla de activación.
                </p>
                <button
                  type="button"
                  onClick={onDeactivateLicense}
                  className="erp-btn-accent"
                >
                  <LogOut size={15} />
                  <span>Cambiar / Desactivar Licencia</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};