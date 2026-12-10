import React, { useState, useMemo } from 'react';
import {
  Truck,
  Plus,
  FileText,
  BookOpen,
  Search,
  Filter,
  Download,
  Edit3
} from 'lucide-react';
import { useApp } from '../AppContext';
import type { Supplier, PurchaseInvoice } from '../types';
import { formatMoney } from '../utils/formatters';
import { SupplierModal } from '../components/SupplierModal';
import { PurchaseModal } from '../components/PurchaseModal';

export const Purchases: React.FC = () => {
  const { state, addSupplier, updateSupplier, addPurchase } = useApp();

  // Tab state
  const [activeTab, setActiveTab] = useState<'proveedores' | 'registro' | 'libro'>('proveedores');

  // Modals
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<PurchaseInvoice | null>(null);

  // Filters
  const [supplierSearch, setSupplierSearch] = useState('');
  const [purchaseSearch, setPurchaseSearch] = useState('');
  const [libroMes, setLibroMes] = useState(new Date().getMonth());
  const [libroAno, setLibroAno] = useState(new Date().getFullYear());

  // Filtered data
  const filteredSuppliers = useMemo(() =>
    state.suppliers.filter(s =>
      s.name.toLowerCase().includes(supplierSearch.toLowerCase()) ||
      s.rif.toLowerCase().includes(supplierSearch.toLowerCase())
    ), [state.suppliers, supplierSearch]);

  const filteredPurchases = useMemo(() =>
    state.purchases.filter(p => {
      const matchesSearch = p.invoiceNumber.toLowerCase().includes(purchaseSearch.toLowerCase()) ||
                           p.controlNumber.toLowerCase().includes(purchaseSearch.toLowerCase());
      const purchaseDate = new Date(p.date);
      const matchesMonth = purchaseDate.getMonth() === libroMes;
      const matchesYear = purchaseDate.getFullYear() === libroAno;
      return matchesSearch && matchesMonth && matchesYear;
    }), [state.purchases, purchaseSearch, libroMes, libroAno]);

  // Libro de Compras Totals
  const libroTotals = useMemo(() => {
    return filteredPurchases.reduce((acc, p) => {
      acc.baseGeneral += p.baseGeneral;
      acc.baseReduced += p.baseReduced;
      acc.baseExempt += p.baseExempt;
      acc.ivaGeneral += p.ivaGeneral;
      acc.ivaReduced += p.ivaReduced;
      acc.totalIva += p.totalIva;
      acc.totalAmountUsd += p.totalAmountUsd;
      acc.totalAmountBs += p.totalAmountBs;
      acc.withholdingIva += p.withholdingIva;
      acc.withholdingIslr += p.withholdingIslr;
      return acc;
    }, {
      baseGeneral: 0, baseReduced: 0, baseExempt: 0,
      ivaGeneral: 0, ivaReduced: 0, totalIva: 0,
      totalAmountUsd: 0, totalAmountBs: 0,
      withholdingIva: 0, withholdingIslr: 0
    });
  }, [filteredPurchases]);

  const handleSaveSupplier = (data: Omit<Supplier, 'id'> | Supplier) => {
    if ('id' in data) {
      updateSupplier(data as Supplier);
    } else {
      addSupplier(data);
    }
  };

  const handleSavePurchase = (data: Omit<PurchaseInvoice, 'id'>) => {
    addPurchase(data);
  };

  const openCreateSupplier = () => {
    setEditingSupplier(null);
    setSupplierModalOpen(true);
  };

  const openEditSupplier = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setSupplierModalOpen(true);
  };

  const openCreatePurchase = () => {
    setEditingPurchase(null);
    setPurchaseModalOpen(true);
  };

  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 bg-slate-50/50 min-h-full">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/60 pb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Compras y Proveedores
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Gestión de proveedores, registro de facturas con retenciones y Libro de Compras SENIAT.
          </p>
        </div>

        {/* Tab pills */}
        <div className="inline-flex p-1 bg-slate-200/60 rounded-2xl self-start md:self-auto">
          <button
            onClick={() => setActiveTab('proveedores')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'proveedores'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Truck size={16} />
            <span>Proveedores ({state.suppliers.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('registro')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'registro'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText size={16} />
            <span>Registro de Compras</span>
          </button>
          <button
            onClick={() => setActiveTab('libro')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'libro'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen size={16} />
            <span>Libro de Compras</span>
          </button>
        </div>
      </div>

      {/* TAB: PROVEEDORES */}
      {activeTab === 'proveedores' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Catálogo de Proveedores
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Administra los datos fiscales y porcentajes de retención de tus proveedores.
              </p>
            </div>
            <button
              onClick={openCreateSupplier}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/15 transition-all cursor-pointer"
            >
              <Plus size={16} />
              <span>Registrar Proveedor</span>
            </button>
          </div>

          <div className="flex gap-4 mb-4">
            <div className="relative flex-1 max-w-md">
              <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por nombre o RIF..."
                value={supplierSearch}
                onChange={(e) => setSupplierSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200/80 rounded-xl text-xs text-slate-800 font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                    <th className="py-4 px-6">Proveedor</th>
                    <th className="py-4 px-6">RIF</th>
                    <th className="py-4 px-6 hidden md:table-cell">Contacto</th>
                    <th className="py-4 px-6 text-center">Ret. IVA</th>
                    <th className="py-4 px-6 text-center">Ret. ISLR</th>
                    <th className="py-4 px-6 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredSuppliers.map((supplier) => (
                    <tr key={supplier.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
                            <Truck size={18} />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 leading-snug">{supplier.name}</div>
                            <span className="text-[10px] text-slate-400">{supplier.address}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 font-mono font-bold text-slate-700 text-xs">{supplier.rif}</td>
                      <td className="py-4 px-6 hidden md:table-cell text-slate-600 text-xs">
                        <div>{supplier.phone}</div>
                        <div>{supplier.email}</div>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-100 rounded-full text-xs font-bold">
                          {supplier.withholdingIvaRate}%
                        </span>
                      </td>
                      <td className="py-4 px-6 text-center">
                        <span className="px-2.5 py-1 bg-rose-50 text-rose-700 border border-rose-100 rounded-full text-xs font-bold">
                          {supplier.withholdingIslrRate}%
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditSupplier(supplier)}
                            className="p-2 hover:bg-slate-100 text-slate-400 hover:text-blue-600 rounded-lg transition-colors cursor-pointer"
                            title="Editar"
                          >
                            <Edit3 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredSuppliers.length === 0 && (
              <div className="p-8 text-center text-slate-400">
                <Truck size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-xs">No hay proveedores registrados</p>
                <button onClick={openCreateSupplier} className="mt-2 text-xs text-blue-600 hover:underline">
                  Registrar el primero
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: REGISTRO DE COMPRAS */}
      {activeTab === 'registro' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Registro de Facturas de Compra
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Emite el registro con cálculo automático de IVA, Ret. IVA (75%), Ret. ISLR y conversión Bs/USD.
              </p>
            </div>
            <button
              onClick={openCreatePurchase}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/15 transition-all cursor-pointer"
            >
              <Plus size={16} />
              <span>Registrar Factura de Compra</span>
            </button>
          </div>

          <div className="flex gap-4 mb-4">
            <div className="relative flex-1 max-w-md">
              <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por Nº Control o Nº Factura..."
                value={purchaseSearch}
                onChange={(e) => setPurchaseSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200/80 rounded-xl text-xs text-slate-800 font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                    <th className="py-4 px-6">Fecha</th>
                    <th className="py-4 px-6">Tipo</th>
                    <th className="py-4 px-6">Nº Control</th>
                    <th className="py-4 px-6">Nº Factura</th>
                    <th className="py-4 px-6">Proveedor</th>
                    <th className="py-4 px-6 text-right">Total $</th>
                    <th className="py-4 px-6 text-right">Total Bs.</th>
                    <th className="py-4 px-6 text-right">Ret. IVA</th>
                    <th className="py-4 px-6 text-right">Ret. ISLR</th>
                    <th className="py-4 px-6 text-center">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredPurchases.map((purchase) => {
                    const supplier = state.suppliers.find(s => s.id === purchase.supplierId);
                    const tipoLabels: Record<string, {label: string, color: string}> = {
                      compra: {label: 'Compra', color: 'bg-blue-100 text-blue-700'},
                      nota_debito: {label: 'N.Débito', color: 'bg-amber-100 text-amber-700'},
                      nota_credito: {label: 'N.Crédito', color: 'bg-emerald-100 text-emerald-700'}
                    };
                    const tipo = tipoLabels[purchase.type] || {label: purchase.type, color: 'bg-slate-100 text-slate-700'};
                    return (
                      <tr key={purchase.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-4 px-6 font-mono text-xs text-slate-600">
                          {new Date(purchase.date).toLocaleDateString('es-VE')}
                        </td>
                        <td className="py-4 px-6">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${tipo.color}`}>
                            {tipo.label}
                          </span>
                        </td>
                        <td className="py-4 px-6 font-mono text-xs text-slate-700">{purchase.controlNumber}</td>
                        <td className="py-4 px-6 font-mono text-xs text-slate-700">{purchase.invoiceNumber}</td>
                        <td className="py-4 px-6 text-slate-900 text-sm max-w-xs truncate" title={supplier?.name}>
                          {supplier?.name || 'Proveedor eliminado'}
                        </td>
                        <td className="py-4 px-6 text-right font-bold text-slate-900 text-sm">
                          {formatMoney(purchase.totalAmountUsd, 'USD')}
                        </td>
                        <td className="py-4 px-6 text-right font-bold text-emerald-800 text-sm">
                          {formatMoney(purchase.totalAmountBs, 'BS')}
                        </td>
                        <td className="py-4 px-6 text-right font-bold text-amber-700 text-sm">
                          {formatMoney(purchase.withholdingIva, 'USD')}
                        </td>
                        <td className="py-4 px-6 text-right font-bold text-rose-700 text-sm">
                          {formatMoney(purchase.withholdingIslr, 'USD')}
                        </td>
                        <td className="py-4 px-6 text-center">
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filteredPurchases.length === 0 && (
              <div className="p-8 text-center text-slate-400">
                <FileText size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-xs">No hay facturas registradas</p>
                <button onClick={openCreatePurchase} className="mt-2 text-xs text-blue-600 hover:underline">
                  Registrar la primera
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: LIBRO DE COMPRAS */}
      {activeTab === 'libro' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Libro de Compras (Fiscal SENIAT)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Vista previa del reporte oficial. Filtra por período y genera totales por alícuota.
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Filter size={16} className="text-slate-400" />
                <span className="text-xs font-bold text-slate-500">Período:</span>
                <select
                  value={libroMes}
                  onChange={(e) => setLibroMes(parseInt(e.target.value))}
                  className="bg-white border border-slate-200/80 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none cursor-pointer"
                >
                  {meses.map((m, i) => <option key={i} value={i}>{m}</option>)}
                </select>
                <select
                  value={libroAno}
                  onChange={(e) => setLibroAno(parseInt(e.target.value))}
                  className="bg-white border border-slate-200/80 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 outline-none cursor-pointer"
                >
                  {[2024, 2025, 2026].map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <button className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all cursor-pointer">
                <Download size={14} />
                <span>Exportar TXT/XML</span>
              </button>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Base General</span>
              <span className="text-lg font-black text-slate-900 mt-1 block">{formatMoney(libroTotals.baseGeneral, 'USD')}</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Base Reducida</span>
              <span className="text-lg font-black text-slate-900 mt-1 block">{formatMoney(libroTotals.baseReduced, 'USD')}</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Base Exenta</span>
              <span className="text-lg font-black text-slate-900 mt-1 block">{formatMoney(libroTotals.baseExempt, 'USD')}</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs bg-blue-50/50">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total IVA</span>
              <span className="text-lg font-black text-blue-700 mt-1 block">{formatMoney(libroTotals.totalIva, 'USD')}</span>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs bg-emerald-50/50">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Ret. IVA (75%)</span>
              <span className="text-lg font-black text-emerald-700 mt-1 block">{formatMoney(libroTotals.withholdingIva, 'USD')}</span>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                    <th className="py-3 px-4">Fecha</th>
                    <th className="py-3 px-4">Tipo</th>
                    <th className="py-3 px-4">Nº Control</th>
                    <th className="py-3 px-4">Nº Factura</th>
                    <th className="py-3 px-4">RIF Proveedor</th>
                    <th className="py-3 px-4">Proveedor</th>
                    <th className="py-3 px-4 text-right">Base Gral.</th>
                    <th className="py-3 px-4 text-right">Base Red.</th>
                    <th className="py-3 px-4 text-right">Base Ex.</th>
                    <th className="py-3 px-4 text-right">IVA Gral.</th>
                    <th className="py-3 px-4 text-right">IVA Red.</th>
                    <th className="py-3 px-4 text-right">Total $</th>
                    <th className="py-3 px-4 text-right">Ret. IVA</th>
                    <th className="py-3 px-4 text-right">Ret. ISLR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[11px]">
                  {filteredPurchases.map((purchase) => {
                    const supplier = state.suppliers.find(s => s.id === purchase.supplierId);
                    return (
                      <tr key={purchase.id} className="hover:bg-slate-50/80 font-mono">
                        <td className="py-3 px-4 text-slate-600">{new Date(purchase.date).toLocaleDateString('es-VE')}</td>
                        <td className="py-3 px-4 text-slate-600">{purchase.type === 'compra' ? 'FC' : purchase.type === 'nota_debito' ? 'ND' : 'NC'}</td>
                        <td className="py-3 px-4 text-slate-700">{purchase.controlNumber}</td>
                        <td className="py-3 px-4 text-slate-700">{purchase.invoiceNumber}</td>
                        <td className="py-3 px-4 text-slate-700">{supplier?.rif || ''}</td>
                        <td className="py-3 px-4 text-slate-900 truncate max-w-xs" title={supplier?.name}>{supplier?.name || ''}</td>
                        <td className="py-3 px-4 text-right text-slate-700">{formatMoney(purchase.baseGeneral, 'USD')}</td>
                        <td className="py-3 px-4 text-right text-slate-700">{formatMoney(purchase.baseReduced, 'USD')}</td>
                        <td className="py-3 px-4 text-right text-slate-700">{formatMoney(purchase.baseExempt, 'USD')}</td>
                        <td className="py-3 px-4 text-right text-blue-700">{formatMoney(purchase.ivaGeneral, 'USD')}</td>
                        <td className="py-3 px-4 text-right text-emerald-700">{formatMoney(purchase.ivaReduced, 'USD')}</td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900">{formatMoney(purchase.totalAmountUsd, 'USD')}</td>
                        <td className="py-3 px-4 text-right text-amber-700">{formatMoney(purchase.withholdingIva, 'USD')}</td>
                        <td className="py-3 px-4 text-right text-rose-700">{formatMoney(purchase.withholdingIslr, 'USD')}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-slate-50/80 border-t-2 border-slate-200 font-bold text-xs">
                  <tr>
                    <td className="py-3 px-4 text-right" colSpan={6}>TOTALES PERÍODO:</td>
                    <td className="py-3 px-4 text-right text-slate-700">{formatMoney(libroTotals.baseGeneral, 'USD')}</td>
                    <td className="py-3 px-4 text-right text-slate-700">{formatMoney(libroTotals.baseReduced, 'USD')}</td>
                    <td className="py-3 px-4 text-right text-slate-700">{formatMoney(libroTotals.baseExempt, 'USD')}</td>
                    <td className="py-3 px-4 text-right text-blue-700">{formatMoney(libroTotals.ivaGeneral, 'USD')}</td>
                    <td className="py-3 px-4 text-right text-emerald-700">{formatMoney(libroTotals.ivaReduced, 'USD')}</td>
                    <td className="py-3 px-4 text-right text-slate-900">{formatMoney(libroTotals.totalAmountUsd, 'USD')}</td>
                    <td className="py-3 px-4 text-right text-amber-700">{formatMoney(libroTotals.withholdingIva, 'USD')}</td>
                    <td className="py-3 px-4 text-right text-rose-700">{formatMoney(libroTotals.withholdingIslr, 'USD')}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            {filteredPurchases.length === 0 && (
              <div className="p-8 text-center text-slate-400">
                <BookOpen size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-xs">No hay compras registradas en este período</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      <SupplierModal
        isOpen={supplierModalOpen}
        onClose={() => setSupplierModalOpen(false)}
        onSave={handleSaveSupplier}
        initialSupplier={editingSupplier}
      />

      <PurchaseModal
        isOpen={purchaseModalOpen}
        onClose={() => setPurchaseModalOpen(false)}
        onSave={handleSavePurchase}
        initialPurchase={editingPurchase}
      />
    </div>
  );
};
