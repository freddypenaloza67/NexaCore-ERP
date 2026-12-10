import React from 'react';
import {
  TrendingUp, TrendingDown, Package, BookOpen,
  ShieldCheck, Users, Building2
} from 'lucide-react';
import { useApp } from '../AppContext';
import { formatMoney } from '../utils/formatters';

export const Dashboard: React.FC = () => {
  const { state } = useApp();
  const rate = state.exchangeRate.rate;

  // Calculos de ventas
  const totalSalesUsd = state.sales.reduce((sum, s) => sum + s.totalAmountUsd, 0);
  const totalSalesBs = totalSalesUsd * rate;
  const totalSalesIvaUsd = state.sales.reduce((sum, s) => sum + s.totalIva, 0);
  const totalSalesRetIvaUsd = state.sales.reduce((sum, s) => sum + s.withholdingIva, 0);

  // Calculos de compras
  const totalPurchasesUsd = state.purchases.reduce((sum, p) => sum + p.totalAmountUsd, 0);
  const totalPurchasesBs = totalPurchasesUsd * rate;
  const totalPurchasesIvaUsd = state.purchases.reduce((sum, p) => sum + p.totalIva, 0);
  const totalPurchasesRetIvaUsd = state.purchases.reduce((sum, p) => sum + p.withholdingIva, 0);

  // Inventario
  const totalInventoryUsd = state.products.reduce((sum, p) => sum + (p.priceUsd * p.stock), 0);
  const totalInventoryBs = totalInventoryUsd * rate;
  const totalItemsCount = state.products.reduce((sum, p) => sum + p.stock, 0);

  // IVA Fiscal neto (Débitos vs Créditos)
  const netIvaUsd = totalSalesIvaUsd - totalPurchasesIvaUsd;
  const isIvaPayable = netIvaUsd > 0;

  // Asientos
  const totalEntriesCount = state.journalEntries.length;
  const postedEntriesCount = state.journalEntries.filter(e => e.isPosted).length;

  return (
    <div className="space-y-6">
      {/* Saludo y Empresa */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white p-6 rounded-3xl shadow-lg border border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-blue-400 font-bold text-xs uppercase tracking-wider mb-1">
            <Building2 size={16} />
            <span>{state.company?.name || 'Mi Empresa, C.A.'} • RIF {state.company?.rif}</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight">Panel de Control Financiero y Fiscal</h1>
          <p className="text-slate-400 text-sm mt-1">
            Resumen consolidado bimonetario al tipo de cambio BCV: <strong className="text-emerald-400">Bs. {formatMoney(rate)} / USD</strong>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/10 text-right">
            <span className="text-[10px] font-bold text-slate-300 uppercase block">Moneda de Referencia</span>
            <span className="text-sm font-black text-white">USD / VEV (Bs.)</span>
          </div>
        </div>
      </div>

      {/* KPI Cards Principal */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Ventas Totales */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-3 relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Ventas Totales</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <TrendingUp size={18} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">${formatMoney(totalSalesUsd)}</div>
            <div className="text-xs font-bold text-slate-500 mt-0.5">Bs. {formatMoney(totalSalesBs)}</div>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
            <span>{state.sales.length} Facturas registradas</span>
            <span className="text-emerald-600 font-bold">IVA: ${formatMoney(totalSalesIvaUsd)}</span>
          </div>
        </div>

        {/* Compras Totales */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-3 relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Compras Totales</span>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
              <TrendingDown size={18} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">${formatMoney(totalPurchasesUsd)}</div>
            <div className="text-xs font-bold text-slate-500 mt-0.5">Bs. {formatMoney(totalPurchasesBs)}</div>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
            <span>{state.purchases.length} Compras registradas</span>
            <span className="text-purple-600 font-bold">Ret. IVA: ${formatMoney(totalPurchasesRetIvaUsd)}</span>
          </div>
        </div>

        {/* Valor Inventario */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-3 relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Valor Inventario</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Package size={18} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">${formatMoney(totalInventoryUsd)}</div>
            <div className="text-xs font-bold text-slate-500 mt-0.5">Bs. {formatMoney(totalInventoryBs)}</div>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
            <span>{state.products.length} Productos</span>
            <span className="text-blue-600 font-bold">{totalItemsCount} Unidades</span>
          </div>
        </div>

        {/* Posición Fiscal IVA */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-3 relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Estimación IVA SENIAT</span>
            <div className={`p-2 rounded-xl ${isIvaPayable ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
              <ShieldCheck size={18} />
            </div>
          </div>
          <div>
            <div className={`text-2xl font-black ${isIvaPayable ? 'text-amber-600' : 'text-emerald-600'}`}>
              ${formatMoney(Math.abs(netIvaUsd))}
            </div>
            <div className="text-xs font-bold text-slate-500 mt-0.5">
              Bs. {formatMoney(Math.abs(netIvaUsd) * rate)}
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] font-bold pt-2 border-t border-slate-100">
            <span className={isIvaPayable ? 'text-amber-700' : 'text-emerald-700'}>
              {isIvaPayable ? '⚠️ IVA a Pagar (Débito > Crédito)' : '✓ Crédito a Favor (Excedente)'}
            </span>
          </div>
        </div>
      </div>

      {/* Grid Secundario: Resumen de Asientos + Terceros */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Asientos Contables */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <BookOpen size={18} className="text-blue-600" />
              <span>Contabilidad Diaria</span>
            </div>
            <span className="px-2.5 py-0.5 text-xs font-bold bg-blue-50 text-blue-700 rounded-full">
              {postedEntriesCount} / {totalEntriesCount} Contabilizados
            </span>
          </div>

          <div className="space-y-3">
            {state.journalEntries.slice(0, 4).map((entry) => (
              <div key={entry.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">{entry.number || entry.id}</span>
                    <span className="text-[10px] font-bold text-slate-400">{new Date(entry.date).toLocaleDateString('es-VE')}</span>
                  </div>
                  <p className="text-xs font-medium text-slate-600 truncate max-w-[200px] mt-0.5">{entry.concept}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-black text-slate-900 block">${formatMoney(entry.totalDebitUsd)}</span>
                  <span className={`text-[10px] font-bold ${entry.isPosted ? 'text-green-600' : 'text-amber-600'}`}>
                    {entry.isPosted ? '✓ Cuentas ok' : 'Borrador'}
                  </span>
                </div>
              </div>
            ))}

            {state.journalEntries.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-4">No hay asientos contables registrados</p>
            )}
          </div>
        </div>

        {/* Proveedores y Clientes */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <Users size={18} className="text-indigo-600" />
              <span>Directorio Fiscal</span>
            </div>
            <span className="text-xs text-slate-400 font-medium">Activos</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-xl text-center space-y-1">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Clientes</span>
              <span className="text-2xl font-black text-slate-900">{state.clients.length}</span>
              <span className="text-[10px] text-slate-400 block">Registrados con RIF</span>
            </div>
            <div className="bg-slate-50 p-4 rounded-xl text-center space-y-1">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Proveedores</span>
              <span className="text-2xl font-black text-slate-900">{state.suppliers.length}</span>
              <span className="text-[10px] text-slate-400 block">Agentes Retención</span>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-2">
              <span>Retenciones Aplicadas:</span>
            </div>
            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Retención IVA 75% Compras:</span>
                <strong className="text-purple-700">${formatMoney(totalPurchasesRetIvaUsd)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Retención IVA 75% Ventas:</span>
                <strong className="text-blue-700">${formatMoney(totalSalesRetIvaUsd)}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Tasa BCV e Información de Cumplimiento */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <ShieldCheck size={18} className="text-emerald-600" />
              <span>Cumplimiento SENIAT</span>
            </div>
            <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 rounded-full">
              VEN-NIF
            </span>
          </div>

          <div className="space-y-3">
            <div className="p-3 bg-emerald-50/50 border border-emerald-100 rounded-xl space-y-1">
              <span className="text-[11px] font-bold text-emerald-800 uppercase block">Alícuotas IVA Vigentes:</span>
              <div className="flex items-center justify-between text-xs text-emerald-900 font-medium">
                <span>General: <strong>16%</strong></span>
                <span>Reducida: <strong>8%</strong></span>
                <span>Exento: <strong>0%</strong></span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1">
              <span className="text-[11px] font-bold text-slate-700 uppercase block">Comprobantes Digitales:</span>
              <p className="text-[11px] text-slate-500">
                Generación automática de Comprobantes de Retención de IVA e ISLR al registrar compras y ventas.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
