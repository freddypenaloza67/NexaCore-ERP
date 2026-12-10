import React, { useState } from 'react';
import {
  Download, Calendar, Printer, Table, Code
} from 'lucide-react';
import { useApp } from '../AppContext';
import { formatMoney } from '../utils/formatters';

export const Reports: React.FC = () => {
  const { state } = useApp();
  const [activeReportTab, setActiveReportTab] = useState<'compras' | 'ventas' | 'retenciones' | 'iva'>('compras');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('2026-01');

  const rate = state.exchangeRate.rate;

  // Filtrar compras y ventas por período
  const periodPurchases = state.purchases.filter(p => p.date.startsWith(selectedPeriod));
  const periodSales = state.sales.filter(s => s.date.startsWith(selectedPeriod));

  // Generar contenido de archivo TXT / XML de Retenciones IVA SENIAT
  const generateRetentionTxt = () => {
    // Formato estándar SENIAT: RIF Agente|Periodo|Fecha|Operación|Tipo Doc|RIF Sujeto|N° Factura|N° Control|Monto Base|Monto IVA|Monto Retenido|N° Comprobante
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Reportes y Libros Fiscales SENIAT</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Libros oficiales de Compras/Ventas, archivos TXT de retenciones y declaraciones periódicas
          </p>
        </div>

        {/* Selector de Período y Descarga */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-slate-200">
            <Calendar size={16} className="text-slate-500" />
            <span className="text-xs font-bold text-slate-700">Período:</span>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="text-xs font-bold text-slate-900 outline-none bg-transparent"
            >
              {state.periods.map(p => (
                <option key={p.id} value={p.period}>{p.name}</option>
              ))}
            </select>
          </div>

          <button
            onClick={() => window.print()}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-2"
          >
            <Printer size={16} />
            Imprimir Reporte
          </button>
        </div>
      </div>

      {/* Tabs de Reportes */}
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveReportTab('compras')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeReportTab === 'compras'
              ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-t-xl'
          }`}
        >
          <Table size={16} />
          Libro de Compras SENIAT ({periodPurchases.length})
        </button>
        <button
          onClick={() => setActiveReportTab('ventas')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeReportTab === 'ventas'
              ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-t-xl'
          }`}
        >
          <Table size={16} />
          Libro de Ventas SENIAT ({periodSales.length})
        </button>
        <button
          onClick={() => setActiveReportTab('retenciones')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeReportTab === 'retenciones'
              ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-t-xl'
          }`}
        >
          <Code size={16} />
          Archivo TXT Retenciones IVA
        </button>
      </div>

      {/* 1. LIBRO DE COMPRAS SENIAT */}
      {activeReportTab === 'compras' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="text-center border-b border-slate-100 pb-4">
            <h2 className="text-lg font-black text-slate-900 uppercase">
              {state.company?.name || 'EMPRESA'} • RIF: {state.company?.rif}
            </h2>
            <h3 className="text-base font-bold text-slate-700">LIBRO DE COMPRAS FISCAL</h3>
            <p className="text-xs text-slate-500">Correspondiente al período fiscal: {selectedPeriod}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-y border-slate-200">
                  <th className="py-2.5 px-2">Oper.</th>
                  <th className="py-2.5 px-2">Fecha</th>
                  <th className="py-2.5 px-2">RIF Proveedor</th>
                  <th className="py-2.5 px-2">Nombre / Razón Social</th>
                  <th className="py-2.5 px-2">N° Factura</th>
                  <th className="py-2.5 px-2">N° Control</th>
                  <th className="py-2.5 px-2 text-right">Total Bs.</th>
                  <th className="py-2.5 px-2 text-right">Base Imponible</th>
                  <th className="py-2.5 px-2 text-right">IVA (16%)</th>
                  <th className="py-2.5 px-2 text-right">IVA Retenido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {periodPurchases.map((p, index) => {
                  const supplier = state.suppliers.find(s => s.id === p.supplierId);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-2 px-2 font-mono font-bold text-slate-500">{index + 1}</td>
                      <td className="py-2 px-2">{new Date(p.date).toLocaleDateString('es-VE')}</td>
                      <td className="py-2 px-2 font-mono font-bold">{supplier?.rif || '—'}</td>
                      <td className="py-2 px-2 truncate max-w-[180px]">{supplier?.name || '—'}</td>
                      <td className="py-2 px-2 font-mono">{p.invoiceNumber}</td>
                      <td className="py-2 px-2 font-mono">{p.controlNumber}</td>
                      <td className="py-2 px-2 text-right font-bold">Bs. {formatMoney(p.totalAmountBs)}</td>
                      <td className="py-2 px-2 text-right">Bs. {formatMoney(p.baseGeneral * rate)}</td>
                      <td className="py-2 px-2 text-right font-bold text-blue-700">Bs. {formatMoney(p.ivaGeneral * rate)}</td>
                      <td className="py-2 px-2 text-right font-bold text-purple-700">Bs. {formatMoney(p.withholdingIva * rate)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {periodPurchases.length === 0 && (
            <div className="text-center py-8 text-slate-400">
              <Table size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-xs">No hay compras registradas en este período</p>
            </div>
          )}
        </div>
      )}

      {/* 2. LIBRO DE VENTAS SENIAT */}
      {activeReportTab === 'ventas' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="text-center border-b border-slate-100 pb-4">
            <h2 className="text-lg font-black text-slate-900 uppercase">
              {state.company?.name || 'EMPRESA'} • RIF: {state.company?.rif}
            </h2>
            <h3 className="text-base font-bold text-slate-700">LIBRO DE VENTAS FISCAL</h3>
            <p className="text-xs text-slate-500">Correspondiente al período fiscal: {selectedPeriod}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead>
                <tr className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-y border-slate-200">
                  <th className="py-2.5 px-2">Oper.</th>
                  <th className="py-2.5 px-2">Fecha</th>
                  <th className="py-2.5 px-2">RIF Cliente</th>
                  <th className="py-2.5 px-2">Nombre / Razón Social</th>
                  <th className="py-2.5 px-2">N° Factura</th>
                  <th className="py-2.5 px-2">N° Control</th>
                  <th className="py-2.5 px-2 text-right">Total Bs.</th>
                  <th className="py-2.5 px-2 text-right">Base Imponible</th>
                  <th className="py-2.5 px-2 text-right">IVA Débito (16%)</th>
                  <th className="py-2.5 px-2 text-right">IVA Retenido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {periodSales.map((s, index) => {
                  const client = state.clients.find(c => c.id === s.clientId);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="py-2 px-2 font-mono font-bold text-slate-500">{index + 1}</td>
                      <td className="py-2 px-2">{new Date(s.date).toLocaleDateString('es-VE')}</td>
                      <td className="py-2 px-2 font-mono font-bold">{client?.rif || '—'}</td>
                      <td className="py-2 px-2 truncate max-w-[180px]">{client?.name || '—'}</td>
                      <td className="py-2 px-2 font-mono">{s.invoiceNumber}</td>
                      <td className="py-2 px-2 font-mono">{s.controlNumber}</td>
                      <td className="py-2 px-2 text-right font-bold">Bs. {formatMoney(s.totalAmountBs)}</td>
                      <td className="py-2 px-2 text-right">Bs. {formatMoney(s.baseGeneral * rate)}</td>
                      <td className="py-2 px-2 text-right font-bold text-blue-700">Bs. {formatMoney(s.ivaGeneral * rate)}</td>
                      <td className="py-2 px-2 text-right font-bold text-purple-700">Bs. {formatMoney(s.withholdingIva * rate)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {periodSales.length === 0 && (
            <div className="text-center py-8 text-slate-400">
              <Table size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-xs">No hay ventas registradas en este período</p>
            </div>
          )}
        </div>
      )}

      {/* 3. TXT RETENCIONES SENIAT */}
      {activeReportTab === 'retenciones' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-6 max-w-2xl mx-auto">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto">
              <Code size={24} />
            </div>
            <h2 className="text-lg font-black text-slate-900">Generador de TXT de Retenciones de IVA</h2>
            <p className="text-xs text-slate-500">
              Archivo con el formato tabular requerido por el Portal Fiscal del SENIAT para la declaración de retenciones de IVA del período {selectedPeriod}.
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Agente de Retención (Mi Empresa):</span>
              <strong className="text-slate-900">{state.company?.rif}</strong>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Facturas con Retención de IVA en el período:</span>
              <strong className="text-slate-900">{periodPurchases.filter(p => p.withholdingIva > 0).length}</strong>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Monto Total Retenido:</span>
              <strong className="text-purple-700 font-bold">
                ${formatMoney(periodPurchases.reduce((sum, p) => sum + p.withholdingIva, 0))} (Bs. {formatMoney(periodPurchases.reduce((sum, p) => sum + p.withholdingIva * rate, 0))})
              </strong>
            </div>
          </div>

          <button
            onClick={generateRetentionTxt}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
          >
            <Download size={18} />
            Descargar Archivo TXT SENIAT
          </button>
        </div>
      )}
    </div>
  );
};
