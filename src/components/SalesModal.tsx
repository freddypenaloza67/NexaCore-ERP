import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, Calculator, FileText, AlertCircle } from 'lucide-react';
import { useApp } from '../AppContext';
import type { SalesItem, SalesInvoice } from '../types';
import { formatMoney } from '../utils/formatters';

interface SalesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (sale: Omit<SalesInvoice, 'id'>) => void;
  initialSale?: SalesInvoice | null;
}

export const SalesModal: React.FC<SalesModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialSale
}) => {
  const { state } = useApp();
  const [clientId, setClientId] = useState('');
  const [date, setDate] = useState('');
  const [controlNumber, setControlNumber] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [type, setType] = useState<'venta' | 'nota_debito' | 'nota_credito'>('venta');
  const [items, setItems] = useState<SalesItem[]>([]);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  const [itemDesc, setItemDesc] = useState('');
  const [itemQty, setItemQty] = useState('');
  const [itemPriceUsd, setItemPriceUsd] = useState('');
  const [itemIvaRate, setItemIvaRate] = useState<'general' | 'reduced' | 'exempt'>('general');

  useEffect(() => {
    if (initialSale) {
      setClientId(initialSale.clientId);
      setDate(initialSale.date.split('T')[0]);
      setControlNumber(initialSale.controlNumber);
      setInvoiceNumber(initialSale.invoiceNumber);
      setType(initialSale.type);
      setItems(initialSale.items);
    } else {
      const today = new Date().toISOString().split('T')[0];
      setClientId('');
      setDate(today);
      setControlNumber('');
      setInvoiceNumber('');
      setType('venta');
      setItems([]);
    }
    setSaveFeedback(null);
  }, [initialSale, isOpen]);

  if (!isOpen) return null;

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

    const client = state.clients.find(c => c.id === clientId);
    const withholdingIvaRate = client?.withholdingIvaRate ?? 75;
    const withholdingIslrRate = client?.withholdingIslrRate ?? 0;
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

  const handleAddItem = () => {
    const qty = parseFloat(itemQty);
    const price = parseFloat(itemPriceUsd);
    if (!itemDesc.trim() || isNaN(qty) || qty <= 0 || isNaN(price) || price < 0) {
      setSaveFeedback('Complete descripción, cantidad y precio válidos para agregar el ítem');
      return;
    }

    const newItem: SalesItem = {
      id: `item-${Date.now()}`,
      description: itemDesc.trim(),
      quantity: qty,
      unitPriceUsd: price,
      ivaRate: itemIvaRate
    };
    setItems([...items, newItem]);
    setItemDesc('');
    setItemQty('');
    setItemPriceUsd('');
    setItemIvaRate('general');
    setSaveFeedback(null);
  };

  const handleRemoveItem = (itemId: string) => {
    setItems(items.filter(i => i.id !== itemId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) {
      setSaveFeedback('Debe seleccionar un cliente');
      return;
    }
    if (items.length === 0) {
      setSaveFeedback('Debe agregar al menos un ítem');
      return;
    }

    const saleData: Omit<SalesInvoice, 'id'> = {
      clientId,
      date: new Date(date + 'T00:00:00').toISOString(),
      controlNumber: controlNumber.trim(),
      invoiceNumber: invoiceNumber.trim(),
      type,
      items,
      ...totals
    };

    onSave(saleData);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/45 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="erp-modal w-full max-w-4xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="erp-modal-header px-6 py-4 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            <FileText size={20} className="text-[var(--erp-tomato-500)]" />
            <h2 className="font-bold text-base">
              {initialSale ? 'Editar Factura de Venta' : 'Registrar Factura de Venta'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/75 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 erp-surface-alt p-4">
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                Cliente *
              </label>
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="erp-select text-sm cursor-pointer"
              >
                <option value="">Seleccionar cliente...</option>
                {state.clients.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.rif})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                Fecha *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="erp-input font-mono font-bold text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                Nº Control SENIAT *
              </label>
              <input
                type="text"
                required
                value={controlNumber}
                onChange={(e) => setControlNumber(e.target.value)}
                className="erp-input font-mono font-bold text-sm"
                placeholder="000-00000001"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                Nº Factura *
              </label>
              <input
                type="text"
                required
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="erp-input font-mono font-bold text-sm"
                placeholder="001-00001234"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold text-[var(--erp-text-secondary)]">Tipo de Documento:</span>
            <div className="inline-flex p-1 bg-[var(--erp-bg-surface-alt)] border border-[var(--erp-border)] rounded-xl">
              {(['venta', 'nota_debito', 'nota_credito'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    type === t
                      ? 'bg-[var(--erp-fir-800)] text-[var(--erp-fir-on-dark)]'
                      : 'text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
                  }`}
                >
                  {t === 'venta' ? 'Factura Venta' : t === 'nota_debito' ? 'Nota Débito' : 'Nota Crédito'}
                </button>
              ))}
            </div>
          </div>

          {/* Items Section */}
          <div className="border border-[var(--erp-border)] rounded-xl overflow-hidden">
            <div className="p-4 bg-[var(--erp-bg-surface-alt)] border-b border-[var(--erp-border)]">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--erp-fir-text)] mb-3">
                <Calculator size={14} />
                <span>Agregar Ítem / Concepto</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1">Descripción *</label>
                  <input
                    type="text"
                    value={itemDesc}
                    onChange={(e) => setItemDesc(e.target.value)}
                    className="erp-input text-sm"
                    placeholder="Ej: Venta mercancía / Servicio profesional"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1">Cant. *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={itemQty}
                    onChange={(e) => setItemQty(e.target.value)}
                    className="erp-input font-mono font-bold text-sm text-right"
                    placeholder="1.00"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1">Precio $ *</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-[var(--erp-text-muted)] font-bold text-xs">$</span>
                    <input
                      type="number"
                      step="0.01"
                      value={itemPriceUsd}
                      onChange={(e) => setItemPriceUsd(e.target.value)}
                      className="erp-input pl-8 font-mono font-bold text-sm text-right"
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1">IVA *</label>
                  <select
                    value={itemIvaRate}
                    onChange={(e) => setItemIvaRate(e.target.value as 'general' | 'reduced' | 'exempt')}
                    className="erp-select font-bold text-sm cursor-pointer"
                  >
                    <option value="general">General (16%)</option>
                    <option value="reduced">Reducida (8%)</option>
                    <option value="exempt">Exento (0%)</option>
                  </select>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="erp-btn-primary w-full py-2.5"
                  >
                    <Plus size={14} />
                    <span>Agregar</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto bg-[var(--erp-bg-surface)]">
              {items.length === 0 ? (
                <div className="p-8 text-center text-[var(--erp-text-muted)]">
                  <FileText size={30} className="mx-auto mb-2 opacity-60" />
                  <p className="text-xs">No hay ítems agregados</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[var(--erp-bg-surface-alt)] border-b border-[var(--erp-border)] sticky top-0 z-10">
                    <tr className="text-[11px] font-bold text-[var(--erp-text-secondary)]">
                      <th className="py-2.5 px-4">Descripción</th>
                      <th className="py-2.5 px-4 text-right">Cant.</th>
                      <th className="py-2.5 px-4 text-right">Precio $</th>
                      <th className="py-2.5 px-4">IVA</th>
                      <th className="py-2.5 px-4 text-right">Subtotal $</th>
                      <th className="py-2.5 px-4 text-center">Acc.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--erp-border)] text-sm">
                    {items.map((item) => {
                      const lineTotal = item.quantity * item.unitPriceUsd;
                      const ivaLabel = item.ivaRate === 'general' ? '16%' : item.ivaRate === 'reduced' ? '8%' : 'Exento';
                      const ivaColor =
                        item.ivaRate === 'general'
                          ? 'text-[var(--erp-fir-text)]'
                          : item.ivaRate === 'reduced'
                          ? 'text-[var(--erp-text-secondary)]'
                          : 'text-[var(--erp-text-muted)]';
                      return (
                        <tr key={item.id} className="hover:bg-[var(--erp-bg-hover)]/40">
                          <td className="py-3 px-4 font-medium text-[var(--erp-text-primary)]">{item.description}</td>
                          <td className="py-3 px-4 text-right text-[var(--erp-text-secondary)] font-mono tabular-nums text-xs">{item.quantity}</td>
                          <td className="py-3 px-4 text-right text-[var(--erp-text-secondary)] font-mono tabular-nums text-xs">${item.unitPriceUsd.toFixed(2)}</td>
                          <td className="py-3 px-4">
                            <span className={`text-xs font-bold ${ivaColor}`}>{ivaLabel}</span>
                          </td>
                          <td className="py-3 px-4 text-right font-bold font-mono tabular-nums text-[var(--erp-text-primary)]">${lineTotal.toFixed(2)}</td>
                          <td className="py-3 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.id)}
                              className="p-1.5 hover:bg-[var(--erp-tomato-100)] text-[var(--erp-text-muted)] hover:text-[var(--erp-tomato-600)] rounded-lg transition-colors cursor-pointer"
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
          <div className="erp-surface-alt p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--erp-fir-text)]">
              <Calculator size={14} />
              <span>Totales Calculados (Base Imponible en USD)</span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Base General</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-text-primary)]">{formatMoney(totals.baseGeneral, 'USD')}</span>
              </div>
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Base Reducida</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-text-primary)]">{formatMoney(totals.baseReduced, 'USD')}</span>
              </div>
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Base Exenta</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-text-primary)]">{formatMoney(totals.baseExempt, 'USD')}</span>
              </div>
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Total IVA</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-fir-text)]">{formatMoney(totals.totalIva, 'USD')}</span>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--erp-border)] grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Total USD</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-text-primary)] text-base">{formatMoney(totals.totalAmountUsd, 'USD')}</span>
              </div>
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Total Bs.</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-fir-text)] text-base">{formatMoney(totals.totalAmountBs, 'BS')}</span>
              </div>
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Ret. IVA (75%)</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-fir-text)]">{formatMoney(totals.withholdingIva, 'USD')}</span>
              </div>
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Ret. ISLR</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-tomato-600)]">{formatMoney(totals.withholdingIslr, 'USD')}</span>
              </div>
            </div>
          </div>

          {saveFeedback && (
            <div className="p-3 bg-[var(--erp-tomato-100)] border border-[var(--erp-tomato-border)] text-[var(--erp-tomato-700)] rounded-xl text-xs font-semibold flex items-center gap-2">
              <AlertCircle size={14} />
              <span>{saveFeedback}</span>
            </div>
          )}

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-[var(--erp-border)]">
            <button type="button" onClick={onClose} className="erp-btn-secondary">
              Cancelar
            </button>
            <button type="submit" className="erp-btn-primary">
              {initialSale ? 'Actualizar Factura' : 'Registrar Factura de Venta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
