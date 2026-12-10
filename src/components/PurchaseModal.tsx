import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Calculator, FileText, AlertCircle } from 'lucide-react';
import { useApp } from '../AppContext';
import type { PurchaseItem, PurchaseInvoice } from '../types';
import { formatMoney } from '../utils/formatters';

interface PurchaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (purchase: Omit<PurchaseInvoice, 'id'>) => void;
  initialPurchase?: PurchaseInvoice | null;
}

export const PurchaseModal: React.FC<PurchaseModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialPurchase
}) => {
  const { state } = useApp();
  const [supplierId, setSupplierId] = useState('');
  const [date, setDate] = useState('');
  const [controlNumber, setControlNumber] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [type, setType] = useState<'compra' | 'nota_debito' | 'nota_credito'>('compra');
  const [items, setItems] = useState<PurchaseItem[]>([]);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Temporary item form state
  const [itemDesc, setItemDesc] = useState('');
  const [itemQty, setItemQty] = useState('');
  const [itemPriceUsd, setItemPriceUsd] = useState('');
  const [itemIvaRate, setItemIvaRate] = useState<'general' | 'reduced' | 'exempt'>('general');

  useEffect(() => {
    if (initialPurchase) {
      setSupplierId(initialPurchase.supplierId);
      setDate(initialPurchase.date.split('T')[0]);
      setControlNumber(initialPurchase.controlNumber);
      setInvoiceNumber(initialPurchase.invoiceNumber);
      setType(initialPurchase.type);
      setItems(initialPurchase.items);
    } else {
      const today = new Date().toISOString().split('T')[0];
      setSupplierId('');
      setDate(today);
      setControlNumber('');
      setInvoiceNumber('');
      setType('compra');
      setItems([]);
    }
    setSaveFeedback(null);
  }, [initialPurchase, isOpen]);

  if (!isOpen) return null;

  // Calculations
  const calculateTotals = () => {
    const taxRates = state.taxRates;
    let baseGeneral = 0, baseReduced = 0, baseExempt = 0;
    let ivaGeneral = 0, ivaReduced = 0;

    items.forEach(item => {
      const lineTotal = item.quantity * item.unitPriceUsd;
      if (item.ivaRate === 'general') {
        baseGeneral += lineTotal;
        ivaGeneral += lineTotal * (taxRates.general / 100);
      } else if (item.ivaRate === 'reduced') {
        baseReduced += lineTotal;
        ivaReduced += lineTotal * (taxRates.reduced / 100);
      } else {
        baseExempt += lineTotal;
      }
    });

    const totalIva = ivaGeneral + ivaReduced;
    const totalAmountUsd = baseGeneral + baseReduced + baseExempt + totalIva;
    const totalAmountBs = totalAmountUsd * state.exchangeRate.rate;

    // Retenciones
    const supplier = state.suppliers.find(s => s.id === supplierId);
    const withholdingIvaRate = supplier?.withholdingIvaRate ?? 75;
    const withholdingIslrRate = supplier?.withholdingIslrRate ?? 0;
    const withholdingIva = totalIva * (withholdingIvaRate / 100);
    const withholdingIslr = (baseGeneral + baseReduced + baseExempt) * (withholdingIslrRate / 100);

    return {
      baseGeneral, baseReduced, baseExempt,
      ivaGeneral, ivaReduced, totalIva,
      totalAmountUsd, totalAmountBs,
      withholdingIva, withholdingIslr
    };
  };

  const totals = calculateTotals();

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemDesc.trim() || !itemQty || !itemPriceUsd) return;

    const newItem: PurchaseItem = {
      id: `item-${Date.now()}`,
      description: itemDesc.trim(),
      quantity: parseFloat(itemQty),
      unitPriceUsd: parseFloat(itemPriceUsd),
      ivaRate: itemIvaRate
    };
    setItems([...items, newItem]);
    setItemDesc('');
    setItemQty('');
    setItemPriceUsd('');
    setItemIvaRate('general');
  };

  const handleRemoveItem = (itemId: string) => {
    setItems(items.filter(i => i.id !== itemId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId) {
      setSaveFeedback('Debe seleccionar un proveedor');
      return;
    }
    if (items.length === 0) {
      setSaveFeedback('Debe agregar al menos un ítem');
      return;
    }

    const purchaseData: Omit<PurchaseInvoice, 'id'> = {
      supplierId,
      date: new Date(date + 'T00:00:00').toISOString(),
      controlNumber: controlNumber.trim(),
      invoiceNumber: invoiceNumber.trim(),
      type,
      items,
      ...totals
    };

    onSave(purchaseData);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl overflow-hidden border border-slate-100 animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            <FileText size={20} className="text-blue-400" />
            <h2 className="font-bold text-base">
              {initialPurchase ? 'Editar Factura de Compra' : 'Registrar Factura de Compra'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Header Info */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-slate-50/80 p-4 rounded-xl border border-slate-100">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Proveedor *
              </label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white cursor-pointer"
              >
                <option value="">Seleccionar proveedor...</option>
                {state.suppliers.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.rif})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Fecha *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 font-bold text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Nº Control SENIAT *
              </label>
              <input
                type="text"
                required
                value={controlNumber}
                onChange={(e) => setControlNumber(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 font-bold text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                placeholder="000-00000001"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Nº Factura Proveedor *
              </label>
              <input
                type="text"
                required
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 font-bold text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                placeholder="001-00001234"
              />
            </div>
          </div>

          {/* Type Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Tipo de Documento:</span>
            <div className="inline-flex p-1 bg-slate-200/60 rounded-xl">
              {(['compra', 'nota_debito', 'nota_credito'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                    type === t
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t === 'compra' ? 'Factura Compra' : t === 'nota_debito' ? 'Nota Débito' : 'Nota Crédito'}
                </button>
              ))}
            </div>
          </div>

          {/* Items Section */}
          <div className="border border-slate-200/80 rounded-xl overflow-hidden">
            {/* Add Item Form */}
            <div className="p-4 bg-slate-50/80 border-b border-slate-100">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
                <Calculator size={14} className="text-blue-600" />
                <span>Agregar Ítem / Concepto</span>
              </div>
              <form onSubmit={handleAddItem} className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Descripción *</label>
                  <input
                    type="text"
                    required
                    value={itemDesc}
                    onChange={(e) => setItemDesc(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                    placeholder="Ej: Compra mercancía / Servicio contable"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Cant. *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={itemQty}
                    onChange={(e) => setItemQty(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 font-bold text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white text-right"
                    placeholder="1.00"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Precio $ *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-xs">$</span>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={itemPriceUsd}
                      onChange={(e) => setItemPriceUsd(e.target.value)}
                      className="w-full pl-8 pr-4 py-2.5 border border-slate-200 rounded-xl text-slate-900 font-bold text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white text-right"
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">IVA *</label>
                  <select
                    value={itemIvaRate}
                    onChange={(e) => setItemIvaRate(e.target.value as 'general' | 'reduced' | 'exempt')}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 font-bold text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white cursor-pointer"
                  >
                    <option value="general">General (16%)</option>
                    <option value="reduced">Reducida (8%)</option>
                    <option value="exempt">Exento (0%)</option>
                  </select>
                </div>
                <div>
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
                  >
                    <Plus size={14} />
                    <span>Agregar</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Items List */}
            <div className="max-h-64 overflow-y-auto">
              {items.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  <FileText size={32} className="mx-auto mb-2 opacity-50" />
                  <p className="text-xs">No hay ítems agregados</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50/80 border-b border-slate-100 sticky top-0 z-10">
                    <tr className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <th className="py-2.5 px-4">Descripción</th>
                      <th className="py-2.5 px-4 text-right">Cant.</th>
                      <th className="py-2.5 px-4 text-right">Precio $</th>
                      <th className="py-2.5 px-4">IVA</th>
                      <th className="py-2.5 px-4 text-right">Subtotal $</th>
                      <th className="py-2.5 px-4 text-center">Acc.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {items.map((item) => {
                      const lineTotal = item.quantity * item.unitPriceUsd;
                      const ivaLabel = item.ivaRate === 'general' ? '16%' : item.ivaRate === 'reduced' ? '8%' : 'Exento';
                      const ivaColor = item.ivaRate === 'general' ? 'text-blue-600' : item.ivaRate === 'reduced' ? 'text-emerald-600' : 'text-slate-500';
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/80">
                          <td className="py-3 px-4 font-medium text-slate-900 text-sm">{item.description}</td>
                          <td className="py-3 px-4 text-right text-slate-600 font-mono text-xs">{item.quantity}</td>
                          <td className="py-3 px-4 text-right text-slate-600 font-mono text-xs">${item.unitPriceUsd.toFixed(2)}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${ivaColor} bg-transparent`}>{ivaLabel}</span>
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-slate-900 text-sm">${lineTotal.toFixed(2)}</td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.id)}
                              className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                              title="Eliminar ítem"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Totals Summary */}
          <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-100 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
              <Calculator size={14} className="text-blue-600" />
              <span>Totales Calculados (Base Imponible en USD)</span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="bg-white p-3 rounded-lg border border-slate-100">
                <span className="text-slate-500 block">Base General</span>
                <span className="font-bold text-slate-900">{formatMoney(totals.baseGeneral, 'USD')}</span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-slate-100">
                <span className="text-slate-500 block">Base Reducida</span>
                <span className="font-bold text-slate-900">{formatMoney(totals.baseReduced, 'USD')}</span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-slate-100">
                <span className="text-slate-500 block">Base Exenta</span>
                <span className="font-bold text-slate-900">{formatMoney(totals.baseExempt, 'USD')}</span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-slate-100">
                <span className="text-slate-500 block">Total IVA</span>
                <span className="font-bold text-blue-700">{formatMoney(totals.totalIva, 'USD')}</span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="bg-white p-3 rounded-lg border border-slate-100">
                <span className="text-slate-500 block">Total USD</span>
                <span className="font-bold text-slate-900 text-lg">{formatMoney(totals.totalAmountUsd, 'USD')}</span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-slate-100">
                <span className="text-slate-500 block">Total Bs.</span>
                <span className="font-bold text-emerald-800 text-lg">{formatMoney(totals.totalAmountBs, 'BS')}</span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-slate-100">
                <span className="text-slate-500 block">Ret. IVA (75%)</span>
                <span className="font-bold text-amber-700">{formatMoney(totals.withholdingIva, 'USD')}</span>
              </div>
              <div className="bg-white p-3 rounded-lg border border-slate-100">
                <span className="text-slate-500 block">Ret. ISLR</span>
                <span className="font-bold text-rose-700">{formatMoney(totals.withholdingIslr, 'USD')}</span>
              </div>
            </div>
          </div>

          {saveFeedback && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold flex items-center gap-2">
              <AlertCircle size={14} />
              <span>{saveFeedback}</span>
            </div>
          )}

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100 sticky bottom-0 bg-white/95 backdrop-blur-sm pb-4 mt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-600/20 transition-all"
            >
              {initialPurchase ? 'Actualizar Factura' : 'Registrar Factura de Compra'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
