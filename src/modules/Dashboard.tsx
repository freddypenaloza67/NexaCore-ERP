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

  // Cálculos de ventas
  const totalSalesUsd = state.sales.reduce((sum, s) => sum + s.totalAmountUsd, 0);
  const totalSalesBs = totalSalesUsd * rate;
  const totalSalesIvaUsd = state.sales.reduce((sum, s) => sum + s.totalIva, 0);
  const totalSalesRetIvaUsd = state.sales.reduce((sum, s) => sum + s.withholdingIva, 0);

  // Cálculos de compras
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
      {/* Banner Principal — Verde Abeto (30%) */}
      <div className="bg-[var(--erp-fir-900)] text-[var(--erp-fir-on-dark)] p-6 md:p-7 rounded-2xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#B7D8C5] font-bold text-xs mb-1.5">
            <Building2 size={15} className="text-[var(--erp-tomato-500)]" />
            <span>{state.company?.name || 'Mi Empresa, C.A.'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">RIF {state.company?.rif}</span>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#FFFDF8]">
            Panel de Control Financiero y Fiscal
          </h1>
          <p className="text-[#C8DFD1] text-sm mt-1">
            Resumen consolidado bimonetario al tipo de cambio BCV:{' '}
            <strong className="text-[#FFFDF8] font-mono tabular-nums">
              Bs. {formatMoney(rate)} / USD
            </strong>
          </p>
        </div>

        <div className="bg-white/10 px-4 py-3 rounded-xl border border-white/15 text-right shrink-0">
          <span className="text-[11px] font-semibold text-[#C8DFD1] block">
            Moneda de Referencia
          </span>
          <span className="text-sm font-bold font-mono text-[#FFFDF8]">
            USD / VEV (Bs.)
          </span>
        </div>
      </div>

      {/* Tarjetas KPI — Superficie Crema (60%) con acentos Abeto y Tomate */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Ventas Totales */}
        <div className="erp-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--erp-text-secondary)]">
              Ventas Totales
            </span>
            <div className="p-2 bg-[var(--erp-fir-100)] text-[var(--erp-fir-text)] rounded-xl">
              <TrendingUp size={18} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold font-mono tabular-nums text-[var(--erp-text-primary)]">
              ${formatMoney(totalSalesUsd)}
            </div>
            <div className="text-xs font-semibold font-mono tabular-nums text-[var(--erp-text-secondary)] mt-0.5">
              Bs. {formatMoney(totalSalesBs)}
            </div>
          </div>
          <div className="flex items-center justify-between text-xs text-[var(--erp-text-muted)] pt-2.5 border-t border-[var(--erp-border)]">
            <span>{state.sales.length} facturas</span>
            <span className="text-[var(--erp-fir-text)] font-bold font-mono tabular-nums">
              IVA: ${formatMoney(totalSalesIvaUsd)}
            </span>
          </div>
        </div>

        {/* Compras Totales (egreso -> acento Rojo Tomate) */}
        <div className="erp-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--erp-text-secondary)]">
              Compras Totales
            </span>
            <div className="p-2 bg-[var(--erp-tomato-100)] text-[var(--erp-tomato-600)] rounded-xl">
              <TrendingDown size={18} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold font-mono tabular-nums text-[var(--erp-text-primary)]">
              ${formatMoney(totalPurchasesUsd)}
            </div>
            <div className="text-xs font-semibold font-mono tabular-nums text-[var(--erp-text-secondary)] mt-0.5">
              Bs. {formatMoney(totalPurchasesBs)}
            </div>
          </div>
          <div className="flex items-center justify-between text-xs text-[var(--erp-text-muted)] pt-2.5 border-t border-[var(--erp-border)]">
            <span>{state.purchases.length} compras</span>
            <span className="text-[var(--erp-tomato-600)] font-bold font-mono tabular-nums">
              Ret. IVA: ${formatMoney(totalPurchasesRetIvaUsd)}
            </span>
          </div>
        </div>

        {/* Valor Inventario */}
        <div className="erp-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--erp-text-secondary)]">
              Valor Inventario
            </span>
            <div className="p-2 bg-[var(--erp-fir-100)] text-[var(--erp-fir-text)] rounded-xl">
              <Package size={18} />
            </div>
          </div>
          <div>
            <div className="text-2xl font-extrabold font-mono tabular-nums text-[var(--erp-text-primary)]">
              ${formatMoney(totalInventoryUsd)}
            </div>
            <div className="text-xs font-semibold font-mono tabular-nums text-[var(--erp-text-secondary)] mt-0.5">
              Bs. {formatMoney(totalInventoryBs)}
            </div>
          </div>
          <div className="flex items-center justify-between text-xs text-[var(--erp-text-muted)] pt-2.5 border-t border-[var(--erp-border)]">
            <span>{state.products.length} productos</span>
            <span className="text-[var(--erp-fir-text)] font-bold font-mono tabular-nums">
              {totalItemsCount} unidades
            </span>
          </div>
        </div>

        {/* Posición Fiscal IVA */}
        <div className="erp-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--erp-text-secondary)]">
              Estimación IVA SENIAT
            </span>
            <div
              className={`p-2 rounded-xl ${
                isIvaPayable
                  ? 'bg-[var(--erp-tomato-100)] text-[var(--erp-tomato-600)]'
                  : 'bg-[var(--erp-fir-100)] text-[var(--erp-fir-text)]'
              }`}
            >
              <ShieldCheck size={18} />
            </div>
          </div>
          <div>
            <div
              className={`text-2xl font-extrabold font-mono tabular-nums ${
                isIvaPayable ? 'text-[var(--erp-tomato-600)]' : 'text-[var(--erp-fir-text)]'
              }`}
            >
              ${formatMoney(Math.abs(netIvaUsd))}
            </div>
            <div className="text-xs font-semibold font-mono tabular-nums text-[var(--erp-text-secondary)] mt-0.5">
              Bs. {formatMoney(Math.abs(netIvaUsd) * rate)}
            </div>
          </div>
          <div className="text-xs font-bold pt-2.5 border-t border-[var(--erp-border)]">
            <span className={isIvaPayable ? 'text-[var(--erp-tomato-600)]' : 'text-[var(--erp-fir-text)]'}>
              {isIvaPayable ? 'IVA a pagar (Débito > Crédito)' : 'Crédito fiscal a favor'}
            </span>
          </div>
        </div>
      </div>

      {/* Grid Secundario */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Asientos Contables */}
        <div className="erp-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--erp-border)] pb-3">
            <div className="flex items-center gap-2 text-[var(--erp-text-primary)] font-bold text-sm">
              <BookOpen size={18} className="text-[var(--erp-fir-text)]" />
              <span>Contabilidad Diaria</span>
            </div>
            <span className="text-xs font-bold font-mono tabular-nums text-[var(--erp-fir-text)]">
              {postedEntriesCount}/{totalEntriesCount} contabilizados
            </span>
          </div>

          <div className="space-y-2.5">
            {state.journalEntries.slice(0, 4).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between p-3 bg-[var(--erp-bg-surface-alt)] border border-[var(--erp-border)] rounded-xl"
              >
                <div className="min-w-0 pr-3">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-[var(--erp-text-primary)]">
                      {entry.number || entry.id}
                    </span>
                    <span aria-hidden="true" className="text-[var(--erp-text-muted)]">·</span>
                    <span className="font-mono text-[11px] text-[var(--erp-text-muted)]">
                      {new Date(entry.date).toLocaleDateString('es-VE')}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[var(--erp-text-secondary)] truncate mt-0.5">
                    {entry.concept}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-bold font-mono tabular-nums text-[var(--erp-text-primary)] block">
                    ${formatMoney(entry.totalDebitUsd)}
                  </span>
                  <span
                    className={`text-[11px] font-bold ${
                      entry.isPosted ? 'text-[var(--erp-fir-text)]' : 'text-[var(--erp-tomato-600)]'
                    }`}
                  >
                    {entry.isPosted ? 'Contabilizado' : 'Borrador'}
                  </span>
                </div>
              </div>
            ))}

            {state.journalEntries.length === 0 && (
              <p className="text-xs text-[var(--erp-text-muted)] text-center py-6">
                No hay asientos contables registrados
              </p>
            )}
          </div>
        </div>

        {/* Directorio Fiscal */}
        <div className="erp-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--erp-border)] pb-3">
            <div className="flex items-center gap-2 text-[var(--erp-text-primary)] font-bold text-sm">
              <Users size={18} className="text-[var(--erp-fir-text)]" />
              <span>Directorio Fiscal</span>
            </div>
            <span className="text-xs text-[var(--erp-text-muted)] font-medium">Activos</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[var(--erp-bg-surface-alt)] border border-[var(--erp-border)] p-4 rounded-xl text-center space-y-1">
              <span className="text-xs font-bold text-[var(--erp-text-secondary)] block">Clientes</span>
              <span className="text-2xl font-extrabold font-mono tabular-nums text-[var(--erp-fir-text)]">
                {state.clients.length}
              </span>
              <span className="text-[11px] text-[var(--erp-text-muted)] block">Registrados con RIF</span>
            </div>
            <div className="bg-[var(--erp-bg-surface-alt)] border border-[var(--erp-border)] p-4 rounded-xl text-center space-y-1">
              <span className="text-xs font-bold text-[var(--erp-text-secondary)] block">Proveedores</span>
              <span className="text-2xl font-extrabold font-mono tabular-nums text-[var(--erp-text-primary)]">
                {state.suppliers.length}
              </span>
              <span className="text-[11px] text-[var(--erp-text-muted)] block">Agentes de retención</span>
            </div>
          </div>

          <div className="border-t border-[var(--erp-border)] pt-3 space-y-2 text-xs">
            <div className="font-bold text-[var(--erp-text-primary)]">Retenciones aplicadas</div>
            <div className="flex justify-between text-[var(--erp-text-secondary)]">
              <span>Retención IVA 75% Compras</span>
              <strong className="font-mono tabular-nums text-[var(--erp-tomato-600)]">
                ${formatMoney(totalPurchasesRetIvaUsd)}
              </strong>
            </div>
            <div className="flex justify-between text-[var(--erp-text-secondary)]">
              <span>Retención IVA 75% Ventas</span>
              <strong className="font-mono tabular-nums text-[var(--erp-fir-text)]">
                ${formatMoney(totalSalesRetIvaUsd)}
              </strong>
            </div>
          </div>
        </div>

        {/* Cumplimiento SENIAT */}
        <div className="erp-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--erp-border)] pb-3">
            <div className="flex items-center gap-2 text-[var(--erp-text-primary)] font-bold text-sm">
              <ShieldCheck size={18} className="text-[var(--erp-fir-text)]" />
              <span>Cumplimiento SENIAT</span>
            </div>
            <span className="text-xs font-bold font-mono text-[var(--erp-fir-text)]">
              VEN-NIF
            </span>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 bg-[var(--erp-fir-100)] border border-[var(--erp-fir-border)] rounded-xl space-y-1.5">
              <span className="text-xs font-bold text-[var(--erp-fir-text)] block">
                Alícuotas IVA vigentes
              </span>
              <div className="flex items-center justify-between text-xs text-[var(--erp-text-primary)] font-medium font-mono tabular-nums">
                <span>General: <strong>{state.taxRates?.general ?? 16}%</strong></span>
                <span>Reducida: <strong>{state.taxRates?.reduced ?? 8}%</strong></span>
                <span>Exento: <strong>0%</strong></span>
              </div>
            </div>

            <div className="p-3.5 bg-[var(--erp-bg-surface-alt)] border border-[var(--erp-border)] rounded-xl space-y-1">
              <span className="text-xs font-bold text-[var(--erp-text-primary)] block">
                Comprobantes digitales
              </span>
              <p className="text-xs text-[var(--erp-text-secondary)] leading-relaxed">
                Generación automática de asientos contables y cálculo de retenciones de IVA e ISLR al registrar compras y ventas.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
