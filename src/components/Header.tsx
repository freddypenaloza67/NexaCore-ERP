import React, { useState, useEffect } from 'react';
import { Building2, TrendingUp, User, Calculator, X, RefreshCw } from 'lucide-react';
import { useApp } from '../AppContext';
import { formatMoney } from '../utils/formatters';
import { ThemeToggle } from './ThemeToggle';
import { CalculatorModal } from './CalculatorModal';

export const Header: React.FC = () => {
  const { state, bcvSyncStatus, updateExchangeRate, syncBcvRate, setAutoBcvSync } = useApp();
  const [calcOpen, setCalcOpen] = useState(false);
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [rateDraft, setRateDraft] = useState(() => String(state.exchangeRate.rate));
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F9') {
        e.preventDefault();
        setCalcOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleOpenRateModal = () => {
    setRateDraft(String(state.exchangeRate.rate));
    setSyncMessage(null);
    setRateModalOpen(true);
  };

  const handleSaveRate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(rateDraft);
    if (!isNaN(parsed) && parsed > 0) {
      updateExchangeRate(parsed, 'Manual');
      setRateModalOpen(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncMessage(null);
    const res = await syncBcvRate();
    if (res.success && res.rate !== undefined) {
      setRateDraft(String(res.rate));
      setSyncMessage(`Sincronizado con BCV Oficial: Bs. ${res.rate.toFixed(2)}`);
    } else {
      setSyncMessage(res.error || 'No se pudo obtener la cotización del BCV');
    }
  };

  const isAutoBcv = state.exchangeRate.autoSync !== false;

  return (
    <>
      <header className="h-20 bg-[var(--erp-bg-surface)] border-b border-[var(--erp-border)] flex items-center justify-between px-4 md:px-6 z-10 sticky top-0 shrink-0 gap-3">
        {/* Company Identity & Active User */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[var(--erp-fir-100)] border border-[var(--erp-fir-border)] text-[var(--erp-fir-text)] flex items-center justify-center shrink-0">
            <Building2 size={20} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-extrabold text-[var(--erp-text-primary)] truncate max-w-[180px] sm:max-w-xs md:max-w-md">
              {state.company?.name || 'NexaCore-ERP'}
            </span>
            <span className="text-[11px] font-mono text-[var(--erp-text-secondary)] truncate">
              {state.company?.rif} · Administrador General
            </span>
          </div>
        </div>

        {/* Tasa BCV (Auto), Calculadora [F9], Tema & Usuario */}
        <div className="flex items-center gap-2.5 md:gap-3 shrink-0">
          <button
            type="button"
            onClick={handleOpenRateModal}
            className="flex items-center gap-2 bg-[var(--erp-fir-100)] hover:bg-[var(--erp-bg-hover)] border border-[var(--erp-fir-border)] rounded-xl px-3 py-2 text-left transition-colors cursor-pointer"
            title={
              bcvSyncStatus.lastSyncedAt
                ? `Sincronizado BCV: ${new Date(bcvSyncStatus.lastSyncedAt).toLocaleTimeString('es-VE')}`
                : 'Clic para gestionar Tasa BCV'
            }
          >
            <TrendingUp size={15} className="text-[var(--erp-fir-text)] shrink-0" />
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-xs font-extrabold font-mono tabular-nums text-[var(--erp-fir-text)]">
                1 USD = {formatMoney(state.exchangeRate.rate, 'BS')}
              </span>
              <span className="text-[11px] font-bold text-[var(--erp-text-secondary)] hidden sm:inline">
                ({isAutoBcv ? 'BCV Auto' : 'Manual'})
              </span>
            </div>
          </button>

          {/* Calculadora F9 */}
          <button
            type="button"
            onClick={() => setCalcOpen(true)}
            className="flex items-center gap-2 bg-[var(--erp-bg-surface-alt)] hover:bg-[var(--erp-bg-hover)] border border-[var(--erp-border-strong)] rounded-xl px-3 py-2 text-xs font-bold text-[var(--erp-text-primary)] transition-colors cursor-pointer whitespace-nowrap"
            title="Abrir Calculadora (Tecla F9)"
          >
            <Calculator size={15} className="text-[var(--erp-tomato-600)] shrink-0" />
            <span className="hidden sm:inline">Calculadora</span>
            <span className="font-mono text-[11px] text-[var(--erp-text-muted)]">F9</span>
          </button>

          <ThemeToggle />

          <div className="hidden xl:block h-6 w-px bg-[var(--erp-border)]" />

          {/* User Avatar */}
          <div className="hidden xl:flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--erp-fir-100)] border border-[var(--erp-fir-border)] flex items-center justify-center text-[var(--erp-fir-text)] font-bold shrink-0">
              <User size={17} />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold text-[var(--erp-text-primary)] leading-tight">
                Administrador
              </span>
              <span className="text-[11px] text-[var(--erp-text-muted)] font-medium">
                NexaCore-ERP
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Modal rápido para sincronizar o ajustar Tasa BCV */}
      {rateModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="erp-modal w-full max-w-md overflow-hidden">
            <div className="erp-modal-header px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp size={17} className="text-[var(--erp-tomato-500)]" />
                <h2 className="font-bold text-sm">Cotización Oficial BCV</h2>
              </div>
              <button
                type="button"
                onClick={() => setRateModalOpen(false)}
                className="text-white/75 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X size={17} />
              </button>
            </div>
            <form onSubmit={handleSaveRate} className="p-5 space-y-4">
              <div className="erp-surface-alt p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[var(--erp-text-primary)]">
                    Sincronización automática BCV
                  </div>
                  <div className="text-[11px] text-[var(--erp-text-muted)]">
                    Consulta la tasa oficial al abrir y cada 30 min.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoBcvSync(!isAutoBcv)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    isAutoBcv
                      ? 'bg-[var(--erp-fir-800)] text-[var(--erp-fir-on-dark)]'
                      : 'bg-[var(--erp-bg-surface)] border border-[var(--erp-border-strong)] text-[var(--erp-text-secondary)]'
                  }`}
                >
                  {isAutoBcv ? 'Activa' : 'Inactiva'}
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleSyncNow()}
                disabled={bcvSyncStatus.loading}
                className="erp-btn-primary w-full py-2.5 justify-center"
              >
                <RefreshCw size={14} className={bcvSyncStatus.loading ? 'animate-spin' : ''} />
                <span>{bcvSyncStatus.loading ? 'Consultando BCV...' : 'Sincronizar con BCV ahora'}</span>
              </button>

              {syncMessage && (
                <div className="p-2.5 rounded-xl bg-[var(--erp-fir-100)] border border-[var(--erp-fir-border)] text-[var(--erp-fir-text)] text-xs font-semibold">
                  {syncMessage}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                  Ajuste manual (1 USD en Bs.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={rateDraft}
                  onChange={(e) => setRateDraft(e.target.value)}
                  className="erp-input font-mono text-lg font-extrabold text-right"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--erp-border)]">
                <button
                  type="button"
                  onClick={() => setRateModalOpen(false)}
                  className="erp-btn-secondary"
                >
                  Cerrar
                </button>
                <button type="submit" className="erp-btn-primary">
                  Guardar Tasa Manual
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <CalculatorModal isOpen={calcOpen} onClose={() => setCalcOpen(false)} />
    </>
  );
};