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
  RotateCcw
} from 'lucide-react';
import { useApp } from '../AppContext';
import { formatMoney } from '../utils/formatters';
import { validateRIF } from '../utils/formatters';

export const Configuration: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'empresa' | 'fiscal'>('empresa');
  const { state, setCompany, updateExchangeRate, updateTaxRates } = useApp();

  // Form state for Company
  const [name, setName] = useState('');
  const [rif, setRif] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [rifError, setRifError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Rate input state
  const [newRate, setNewRate] = useState<string>('');

  // Tax rates editing state
  const [generalIva, setGeneralIva] = useState<number>(state.taxRates?.general ?? 16.00);
  const [reducedIva, setReducedIva] = useState<number>(state.taxRates?.reduced ?? 8.00);
  const [taxFeedback, setTaxFeedback] = useState<string | null>(null);

  // Sync form with state.company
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

    const newCompany = {
      id: state.company?.id || 'main-company',
      name: name.trim(),
      rif: rif.trim().toUpperCase(),
      address: address.trim(),
      phone: phone.trim()
    };
    setCompany(newCompany);
    setSaveFeedback('Datos de empresa actualizados correctamente');
    setTimeout(() => setSaveFeedback(null), 3000);
  };

  const handleUpdateRate = () => {
    const rateValue = parseFloat(newRate.replace(',', '.'));
    if (isNaN(rateValue) || rateValue <= 0) {
      setSaveFeedback('Ingrese una tasa válida');
      return;
    }
    updateExchangeRate(rateValue);
    setSaveFeedback(`Tasa actualizada a Bs. ${formatMoney(rateValue)} / USD`);
    setNewRate('');
    setTimeout(() => setSaveFeedback(null), 3000);
  };

  const handleUpdateTaxRates = () => {
    updateTaxRates({ general: generalIva, reduced: reducedIva, exempt: 0 });
    setTaxFeedback('Alícuotas de IVA actualizadas');
    setTimeout(() => setTaxFeedback(null), 3000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between clay-card clay-hover:hover:shadow-lift transition-all duration-300">
        <h1 className="text-2xl font-black text-clay-text-primary tracking-tight">
          Configuración General
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-clay-border overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab('empresa')}
          className={`px-5 py-3 text-sm font-bold rounded-full border-b-2 transition-all duration-300 whitespace-nowrap ${
            activeTab === 'empresa'
              ? 'bg-clay-bg-button text-white border-clay-border-accent shadow-lift'
              : 'bg-clay-bg-card text-clay-text-secondary hover:bg-clay-bg-hover border-transparent'
          }`}
        >
          <Building2 size={16} className="mr-2" />
          Datos de Mi Empresa
        </button>
        <button
          onClick={() => setActiveTab('fiscal')}
          className={`px-5 py-3 text-sm font-bold rounded-full border-b-2 transition-all duration-300 whitespace-nowrap ${
            activeTab === 'fiscal'
              ? 'bg-clay-bg-button text-white border-clay-border-accent shadow-lift'
              : 'bg-clay-bg-card text-clay-text-secondary hover:bg-clay-bg-hover border-transparent'
          }`}
        >
          <Coins size={16} className="mr-2" />
          Parámetros Fiscales y Moneda
        </button>
      </div>

      {/* Tab Contenido */}
      <div className="clay-card clay-hover:hover:shadow-lift transition-all duration-300">
        {activeTab === 'empresa' && (
          <form onSubmit={handleSaveCompany} className="space-y-5">
            <div className="border-b border-clay-border pb-4">
              <h2 className="text-lg font-black text-clay-text-primary mb-4">Datos de Empresa</h2>
              <p className="text-sm text-clay-text-secondary">Configuración de identidad fiscal</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
                Razón Social *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="clay-input clay-rounded-md w-full"
                placeholder="Ej: Mi Empresa, C.A."
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
                RIF *
              </label>
              <input
                type="text"
                value={rif}
                onChange={(e) => setRif(e.target.value.toUpperCase())}
                className={`clay-input clay-rounded-md w-full ${rifError ? 'border-red-400 bg-red-50' : ''}`}
                placeholder="Ej: J-12345678-9"
              />
              {rifError && (
                <div className="flex items-center gap-2 mt-2 text-red-600 text-sm font-medium">
                  <AlertCircle size={14} />
                  <span>{rifError}</span>
                </div>
              )}
              <p className="text-[10px] text-clay-text-muted mt-1">
                Formato: J/V/E/G/P + guion + 8 números + guion + dígito verificador
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
                  Dirección Fiscal
                </label>
                <textarea
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="clay-input clay-rounded-md w-full resize-none"
                  placeholder="Dirección completa"
                  rows={2}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
                  Teléfono
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="clay-input clay-rounded-md w-full"
                  placeholder="Ej: 0212-5551111"
                />
              </div>
            </div>

            {saveFeedback && (
              <div className="flex items-center gap-2 p-3 bg-emerald-100 text-emerald-800 rounded-full clay-shadow-inner">
                <Check size={16} />
                <span>{saveFeedback}</span>
              </div>
            )}

            <button type="submit" className="clay-button clay-rounded-full w-full">
              <Save size={16} className="mr-2" />
              Guardar Configuración
            </button>
          </form>
        )}

        {activeTab === 'fiscal' && (
          <div className="space-y-5">
            <div className="border-b border-clay-border pb-4">
              <h2 className="text-lg font-black text-clay-text-primary mb-4">Parámetros Fiscales</h2>
              <p className="text-sm text-clay-text-secondary">Configuración de IVA y tasas de cambio</p>
            </div>

            {/* Tasa de Cambio */}
            <div className="clay-badge clay-rounded-md p-4 clay-hover:hover:shadow-lift transition-all duration-300">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 bg-clay-bg-accent text-clay-text-accent rounded-lg flex items-center justify-center">
                  <DollarSign size={18} />
                </div>
                <h3 className="text-base font-bold text-clay-text-primary">Tipo de Cambio BCV</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-xs text-clay-text-muted mb-1">Tasa actual</p>
                  <p className="text-xl font-black text-clay-text-primary">Bs. {formatMoney(state.exchangeRate.rate)} / USD</p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-clay-text-accent mb-2">Nueva tasa</label>
                  <input
                    type="number"
                    value={newRate}
                    onChange={(e) => setNewRate(e.target.value)}
                    className="clay-input clay-rounded-md text-right font-bold text-lg"
                    placeholder="0.00"
                    step="0.01"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    onClick={handleUpdateRate}
                    className="clay-button clay-rounded-md w-full"
                  >
                    <RotateCcw size={16} className="mr-2" />
                    Actualizar
                  </button>
                </div>
              </div>

              {/* Historial de tasas */}
              {state.exchangeRate.history && state.exchangeRate.history.length > 0 && (
                <>
                  <div className="pt-3 mt-3 border-t border-clay-border">
                    <h4 className="text-xs font-bold text-clay-text-accent mb-2 flex items-center gap-2">
                      <History size={14} />
                      Historial reciente
                    </h4>
                    <div className="max-h-48 overflow-y-auto">
                      {state.exchangeRate.history.slice(0, 10).map((rate) => (
                        <div key={rate.id} className="flex justify-between items-center py-1.5 border-b border-clay-border last:border-0 text-xs">
                          <span className="text-clay-text-secondary">
                            {new Date(rate.date).toLocaleDateString('es-VE')}
                          </span>
                          <span className="font-bold text-clay-text-primary">
                            Bs. {formatMoney(rate.rate)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Alícuotas de IVA */}
            <div className="clay-badge clay-rounded-md p-4 clay-hover:hover:shadow-lift transition-all duration-300">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 bg-clay-bg-accent text-clay-text-accent rounded-lg flex items-center justify-center">
                  <Percent size={18} />
                </div>
                <h3 className="text-base font-bold text-clay-text-primary">Alícuotas de IVA</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-clay-text-accent mb-2">IVA General (16%)</label>
                  <input
                    type="number"
                    value={generalIva}
                    onChange={(e) => setGeneralIva(parseFloat(e.target.value) || 0)}
                    className="clay-input clay-rounded-md text-right font-bold text-lg"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-clay-text-accent mb-2">IVA Reducido (8%)</label>
                  <input
                    type="number"
                    value={reducedIva}
                    onChange={(e) => setReducedIva(parseFloat(e.target.value) || 0)}
                    className="clay-input clay-rounded-md text-right font-bold text-lg"
                    step="0.01"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-clay-text-accent mb-2">IVA Exento (0%)</label>
                  <div className="clay-input clay-rounded-md text-right font-bold text-lg bg-clay-bg-hover">
                    0.00
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <button
                  onClick={handleUpdateTaxRates}
                  className="clay-button clay-rounded-md"
                >
                  <Save size={16} className="mr-2" />
                  Guardar Alícuotas
                </button>
              </div>
            </div>

            {/* Retenciones */}
            <div className="clay-badge clay-rounded-md p-4 clay-hover:hover:shadow-lift transition-all duration-300 border-l-4 border-clay-border-accent">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 bg-clay-bg-accent text-clay-text-accent rounded-lg flex items-center justify-center">
                  <ShieldAlert size={18} />
                </div>
                <h3 className="text-base font-bold text-clay-text-primary">Retenciones SENIAT</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-clay-text-muted mb-1">Retención IVA Proveedores</p>
                  <p className="font-bold text-clay-text-primary">75% (art. 4° Resolución 431/2015)</p>
                </div>
                <div>
                  <p className="text-clay-text-muted mb-1">Retención IVA Clientes</p>
                  <p className="font-bold text-clay-text-primary">75% - Por cobrar</p>
                </div>
              </div>
            </div>

            {taxFeedback && (
              <div className="flex items-center gap-2 p-3 bg-emerald-100 text-emerald-800 rounded-full clay-shadow-inner">
                <Check size={16} />
                <span>{taxFeedback}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};