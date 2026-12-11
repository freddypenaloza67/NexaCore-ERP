import React, { useState, useMemo } from 'react';
import {
  Truck,
  Plus,
  FileText,
  BookOpen,
  Search,
  Filter,
  Download,
  Edit3,
  Sparkles
} from 'lucide-react';
import { useApp } from '../AppContext';
import type { Supplier, PurchaseInvoice } from '../types';
import { formatMoney } from '../utils/formatters';
import { SupplierModal } from '../components/SupplierModal';
import { PurchaseModal } from '../components/PurchaseModal';

export const Purchases: React.FC = () => {
  const { state, addSupplier, updateSupplier, addPurchase } = useApp();

  const [activeTab, setActiveTab] = useState<'proveedores' | 'registro' | 'libro'>('proveedores');
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<PurchaseInvoice | null>(null);
  const [startWithAiUpload, setStartWithAiUpload] = useState(false);

  const [supplierSearch, setSupplierSearch] = useState('');
  const [purchaseSearch, setPurchaseSearch] = useState('');
  const [libroMes, setLibroMes] = useState(() => new Date().getMonth());
  const [libroAno, setLibroAno] = useState(() => new Date().getFullYear());

  const filteredSuppliers = useMemo(() =>
    state.suppliers.filter(s =>
      s.name.toLowerCase().includes(supplierSearch.toLowerCase()) ||
      s.rif.toLowerCase().includes(supplierSearch.toLowerCase())
    ), [state.suppliers, supplierSearch]);

  const filteredRegistryPurchases = useMemo(() => {
    const q = purchaseSearch.trim().toLowerCase();
    return state.purchases.filter(p => {
      if (!q) return true;
      const s = state.suppliers.find(sup => sup.id === p.supplierId);
      return (
        p.invoiceNumber.toLowerCase().includes(q) ||
        p.controlNumber.toLowerCase().includes(q) ||
        (s?.name.toLowerCase().includes(q) ?? false) ||
        (s?.rif.toLowerCase().includes(q) ?? false)
      );
    });
  }, [state.purchases, state.suppliers, purchaseSearch]);

  const filteredPurchases = useMemo(() =>
    state.purchases.filter(p => {
      const matchesSearch = p.invoiceNumber.toLowerCase().includes(purchaseSearch.toLowerCase()) ||
                           p.controlNumber.toLowerCase().includes(purchaseSearch.toLowerCase());
      const purchaseDate = new Date(p.date);
      const matchesMonth = purchaseDate.getMonth() === libroMes;
      const matchesYear = purchaseDate.getFullYear() === libroAno;
      return matchesSearch && matchesMonth && matchesYear;
    }), [state.purchases, purchaseSearch, libroMes, libroAno]);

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

  const handleSavePurchase = (data: Omit<PurchaseInvoice, 'id'>, syncInventory = false) => {
    addPurchase(data, syncInventory);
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
    setStartWithAiUpload(false);
    setPurchaseModalOpen(true);
  };

  const openCreatePurchaseWithAi = () => {
    setEditingPurchase(null);
    setStartWithAiUpload(true);
    setPurchaseModalOpen(true);
  };

  const handleExportLibroTxt = () => {
    const header = 'Fecha\tTipo\tControl\tFactura\tRIF\tProveedor\tBaseGeneral\tBaseReducida\tBaseExenta\tIVA\tTotalUSD\tRetIVA\tRetISLR';
    const rows = filteredPurchases.map(p => {
      const s = state.suppliers.find(sup => sup.id === p.supplierId);
      return [
        new Date(p.date).toLocaleDateString('es-VE'),
        p.type,
        p.controlNumber,
        p.invoiceNumber,
        s?.rif || '',
        s?.name || '',
        p.baseGeneral.toFixed(2),
        p.baseReduced.toFixed(2),
        p.baseExempt.toFixed(2),
        p.totalIva.toFixed(2),
        p.totalAmountUsd.toFixed(2),
        p.withholdingIva.toFixed(2),
        p.withholdingIslr.toFixed(2),
      ].join('\t');
    });
    const content = [header, ...rows].join('\r\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `LIBRO_COMPRAS_${libroAno}_${String(libroMes + 1).padStart(2, '0')}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const meses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--erp-border)] pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--erp-text-primary)] tracking-tight">
            Compras y Proveedores
          </h1>
          <p className="text-sm text-[var(--erp-text-secondary)] mt-1">
            Gestión de proveedores, registro de facturas con retenciones y Libro de Compras SENIAT.
          </p>
        </div>

        {/* Pestañas */}
        <div className="inline-flex p-1 bg-[var(--erp-bg-surface-alt)] border border-[var(--erp-border)] rounded-xl self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('proveedores')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'proveedores'
                ? 'bg-[var(--erp-fir-800)] text-[var(--erp-fir-on-dark)]'
                : 'text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
            }`}
          >
            <Truck size={15} />
            <span>Proveedores ({state.suppliers.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('registro')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'registro'
                ? 'bg-[var(--erp-fir-800)] text-[var(--erp-fir-on-dark)]'
                : 'text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
            }`}
          >
            <FileText size={15} />
            <span>Registro de Compras</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('libro')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'libro'
                ? 'bg-[var(--erp-fir-800)] text-[var(--erp-fir-on-dark)]'
                : 'text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
            }`}
          >
            <BookOpen size={15} />
            <span>Libro de Compras</span>
          </button>
        </div>
      </div>

      {/* TAB: PROVEEDORES */}
      {activeTab === 'proveedores' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[var(--erp-text-primary)]">
                Catálogo de Proveedores
              </h2>
              <p className="text-xs text-[var(--erp-text-secondary)] mt-0.5">
                Administra los datos fiscales y porcentajes de retención de tus proveedores.
              </p>
            </div>
            <button type="button" onClick={openCreateSupplier} className="erp-btn-primary self-start sm:self-auto">
              <Plus size={15} />
              <span>Registrar Proveedor</span>
            </button>
          </div>

          <div className="relative max-w-md">
            <Search size={16} className="absolute left-3.5 top-3 text-[var(--erp-text-muted)]" />
            <input
              type="text"
              placeholder="Buscar por nombre o RIF..."
              value={supplierSearch}
              onChange={(e) => setSupplierSearch(e.target.value)}
              className="erp-input pl-10 text-xs"
            />
          </div>

          <div className="erp-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--erp-border)] text-[11px] font-bold text-[var(--erp-text-secondary)] bg-[var(--erp-bg-surface-alt)]">
                    <th className="py-3.5 px-5">Proveedor</th>
                    <th className="py-3.5 px-5">RIF</th>
                    <th className="py-3.5 px-5 hidden md:table-cell">Contacto</th>
                    <th className="py-3.5 px-5 text-center">Ret. IVA</th>
                    <th className="py-3.5 px-5 text-center">Ret. ISLR</th>
                    <th className="py-3.5 px-5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--erp-border)] text-sm">
                  {filteredSuppliers.map((supplier) => (
                    <tr key={supplier.id} className="hover:bg-[var(--erp-bg-hover)]/45 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-[var(--erp-tomato-100)] text-[var(--erp-tomato-600)] rounded-xl flex items-center justify-center shrink-0">
                            <Truck size={17} />
                          </div>
                          <div>
                            <div className="font-bold text-[var(--erp-text-primary)] leading-snug">{supplier.name}</div>
                            <span className="text-xs text-[var(--erp-text-muted)]">{supplier.address}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 font-mono font-bold text-[var(--erp-text-secondary)] text-xs">{supplier.rif}</td>
                      <td className="py-3.5 px-5 hidden md:table-cell text-[var(--erp-text-secondary)] text-xs">
                        <div>{supplier.phone}</div>
                        <div>{supplier.email}</div>
                      </td>
                      <td className="py-3.5 px-5 text-center font-mono tabular-nums text-xs font-bold text-[var(--erp-fir-text)]">
                        {supplier.withholdingIvaRate}%
                      </td>
                      <td className="py-3.5 px-5 text-center font-mono tabular-nums text-xs font-bold text-[var(--erp-tomato-600)]">
                        {supplier.withholdingIslrRate}%
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => openEditSupplier(supplier)}
                          className="p-2 hover:bg-[var(--erp-fir-100)] text-[var(--erp-text-muted)] hover:text-[var(--erp-fir-text)] rounded-lg transition-colors cursor-pointer"
                          title="Editar"
                        >
                          <Edit3 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredSuppliers.length === 0 && (
              <div className="p-8 text-center text-[var(--erp-text-muted)]">
                <Truck size={30} className="mx-auto mb-2 opacity-60" />
                <p className="text-xs">No hay proveedores registrados</p>
                <button type="button" onClick={openCreateSupplier} className="mt-2 text-xs font-bold text-[var(--erp-fir-text)] hover:underline cursor-pointer">
                  Registrar el primero
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: REGISTRO DE COMPRAS */}
      {activeTab === 'registro' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[var(--erp-text-primary)]">
                Registro de Facturas de Compra
              </h2>
              <p className="text-xs text-[var(--erp-text-secondary)] mt-0.5">
                Emite el registro con cálculo automático de IVA, Ret. IVA (75%), Ret. ISLR y conversión Bs/USD.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
              <button type="button" onClick={openCreatePurchaseWithAi} className="erp-btn-accent">
                <Sparkles size={15} />
                <span>Cargar Factura IA (Imagen / PDF)</span>
              </button>
              <button type="button" onClick={openCreatePurchase} className="erp-btn-primary">
                <Plus size={15} />
                <span>Registrar Manual</span>
              </button>
            </div>
          </div>

          <div className="relative max-w-md">
            <Search size={16} className="absolute left-3.5 top-3 text-[var(--erp-text-muted)]" />
            <input
              type="text"
              placeholder="Buscar por Nº Control o Nº Factura..."
              value={purchaseSearch}
              onChange={(e) => setPurchaseSearch(e.target.value)}
              className="erp-input pl-10 text-xs"
            />
          </div>

          <div className="erp-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--erp-border)] text-[11px] font-bold text-[var(--erp-text-secondary)] bg-[var(--erp-bg-surface-alt)]">
                    <th className="py-3.5 px-5">Fecha</th>
                    <th className="py-3.5 px-5">Tipo</th>
                    <th className="py-3.5 px-5">Nº Control</th>
                    <th className="py-3.5 px-5">Nº Factura</th>
                    <th className="py-3.5 px-5">Proveedor</th>
                    <th className="py-3.5 px-5 text-right">Total $</th>
                    <th className="py-3.5 px-5 text-right">Total Bs.</th>
                    <th className="py-3.5 px-5 text-right">Ret. IVA</th>
                    <th className="py-3.5 px-5 text-right">Ret. ISLR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--erp-border)] text-sm">
                  {filteredRegistryPurchases.map((purchase) => {
                    const supplier = state.suppliers.find(s => s.id === purchase.supplierId);
                    const tipoLabels: Record<string, { label: string; cls: string }> = {
                      compra: { label: 'Compra', cls: 'text-[var(--erp-tomato-600)]' },
                      nota_debito: { label: 'N. Débito', cls: 'text-[var(--erp-tomato-600)]' },
                      nota_credito: { label: 'N. Crédito', cls: 'text-[var(--erp-fir-text)]' }
                    };
                    const tipo = tipoLabels[purchase.type] || { label: purchase.type, cls: 'text-[var(--erp-text-secondary)]' };
                    return (
                      <tr key={purchase.id} className="hover:bg-[var(--erp-bg-hover)]/45 transition-colors">
                        <td className="py-3.5 px-5 font-mono text-xs text-[var(--erp-text-secondary)]">
                          {new Date(purchase.date).toLocaleDateString('es-VE')}
                        </td>
                        <td className="py-3.5 px-5">
                          <span className={`text-xs font-bold ${tipo.cls}`}>{tipo.label}</span>
                        </td>
                        <td className="py-3.5 px-5 font-mono text-xs text-[var(--erp-text-secondary)]">{purchase.controlNumber}</td>
                        <td className="py-3.5 px-5 font-mono text-xs text-[var(--erp-text-secondary)]">{purchase.invoiceNumber}</td>
                        <td className="py-3.5 px-5 text-[var(--erp-text-primary)] font-medium text-sm max-w-xs truncate" title={supplier?.name}>
                          {supplier?.name || 'Proveedor eliminado'}
                        </td>
                        <td className="py-3.5 px-5 text-right font-bold font-mono tabular-nums text-[var(--erp-text-primary)]">
                          {formatMoney(purchase.totalAmountUsd, 'USD')}
                        </td>
                        <td className="py-3.5 px-5 text-right font-bold font-mono tabular-nums text-[var(--erp-fir-text)]">
                          {formatMoney(purchase.totalAmountBs, 'BS')}
                        </td>
                        <td className="py-3.5 px-5 text-right font-bold font-mono tabular-nums text-[var(--erp-fir-text)]">
                          {formatMoney(purchase.withholdingIva, 'USD')}
                        </td>
                        <td className="py-3.5 px-5 text-right font-bold font-mono tabular-nums text-[var(--erp-tomato-600)]">
                          {formatMoney(purchase.withholdingIslr, 'USD')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filteredRegistryPurchases.length === 0 && (
              <div className="p-8 text-center text-[var(--erp-text-muted)]">
                <FileText size={30} className="mx-auto mb-2 opacity-60" />
                <p className="text-xs">No hay facturas registradas</p>
                <button type="button" onClick={openCreatePurchase} className="mt-2 text-xs font-bold text-[var(--erp-fir-text)] hover:underline cursor-pointer">
                  Registrar la primera
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: LIBRO DE COMPRAS */}
      {activeTab === 'libro' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[var(--erp-text-primary)]">
                Libro de Compras (Fiscal SENIAT)
              </h2>
              <p className="text-xs text-[var(--erp-text-secondary)] mt-0.5">
                Vista previa del reporte oficial. Filtra por período y genera totales por alícuota.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Filter size={15} className="text-[var(--erp-text-muted)]" />
                <span className="text-xs font-bold text-[var(--erp-text-secondary)]">Período:</span>
                <select
                  value={libroMes}
                  onChange={(e) => setLibroMes(parseInt(e.target.value))}
                  className="erp-select w-auto text-xs font-bold py-2 cursor-pointer"
                >
                  {meses.map((m, i) => <option key={i} value={i}>{m}</option>)}
                </select>
                <select
                  value={libroAno}
                  onChange={(e) => setLibroAno(parseInt(e.target.value))}
                  className="erp-select w-auto text-xs font-bold py-2 cursor-pointer"
                >
                  {[2023, 2024, 2025, 2026, 2027].map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <button type="button" onClick={handleExportLibroTxt} className="erp-btn-primary">
                <Download size={14} />
                <span>Exportar TXT</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="erp-card p-4">
              <span className="text-xs font-bold text-[var(--erp-text-secondary)] block">Base General</span>
              <span className="text-lg font-extrabold font-mono tabular-nums text-[var(--erp-text-primary)] mt-1 block">{formatMoney(libroTotals.baseGeneral, 'USD')}</span>
            </div>
            <div className="erp-card p-4">
              <span className="text-xs font-bold text-[var(--erp-text-secondary)] block">Base Reducida</span>
              <span className="text-lg font-extrabold font-mono tabular-nums text-[var(--erp-text-primary)] mt-1 block">{formatMoney(libroTotals.baseReduced, 'USD')}</span>
            </div>
            <div className="erp-card p-4">
              <span className="text-xs font-bold text-[var(--erp-text-secondary)] block">Base Exenta</span>
              <span className="text-lg font-extrabold font-mono tabular-nums text-[var(--erp-text-primary)] mt-1 block">{formatMoney(libroTotals.baseExempt, 'USD')}</span>
            </div>
            <div className="erp-card p-4 bg-[var(--erp-fir-100)] border-[var(--erp-fir-border)]">
              <span className="text-xs font-bold text-[var(--erp-fir-text)] block">Total IVA</span>
              <span className="text-lg font-extrabold font-mono tabular-nums text-[var(--erp-fir-text)] mt-1 block">{formatMoney(libroTotals.totalIva, 'USD')}</span>
            </div>
            <div className="erp-card p-4 bg-[var(--erp-tomato-100)] border-[var(--erp-tomato-border)]">
              <span className="text-xs font-bold text-[var(--erp-tomato-700)] block">Ret. IVA (75%)</span>
              <span className="text-lg font-extrabold font-mono tabular-nums text-[var(--erp-tomato-600)] mt-1 block">{formatMoney(libroTotals.withholdingIva, 'USD')}</span>
            </div>
          </div>

          <div className="erp-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--erp-border)] text-[11px] font-bold text-[var(--erp-text-secondary)] bg-[var(--erp-bg-surface-alt)]">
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
                <tbody className="divide-y divide-[var(--erp-border)] text-xs font-mono tabular-nums">
                  {filteredPurchases.map((purchase) => {
                    const supplier = state.suppliers.find(s => s.id === purchase.supplierId);
                    return (
                      <tr key={purchase.id} className="hover:bg-[var(--erp-bg-hover)]/45">
                        <td className="py-3 px-4 text-[var(--erp-text-secondary)]">{new Date(purchase.date).toLocaleDateString('es-VE')}</td>
                        <td className="py-3 px-4 text-[var(--erp-text-secondary)]">{purchase.type === 'compra' ? 'FC' : purchase.type === 'nota_debito' ? 'ND' : 'NC'}</td>
                        <td className="py-3 px-4">{purchase.controlNumber}</td>
                        <td className="py-3 px-4">{purchase.invoiceNumber}</td>
                        <td className="py-3 px-4">{supplier?.rif || ''}</td>
                        <td className="py-3 px-4 font-sans font-medium text-[var(--erp-text-primary)] truncate max-w-xs" title={supplier?.name}>{supplier?.name || ''}</td>
                        <td className="py-3 px-4 text-right">{formatMoney(purchase.baseGeneral, 'USD')}</td>
                        <td className="py-3 px-4 text-right">{formatMoney(purchase.baseReduced, 'USD')}</td>
                        <td className="py-3 px-4 text-right">{formatMoney(purchase.baseExempt, 'USD')}</td>
                        <td className="py-3 px-4 text-right text-[var(--erp-fir-text)]">{formatMoney(purchase.ivaGeneral, 'USD')}</td>
                        <td className="py-3 px-4 text-right text-[var(--erp-fir-text)]">{formatMoney(purchase.ivaReduced, 'USD')}</td>
                        <td className="py-3 px-4 text-right font-bold text-[var(--erp-text-primary)]">{formatMoney(purchase.totalAmountUsd, 'USD')}</td>
                        <td className="py-3 px-4 text-right text-[var(--erp-fir-text)]">{formatMoney(purchase.withholdingIva, 'USD')}</td>
                        <td className="py-3 px-4 text-right text-[var(--erp-tomato-600)]">{formatMoney(purchase.withholdingIslr, 'USD')}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-[var(--erp-bg-surface-alt)] border-t-2 border-[var(--erp-border-strong)] font-bold text-xs font-mono tabular-nums">
                  <tr>
                    <td className="py-3 px-4 text-right font-sans" colSpan={6}>TOTALES PERÍODO:</td>
                    <td className="py-3 px-4 text-right">{formatMoney(libroTotals.baseGeneral, 'USD')}</td>
                    <td className="py-3 px-4 text-right">{formatMoney(libroTotals.baseReduced, 'USD')}</td>
                    <td className="py-3 px-4 text-right">{formatMoney(libroTotals.baseExempt, 'USD')}</td>
                    <td className="py-3 px-4 text-right text-[var(--erp-fir-text)]">{formatMoney(libroTotals.ivaGeneral, 'USD')}</td>
                    <td className="py-3 px-4 text-right text-[var(--erp-fir-text)]">{formatMoney(libroTotals.ivaReduced, 'USD')}</td>
                    <td className="py-3 px-4 text-right text-[var(--erp-text-primary)]">{formatMoney(libroTotals.totalAmountUsd, 'USD')}</td>
                    <td className="py-3 px-4 text-right text-[var(--erp-fir-text)]">{formatMoney(libroTotals.withholdingIva, 'USD')}</td>
                    <td className="py-3 px-4 text-right text-[var(--erp-tomato-600)]">{formatMoney(libroTotals.withholdingIslr, 'USD')}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            {filteredPurchases.length === 0 && (
              <div className="p-8 text-center text-[var(--erp-text-muted)]">
                <BookOpen size={30} className="mx-auto mb-2 opacity-60" />
                <p className="text-xs">No hay compras registradas en este período</p>
              </div>
            )}
          </div>
        </div>
      )}

      <SupplierModal
        isOpen={supplierModalOpen}
        onClose={() => setSupplierModalOpen(false)}
        onSave={handleSaveSupplier}
        initialSupplier={editingSupplier}
      />

      <PurchaseModal
        isOpen={purchaseModalOpen}
        onClose={() => {
          setPurchaseModalOpen(false);
          setStartWithAiUpload(false);
        }}
        onSave={handleSavePurchase}
        initialPurchase={editingPurchase}
        startWithAiUpload={startWithAiUpload}
      />
    </div>
  );
};
