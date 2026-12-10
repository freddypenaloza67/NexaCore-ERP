import React, { useState, useEffect } from 'react';
import {
  Building2,
  Coins,
  Save,
  Check,
  Clock,
  TrendingUp,
  Percent,
  ShieldAlert,
  AlertCircle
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
  const [rateFeedback, setRateFeedback] = useState<string | null>(null);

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

    const formattedRif = rif.trim().toUpperCase();
    setCompany({
      ...state.company!,
      id: 'main-company',
      name: name.trim(),
      rif: formattedRif,
      address: address.trim(),
      phone: phone.trim()
    });
    setRifError(null);
    setSaveFeedback('Datos de la empresa guardados correctamente.');
    setTimeout(() => setSaveFeedback(null), 3500);
  };

  const handleRateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(newRate);
    if (isNaN(parsed) || parsed <= 0) {
      setRateFeedback('Por favor introduce un valor numérico positivo válido');
      return;
    }

    const rounded = Math.round((parsed + Number.EPSILON) * 100) / 100;
    updateExchangeRate(rounded);
    setNewRate('');
    setRateFeedback('Tasa oficial de cambio registrada con éxito.');
    setTimeout(() => setRateFeedback(null), 3500);
  };

  const handleSaveTaxRates = (e: React.FormEvent) => {
    e.preventDefault();
    updateTaxRates({
      general: Number(generalIva),
      reduced: Number(reducedIva),
      exempt: 0.00
    });
    setTaxFeedback('Alícuotas de IVA guardadas correctamente.');
    setTimeout(() => setTaxFeedback(null), 3500);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8 bg-slate-50/50 min-h-full">
      {/* Header section with title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/60 pb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Configuración del Sistema
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Datos fiscales de tu empresa, parámetros impositivos y control de divisas.
          </p>
        </div>

        {/* Tab pills */}
        <div className="inline-flex p-1 bg-slate-200/60 rounded-2xl self-start md:self-auto">
          <button
            onClick={() => setActiveTab('empresa')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'empresa'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 size={16} />
            <span>Datos de Mi Empresa</span>
          </button>

          <button
            onClick={() => setActiveTab('fiscal')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'fiscal'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Coins size={16} />
            <span>Parámetros Fiscales y Moneda</span>
          </button>
        </div>
      </div>

      {/* TAB: DATOS DE MI EMPRESA */}
      {activeTab === 'empresa' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-7 shadow-xs">
          <div className="flex items-center gap-3.5 mb-6">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
              <Building2 size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Información Legal y Fiscal
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Estos datos se usarán en todos los documentos fiscales (Facturas, Retenciones, Libros).
              </p>
            </div>
          </div>

          {saveFeedback && (
            <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200/80 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2.5">
              <Check size={16} className="text-emerald-600" />
              <span>{saveFeedback}</span>
            </div>
          )}

          <form onSubmit={handleSaveCompany} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Razón Social / Nombre Comercial *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 font-medium text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                RIF (Registro de Información Fiscal) *
              </label>
              <input
                type="text"
                required
                placeholder="Ej: J-12345678-9"
                value={rif}
                onChange={(e) => {
                  setRif(e.target.value);
                  if (rifError) setRifError(null);
                }}
                className={`w-full border rounded-xl px-4 py-3 text-slate-900 font-bold text-sm focus:ring-2 outline-none transition-all ${
                  rifError ? 'border-red-500 focus:ring-red-200 bg-red-50' : 'border-slate-200 focus:ring-blue-500'
                }`}
              />
              {rifError && (
                <div className="flex items-center gap-1.5 mt-1.5 text-red-600 text-xs font-medium">
                  <AlertCircle size={14} />
                  <span>{rifError}</span>
                </div>
              )}
              <p className="text-[11px] text-slate-400 mt-1">
                Formato obligatorio: Letra (J/V/E/G/P) + guion + 8 números + guion + 1 dígito verificador.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Dirección Fiscal
              </label>
              <textarea
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-all resize-none"
                placeholder="Ej: Av. Francisco de Miranda, Edif. Galipán, Piso 5, Chacao, Caracas"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Teléfono de Contacto
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-all"
                placeholder="Ej: 0212-5551234"
              />
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/20 transition-all cursor-pointer"
              >
                <Save size={16} />
                <span>Guardar Datos de Mi Empresa</span>
              </button>
            </div>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-400">
            <ShieldAlert size={16} className="text-amber-500 shrink-0 mt-0.5" />
            <span>
              El RIF debe ser válido según formato SENIAT. Una vez guardado, será inmutable en los documentos emitidos.
            </span>
          </div>
        </div>
      )}

      {/* TAB: PARÁMETROS FISCALES Y MONEDA */}
      {activeTab === 'fiscal' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Card: Alícuotas de IVA */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-7 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3.5 mb-6">
                <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
                  <Percent size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Alícuotas de IVA Vigentes (SENIAT)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Porcentajes aplicados en la emisión y recepción de facturación legal.
                  </p>
                </div>
              </div>

              {taxFeedback && (
                <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200/80 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2.5">
                  <Check size={16} className="text-emerald-600" />
                  <span>{taxFeedback}</span>
                </div>
              )}

              <form onSubmit={handleSaveTaxRates} className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-50/80 rounded-xl border border-slate-100">
                  <div>
                    <span className="font-bold text-xs text-slate-800 block">Alícuota General</span>
                    <span className="text-[11px] text-slate-500">Tasa estándar (16%)</span>
                  </div>
                  <div className="flex items-center gap-1.5 w-28">
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={generalIva}
                      onChange={(e) => setGeneralIva(parseFloat(e.target.value) || 0)}
                      className="w-full text-right font-bold text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <span className="text-xs font-bold text-slate-600">%</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-slate-50/80 rounded-xl border border-slate-100">
                  <div>
                    <span className="font-bold text-xs text-slate-800 block">Alícuota Reducida</span>
                    <span className="text-[11px] text-slate-500">Bienes esenciales / sector especial (8%)</span>
                  </div>
                  <div className="flex items-center gap-1.5 w-28">
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={reducedIva}
                      onChange={(e) => setReducedIva(parseFloat(e.target.value) || 0)}
                      className="w-full text-right font-bold text-xs px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <span className="text-xs font-bold text-slate-600">%</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-slate-50/80 rounded-xl border border-slate-100 opacity-80">
                  <div>
                    <span className="font-bold text-xs text-slate-800 block">Exento / No Sujeto</span>
                    <span className="text-[11px] text-slate-500">Alimentos y medicinas (0%)</span>
                  </div>
                  <div className="flex items-center gap-1.5 w-28">
                    <input
                      type="number"
                      step="0.01"
                      disabled
                      value={0}
                      className="w-full text-right font-bold text-xs px-3 py-2 bg-slate-100 border border-slate-200 text-slate-400 rounded-lg"
                    />
                    <span className="text-xs font-bold text-slate-400">%</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full mt-4 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                >
                  <Save size={15} />
                  <span>Guardar Alícuotas Fiscales</span>
                </button>
              </form>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-start gap-2.5 text-xs text-slate-400">
              <ShieldAlert size={16} className="text-amber-500 shrink-0 mt-0.5" />
              <span>
                Las alícuotas configuradas aplicarán a todas las facturas y comprobantes generados desde el sistema.
              </span>
            </div>
          </div>

          {/* Card: Tasa de Cambio y Registro Histórico */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-7 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3.5 mb-6">
                <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
                  <TrendingUp size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Tasa de Cambio Oficial (BCV)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Paridad cambiaria de referencia para asientos en Bolívares y USD.
                  </p>
                </div>
              </div>

              {rateFeedback && (
                <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200/80 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2.5">
                  <Check size={16} className="text-emerald-600" />
                  <span>{rateFeedback}</span>
                </div>
              )}

              {/* Formulario de actualización rápida */}
              <form onSubmit={handleRateSubmit} className="mb-6">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Actualizar Tasa Oficial (Bs. / USD)
                </label>
                <div className="flex gap-2.5">
                  <div className="relative flex-1">
                    <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-xs">Bs.</span>
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder={state.exchangeRate.rate.toFixed(2)}
                      value={newRate}
                      onChange={(e) => setNewRate(e.target.value)}
                      className="w-full pl-10 pr-3 py-2 text-slate-900 font-bold text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/15 transition-all cursor-pointer whitespace-nowrap"
                  >
                    Actualizar
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-2">
                  Tasa activa actualmente: <strong className="text-slate-800 font-extrabold">{formatMoney(state.exchangeRate.rate, 'BS')}</strong>
                </p>
              </form>

              {/* Historial de Tasas */}
              <div>
                <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                  <Clock size={13} className="text-slate-400" />
                  <span>Historial de Actualizaciones</span>
                </div>
                <div className="border border-slate-100 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/80 text-slate-400 font-bold border-b border-slate-100 uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-4">Tasa Registrada</th>
                        <th className="py-2.5 px-4">Fecha y Hora</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {(state.exchangeRate.history || []).map((item, idx) => (
                        <tr key={item.id} className={idx === 0 ? 'bg-emerald-50/30 font-bold' : ''}>
                          <td className="py-2.5 px-4 text-slate-800">
                            {formatMoney(item.rate, 'BS')}
                            {idx === 0 && (
                              <span className="ml-2 text-[9px] text-emerald-700 font-bold bg-emerald-100/80 px-2 py-0.5 rounded-full">
                                Vigente
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-slate-400 text-[11px]">
                            {new Date(item.date).toLocaleString('es-VE', {
                              dateStyle: 'short',
                              timeStyle: 'medium'
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
