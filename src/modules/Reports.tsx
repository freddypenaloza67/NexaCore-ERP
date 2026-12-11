import React, { useState } from 'react';
import {
  Download, Calendar, Printer, Table, Code
} from 'lucide-react';
import { useApp } from '../AppContext';
import { formatMoney } from '../utils/formatters';

export const Reports: React.FC = () => {
  const { state } = useApp();
  const [activeReportTab, setActiveReportTab] = useState<'compras' | 'ventas' | 'retenciones'>('compras');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('2026-01');

  const rate = state.exchangeRate.rate;

  const periodPurchases = state.purchases.filter(p => p.date.startsWith(selectedPeriod));
  const periodSales = state.sales.filter(s => s.date.startsWith(selectedPeriod));

  const generateRetentionTxt = () => {
    let txtContent = '';
    const agentRif = state.company?.rif.replace(/-/g, '') || 'J000000000';
    const periodStr = selectedPeriod.replace('-', '');

    periodPurchases.forEach((p, index) => {
      if (p.withholdingIva > 0) {
        const supplier = state.suppliers.find(s => s.id === p.supplierId);
        const supplierRif = supplier?.rif.replace(/-/g, '') || 'J000000000';
        const docNumber = p.invoiceNumber.padStart(10, '0');
        const controlNumber = p.controlNumber.padStart(8, '0');
        const baseAmount = (p.baseGeneral + p.baseReduced).toFixed(2);
        const ivaAmount = p.totalIva.toFixed(2);
        const retAmount = p.withholdingIva.toFixed(2);
        const voucherNum = `${periodStr}${String(index + 1).padStart(6, '0')}`;

        txtContent += `${agentRif}\t${periodStr}\t${p.date}\tC\t01\t${supplierRif}\t${docNumber}\t${controlNumber}\t${baseAmount}\t${ivaAmount}\t${retAmount}\t${voucherNum}\r\n`;
      }
    });

    const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `RETENCIONES_IVA_${periodStr}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--erp-border)] pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--erp-text-primary)] tracking-tight">
            Reportes y Libros Fiscales SENIAT
          </h1>
          <p className="text-[var(--erp-text-secondary)] text-sm mt-1">
            Libros oficiales de Compras y Ventas, archivos TXT de retenciones y declaraciones periódicas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-[var(--erp-bg-surface)] px-3.5 py-2 rounded-xl border border-[var(--erp-border-strong)]">
            <Calendar size={15} className="text-[var(--erp-fir-text)]" />
            <span className="text-xs font-bold text-[var(--erp-text-secondary)]">Período:</span>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="text-xs font-bold text-[var(--erp-text-primary)] outline-none bg-transparent cursor-pointer"
            >
              {state.periods.map(p => (
                <option key={p.id} value={p.period} className="bg-[var(--erp-bg-surface)] text-[var(--erp-text-primary)]">
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="erp-btn-primary"
          >
            <Printer size={15} />
            Imprimir Reporte
          </button>
        </div>
      </div>

      {/* Tabs de Reportes */}
      <div className="flex items-center gap-2 border-b border-[var(--erp-border)] overflow-x-auto pb-px">
        <button
          type="button"
          onClick={() => setActiveReportTab('compras')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeReportTab === 'compras'
              ? 'border-[var(--erp-tomato-600)] text-[var(--erp-fir-text)] bg-[var(--erp-bg-surface)] rounded-t-xl'
              : 'border-transparent text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
          }`}
        >
          <Table size={15} />
          Libro de Compras SENIAT ({periodPurchases.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveReportTab('ventas')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeReportTab === 'ventas'
              ? 'border-[var(--erp-tomato-600)] text-[var(--erp-fir-text)] bg-[var(--erp-bg-surface)] rounded-t-xl'
              : 'border-transparent text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
          }`}
        >
          <Table size={15} />
          Libro de Ventas SENIAT ({periodSales.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveReportTab('retenciones')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeReportTab === 'retenciones'
              ? 'border-[var(--erp-tomato-600)] text-[var(--erp-fir-text)] bg-[var(--erp-bg-surface)] rounded-t-xl'
              : 'border-transparent text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
          }`}
        >
          <Code size={15} />
          Archivo TXT Retenciones IVA
        </button>
      </div>

      {/* 1. LIBRO DE COMPRAS SENIAT */}
      {activeReportTab === 'compras' && (
        <div className="erp-card p-6 space-y-4">
          <div className="text-center border-b border-[var(--erp-border)] pb-4">
            <h2 className="text-base font-extrabold text-[var(--erp-text-primary)]">
              {state.company?.name || 'EMPRESA'} · RIF: <span className="font-mono">{state.company?.rif}</span>
            </h2>
            <h3 className="text-sm font-bold text-[var(--erp-fir-text)] mt-1">Libro de Compras Fiscal</h3>
            <p className="text-xs text-[var(--erp-text-secondary)] mt-0.5">Período fiscal: {selectedPeriod}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[var(--erp-bg-surface-alt)] text-[var(--erp-text-secondary)] font-bold border-y border-[var(--erp-border)]">
                  <th className="py-2.5 px-2.5">Oper.</th>
                  <th className="py-2.5 px-2.5">Fecha</th>
                  <th className="py-2.5 px-2.5">RIF Proveedor</th>
                  <th className="py-2.5 px-2.5">Nombre / Razón Social</th>
                  <th className="py-2.5 px-2.5">N° Factura</th>
                  <th className="py-2.5 px-2.5">N° Control</th>
                  <th className="py-2.5 px-2.5 text-right">Total Bs.</th>
                  <th className="py-2.5 px-2.5 text-right">Base Imponible</th>
                  <th className="py-2.5 px-2.5 text-right">IVA (16%)</th>
                  <th className="py-2.5 px-2.5 text-right">IVA Retenido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--erp-border)]">
                {periodPurchases.map((p, index) => {
                  const supplier = state.suppliers.find(s => s.id === p.supplierId);
                  return (
                    <tr key={p.id} className="hover:bg-[var(--erp-bg-hover)]/45">
                      <td className="py-2.5 px-2.5 font-mono font-bold text-[var(--erp-text-muted)]">{index + 1}</td>
                      <td className="py-2.5 px-2.5 font-mono">{new Date(p.date).toLocaleDateString('es-VE')}</td>
                      <td className="py-2.5 px-2.5 font-mono font-bold">{supplier?.rif || '—'}</td>
                      <td className="py-2.5 px-2.5 truncate max-w-[180px]">{supplier?.name || '—'}</td>
                      <td className="py-2.5 px-2.5 font-mono">{p.invoiceNumber}</td>
                      <td className="py-2.5 px-2.5 font-mono">{p.controlNumber}</td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-bold">Bs. {formatMoney(p.totalAmountBs)}</td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">Bs. {formatMoney(p.baseGeneral * rate)}</td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-bold text-[var(--erp-fir-text)]">Bs. {formatMoney(p.ivaGeneral * rate)}</td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-bold text-[var(--erp-tomato-600)]">Bs. {formatMoney(p.withholdingIva * rate)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {periodPurchases.length === 0 && (
            <div className="text-center py-8 text-[var(--erp-text-muted)]">
              <Table size={30} className="mx-auto mb-2 opacity-60" />
              <p className="text-xs">No hay compras registradas en este período</p>
            </div>
          )}
        </div>
      )}

      {/* 2. LIBRO DE VENTAS SENIAT */}
      {activeReportTab === 'ventas' && (
        <div className="erp-card p-6 space-y-4">
          <div className="text-center border-b border-[var(--erp-border)] pb-4">
            <h2 className="text-base font-extrabold text-[var(--erp-text-primary)]">
              {state.company?.name || 'EMPRESA'} · RIF: <span className="font-mono">{state.company?.rif}</span>
            </h2>
            <h3 className="text-sm font-bold text-[var(--erp-fir-text)] mt-1">Libro de Ventas Fiscal</h3>
            <p className="text-xs text-[var(--erp-text-secondary)] mt-0.5">Período fiscal: {selectedPeriod}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[var(--erp-bg-surface-alt)] text-[var(--erp-text-secondary)] font-bold border-y border-[var(--erp-border)]">
                  <th className="py-2.5 px-2.5">Oper.</th>
                  <th className="py-2.5 px-2.5">Fecha</th>
                  <th className="py-2.5 px-2.5">RIF Cliente</th>
                  <th className="py-2.5 px-2.5">Nombre / Razón Social</th>
                  <th className="py-2.5 px-2.5">N° Factura</th>
                  <th className="py-2.5 px-2.5">N° Control</th>
                  <th className="py-2.5 px-2.5 text-right">Total Bs.</th>
                  <th className="py-2.5 px-2.5 text-right">Base Imponible</th>
                  <th className="py-2.5 px-2.5 text-right">IVA Débito (16%)</th>
                  <th className="py-2.5 px-2.5 text-right">IVA Retenido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--erp-border)]">
                {periodSales.map((s, index) => {
                  const client = state.clients.find(c => c.id === s.clientId);
                  return (
                    <tr key={s.id} className="hover:bg-[var(--erp-bg-hover)]/45">
                      <td className="py-2.5 px-2.5 font-mono font-bold text-[var(--erp-text-muted)]">{index + 1}</td>
                      <td className="py-2.5 px-2.5 font-mono">{new Date(s.date).toLocaleDateString('es-VE')}</td>
                      <td className="py-2.5 px-2.5 font-mono font-bold">{client?.rif || '—'}</td>
                      <td className="py-2.5 px-2.5 truncate max-w-[180px]">{client?.name || '—'}</td>
                      <td className="py-2.5 px-2.5 font-mono">{s.invoiceNumber}</td>
                      <td className="py-2.5 px-2.5 font-mono">{s.controlNumber}</td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-bold">Bs. {formatMoney(s.totalAmountBs)}</td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums">Bs. {formatMoney(s.baseGeneral * rate)}</td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-bold text-[var(--erp-fir-text)]">Bs. {formatMoney(s.ivaGeneral * rate)}</td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-bold text-[var(--erp-tomato-600)]">Bs. {formatMoney(s.withholdingIva * rate)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {periodSales.length === 0 && (
            <div className="text-center py-8 text-[var(--erp-text-muted)]">
              <Table size={30} className="mx-auto mb-2 opacity-60" />
              <p className="text-xs">No hay ventas registradas en este período</p>
            </div>
          )}
        </div>
      )}

      {/* 3. TXT RETENCIONES SENIAT */}
      {activeReportTab === 'retenciones' && (
        <div className="erp-card p-6 space-y-6 max-w-2xl mx-auto">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-[var(--erp-fir-100)] text-[var(--erp-fir-text)] rounded-xl flex items-center justify-center mx-auto">
              <Code size={22} />
            </div>
            <h2 className="text-lg font-extrabold text-[var(--erp-text-primary)]">
              Generador de TXT de Retenciones de IVA
            </h2>
            <p className="text-xs text-[var(--erp-text-secondary)]">
              Archivo con el formato tabular requerido por el Portal Fiscal del SENIAT para el período {selectedPeriod}.
            </p>
          </div>

          <div className="erp-surface-alt p-4 space-y-2.5 text-xs">
            <div className="flex justify-between text-[var(--erp-text-secondary)]">
              <span>Agente de Retención (Mi Empresa)</span>
              <strong className="font-mono text-[var(--erp-text-primary)]">{state.company?.rif}</strong>
            </div>
            <div className="flex justify-between text-[var(--erp-text-secondary)]">
              <span>Facturas con Retención de IVA</span>
              <strong className="font-mono tabular-nums text-[var(--erp-text-primary)]">
                {periodPurchases.filter(p => p.withholdingIva > 0).length}
              </strong>
            </div>
            <div className="flex justify-between text-[var(--erp-text-secondary)]">
              <span>Monto Total Retenido</span>
              <strong className="font-mono tabular-nums text-[var(--erp-tomato-600)] font-bold">
                ${formatMoney(periodPurchases.reduce((sum, p) => sum + p.withholdingIva, 0))} (Bs. {formatMoney(periodPurchases.reduce((sum, p) => sum + p.withholdingIva * rate, 0))})
              </strong>
            </div>
          </div>

          <button
            type="button"
            onClick={generateRetentionTxt}
            className="erp-btn-primary w-full py-3 text-sm"
          >
            <Download size={17} />
            Descargar Archivo TXT SENIAT
          </button>
        </div>
      )}
    </div>
  );
};
