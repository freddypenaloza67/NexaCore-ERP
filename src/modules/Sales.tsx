import React, { useState, useMemo } from 'react';
import {
  Users,
  Plus,
  FileText,
  BookOpen,
  Search,
  Filter,
  Download,
  Edit3
} from 'lucide-react';
import { useApp } from '../AppContext';
import type { Client, SalesInvoice } from '../types';
import { formatMoney } from '../utils/formatters';
import { ClientModal } from '../components/ClientModal';
import { SalesModal } from '../components/SalesModal';

export const Sales: React.FC = () => {
  const { state, addClient, updateClient, addSale } = useApp();

  const [activeTab, setActiveTab] = useState<'clientes' | 'registro' | 'libro'>('clientes');
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [editingSale, setEditingSale] = useState<SalesInvoice | null>(null);

  const [clientSearch, setClientSearch] = useState('');
  const [saleSearch, setSaleSearch] = useState('');
  const [libroMes, setLibroMes] = useState(() => new Date().getMonth());
  const [libroAno, setLibroAno] = useState(() => new Date().getFullYear());

  const filteredClients = useMemo(() =>
    state.clients.filter(c =>
      c.name.toLowerCase().includes(clientSearch.toLowerCase()) ||
      c.rif.toLowerCase().includes(clientSearch.toLowerCase())
    ), [state.clients, clientSearch]);

  const filteredSales = useMemo(() =>
    state.sales.filter(s => {
      const matchesSearch = s.invoiceNumber.toLowerCase().includes(saleSearch.toLowerCase()) ||
                           s.controlNumber.toLowerCase().includes(saleSearch.toLowerCase());
      const saleDate = new Date(s.date);
      const matchesMonth = saleDate.getMonth() === libroMes;
      const matchesYear = saleDate.getFullYear() === libroAno;
      return matchesSearch && matchesMonth && matchesYear;
    }), [state.sales, saleSearch, libroMes, libroAno]);

  const libroTotals = useMemo(() => {
    return filteredSales.reduce((acc, s) => {
      acc.baseGeneral += s.baseGeneral;
      acc.baseReduced += s.baseReduced;
      acc.baseExempt += s.baseExempt;
      acc.ivaGeneral += s.ivaGeneral;
      acc.ivaReduced += s.ivaReduced;
      acc.totalIva += s.totalIva;
      acc.totalAmountUsd += s.totalAmountUsd;
      acc.totalAmountBs += s.totalAmountBs;
      acc.withholdingIva += s.withholdingIva;
      acc.withholdingIslr += s.withholdingIslr;
      return acc;
    }, {
      baseGeneral: 0, baseReduced: 0, baseExempt: 0,
      ivaGeneral: 0, ivaReduced: 0, totalIva: 0,
      totalAmountUsd: 0, totalAmountBs: 0,
      withholdingIva: 0, withholdingIslr: 0
    });
  }, [filteredSales]);

  const handleSaveClient = (data: Omit<Client, 'id'> | Client) => {
    if ('id' in data) {
      updateClient(data as Client);
    } else {
      addClient(data);
    }
  };

  const handleSaveSale = (data: Omit<SalesInvoice, 'id'>) => {
    addSale(data);
  };

  const openCreateClient = () => {
    setEditingClient(null);
    setClientModalOpen(true);
  };

  const openEditClient = (client: Client) => {
    setEditingClient(client);
    setClientModalOpen(true);
  };

  const openCreateSale = () => {
    setEditingSale(null);
    setSaleModalOpen(true);
  };

  const handleExportLibroTxt = () => {
    const header = 'Fecha\tTipo\tControl\tFactura\tRIF\tCliente\tBaseGeneral\tBaseReducida\tBaseExenta\tIVA\tTotalUSD\tRetIVA\tRetISLR';
    const rows = filteredSales.map(s => {
      const c = state.clients.find(cl => cl.id === s.clientId);
      const clientRif = s.clientId === 'cli-contado' ? 'V-00000000' : (c?.rif || '');
      const clientName = s.clientId === 'cli-contado' ? 'CLIENTE CONTADO' : (c?.name || '');
      return [
        new Date(s.date).toLocaleDateString('es-VE'),
        s.type,
        s.controlNumber,
        s.invoiceNumber,
        clientRif,
        clientName,
        s.baseGeneral.toFixed(2),
        s.baseReduced.toFixed(2),
        s.baseExempt.toFixed(2),
        s.totalIva.toFixed(2),
        s.totalAmountUsd.toFixed(2),
        s.withholdingIva.toFixed(2),
        s.withholdingIslr.toFixed(2),
      ].join('\t');
    });
    const content = [header, ...rows].join('\r\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `LIBRO_VENTAS_${libroAno}_${String(libroMes + 1).padStart(2, '0')}.txt`;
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
            Ventas y Clientes
          </h1>
          <p className="text-sm text-[var(--erp-text-secondary)] mt-1">
            Gestión de clientes, emisión de facturas con retenciones y Libro de Ventas SENIAT.
          </p>
        </div>

        {/* Pestañas */}
        <div className="inline-flex p-1 bg-[var(--erp-bg-surface-alt)] border border-[var(--erp-border)] rounded-xl self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('clientes')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'clientes'
                ? 'bg-[var(--erp-fir-800)] text-[var(--erp-fir-on-dark)]'
                : 'text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
            }`}
          >
            <Users size={15} />
            <span>Clientes ({state.clients.length})</span>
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
            <span>Registro de Ventas</span>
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
            <span>Libro de Ventas</span>
          </button>
        </div>
      </div>

      {/* TAB: CLIENTES */}
      {activeTab === 'clientes' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[var(--erp-text-primary)]">
                Catálogo de Clientes
              </h2>
              <p className="text-xs text-[var(--erp-text-secondary)] mt-0.5">
                Administra los datos fiscales, límites de crédito y porcentajes de retención de tus clientes.
              </p>
            </div>
            <button type="button" onClick={openCreateClient} className="erp-btn-primary self-start sm:self-auto">
              <Plus size={15} />
              <span>Registrar Cliente</span>
            </button>
          </div>

          <div className="relative max-w-md">
            <Search size={16} className="absolute left-3.5 top-3 text-[var(--erp-text-muted)]" />
            <input
              type="text"
              placeholder="Buscar por nombre o RIF..."
              value={clientSearch}
              onChange={(e) => setClientSearch(e.target.value)}
              className="erp-input pl-10 text-xs"
            />
          </div>

          <div className="erp-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--erp-border)] text-[11px] font-bold text-[var(--erp-text-secondary)] bg-[var(--erp-bg-surface-alt)]">
                    <th className="py-3.5 px-5">Cliente</th>
                    <th className="py-3.5 px-5">RIF</th>
                    <th className="py-3.5 px-5 hidden md:table-cell">Contacto</th>
                    <th className="py-3.5 px-5 text-center">Límite Crédito</th>
                    <th className="py-3.5 px-5 text-center">Días Crédito</th>
                    <th className="py-3.5 px-5 text-center">Ret. IVA</th>
                    <th className="py-3.5 px-5 text-center">Ret. ISLR</th>
                    <th className="py-3.5 px-5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--erp-border)] text-sm">
                  {filteredClients.map((client) => (
                    <tr key={client.id} className="hover:bg-[var(--erp-bg-hover)]/45 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 bg-[var(--erp-fir-100)] text-[var(--erp-fir-text)] rounded-xl flex items-center justify-center shrink-0">
                            <Users size={17} />
                          </div>
                          <div>
                            <div className="font-bold text-[var(--erp-text-primary)] leading-snug">{client.name}</div>
                            <span className="text-xs text-[var(--erp-text-muted)]">{client.address}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 font-mono font-bold text-[var(--erp-text-secondary)] text-xs">{client.rif}</td>
                      <td className="py-3.5 px-5 hidden md:table-cell text-[var(--erp-text-secondary)] text-xs">
                        <div>{client.phone}</div>
                        <div>{client.email}</div>
                      </td>
                      <td className="py-3.5 px-5 text-center font-mono tabular-nums text-xs text-[var(--erp-text-primary)] font-semibold">
                        {formatMoney(client.creditLimit, 'USD')}
                      </td>
                      <td className="py-3.5 px-5 text-center font-bold font-mono tabular-nums text-[var(--erp-text-secondary)] text-xs">
                        {client.creditDays} días
                      </td>
                      <td className="py-3.5 px-5 text-center font-mono tabular-nums text-xs font-bold text-[var(--erp-fir-text)]">
                        {client.withholdingIvaRate}%
                      </td>
                      <td className="py-3.5 px-5 text-center font-mono tabular-nums text-xs font-bold text-[var(--erp-tomato-600)]">
                        {client.withholdingIslrRate}%
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => openEditClient(client)}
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
            {filteredClients.length === 0 && (
              <div className="p-8 text-center text-[var(--erp-text-muted)]">
                <Users size={30} className="mx-auto mb-2 opacity-60" />
                <p className="text-xs">No hay clientes registrados</p>
                <button type="button" onClick={openCreateClient} className="mt-2 text-xs font-bold text-[var(--erp-fir-text)] hover:underline cursor-pointer">
                  Registrar el primero
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: REGISTRO DE VENTAS */}
      {activeTab === 'registro' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[var(--erp-text-primary)]">
                Emisión de Facturas de Venta
              </h2>
              <p className="text-xs text-[var(--erp-text-secondary)] mt-0.5">
                Emite facturas con cálculo automático de IVA, Ret. IVA (75%), Ret. ISLR y conversión Bs/USD.
              </p>
            </div>
            <button type="button" onClick={openCreateSale} className="erp-btn-primary self-start sm:self-auto">
              <Plus size={15} />
              <span>Emitir Factura de Venta</span>
            </button>
          </div>

          <div className="relative max-w-md">
            <Search size={16} className="absolute left-3.5 top-3 text-[var(--erp-text-muted)]" />
            <input
              type="text"
              placeholder="Buscar por Nº Control o Nº Factura..."
              value={saleSearch}
              onChange={(e) => setSaleSearch(e.target.value)}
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
                    <th className="py-3.5 px-5">Cliente</th>
                    <th className="py-3.5 px-5 text-right">Total $</th>
                    <th className="py-3.5 px-5 text-right">Total Bs.</th>
                    <th className="py-3.5 px-5 text-right">Ret. IVA</th>
                    <th className="py-3.5 px-5 text-right">Ret. ISLR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--erp-border)] text-sm">
                  {filteredSales.map((sale) => {
                    const client = state.clients.find(c => c.id === sale.clientId);
                    const tipoLabels: Record<string, { label: string; cls: string }> = {
                      venta: { label: 'Venta', cls: 'text-[var(--erp-fir-text)]' },
                      nota_debito: { label: 'N. Débito', cls: 'text-[var(--erp-tomato-600)]' },
                      nota_credito: { label: 'N. Crédito', cls: 'text-[var(--erp-text-secondary)]' }
                    };
                    const tipo = tipoLabels[sale.type] || { label: sale.type, cls: 'text-[var(--erp-text-secondary)]' };
                    return (
                      <tr key={sale.id} className="hover:bg-[var(--erp-bg-hover)]/45 transition-colors">
                        <td className="py-3.5 px-5 font-mono text-xs text-[var(--erp-text-secondary)]">
                          {new Date(sale.date).toLocaleDateString('es-VE')}
                        </td>
                        <td className="py-3.5 px-5">
                          <span className={`text-xs font-bold ${tipo.cls}`}>{tipo.label}</span>
                        </td>
                        <td className="py-3.5 px-5 font-mono text-xs text-[var(--erp-text-secondary)]">{sale.controlNumber}</td>
                        <td className="py-3.5 px-5 font-mono text-xs text-[var(--erp-text-secondary)]">{sale.invoiceNumber}</td>
                        <td className="py-3.5 px-5 text-[var(--erp-text-primary)] font-medium text-sm max-w-xs truncate" title={sale.clientId === 'cli-contado' ? 'CLIENTE CONTADO' : client?.name}>
                          {sale.clientId === 'cli-contado' ? 'CLIENTE CONTADO' : (client?.name || 'Cliente eliminado')}
                        </td>
                        <td className="py-3.5 px-5 text-right font-bold font-mono tabular-nums text-[var(--erp-text-primary)]">
                          {formatMoney(sale.totalAmountUsd, 'USD')}
                        </td>
                        <td className="py-3.5 px-5 text-right font-bold font-mono tabular-nums text-[var(--erp-fir-text)]">
                          {formatMoney(sale.totalAmountBs, 'BS')}
                        </td>
                        <td className="py-3.5 px-5 text-right font-bold font-mono tabular-nums text-[var(--erp-fir-text)]">
                          {formatMoney(sale.withholdingIva, 'USD')}
                        </td>
                        <td className="py-3.5 px-5 text-right font-bold font-mono tabular-nums text-[var(--erp-tomato-600)]">
                          {formatMoney(sale.withholdingIslr, 'USD')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filteredSales.length === 0 && (
              <div className="p-8 text-center text-[var(--erp-text-muted)]">
                <FileText size={30} className="mx-auto mb-2 opacity-60" />
                <p className="text-xs">No hay facturas emitidas</p>
                <button type="button" onClick={openCreateSale} className="mt-2 text-xs font-bold text-[var(--erp-fir-text)] hover:underline cursor-pointer">
                  Emitir la primera
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: LIBRO DE VENTAS */}
      {activeTab === 'libro' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-[var(--erp-text-primary)]">
                Libro de Ventas (Fiscal SENIAT)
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
                  {[2024, 2025, 2026].map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <button type="button" onClick={handleExportLibroTxt} className="erp-btn-primary">
                <Download size={14} />
                <span>Exportar TXT</span>
              </button>
            </div>
          </div>

          {/* Summary Cards */}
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
              <span className="text-xs font-bold text-[var(--erp-tomato-700)] block">Ret. IVA Cobrada</span>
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
                    <th className="py-3 px-4">RIF Cliente</th>
                    <th className="py-3 px-4">Cliente</th>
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
                  {filteredSales.map((sale) => {
                    const client = state.clients.find(c => c.id === sale.clientId);
                    return (
                      <tr key={sale.id} className="hover:bg-[var(--erp-bg-hover)]/45">
                        <td className="py-3 px-4 text-[var(--erp-text-secondary)]">{new Date(sale.date).toLocaleDateString('es-VE')}</td>
                        <td className="py-3 px-4 text-[var(--erp-text-secondary)]">{sale.type === 'venta' ? 'FV' : sale.type === 'nota_debito' ? 'ND' : 'NC'}</td>
                        <td className="py-3 px-4">{sale.controlNumber}</td>
                        <td className="py-3 px-4">{sale.invoiceNumber}</td>
                        <td className="py-3 px-4">{sale.clientId === 'cli-contado' ? 'V-00000000' : (client?.rif || '')}</td>
                        <td className="py-3 px-4 font-sans font-medium text-[var(--erp-text-primary)] truncate max-w-xs" title={sale.clientId === 'cli-contado' ? 'CLIENTE CONTADO' : client?.name}>{sale.clientId === 'cli-contado' ? 'CLIENTE CONTADO' : (client?.name || '')}</td>
                        <td className="py-3 px-4 text-right">{formatMoney(sale.baseGeneral, 'USD')}</td>
                        <td className="py-3 px-4 text-right">{formatMoney(sale.baseReduced, 'USD')}</td>
                        <td className="py-3 px-4 text-right">{formatMoney(sale.baseExempt, 'USD')}</td>
                        <td className="py-3 px-4 text-right text-[var(--erp-fir-text)]">{formatMoney(sale.ivaGeneral, 'USD')}</td>
                        <td className="py-3 px-4 text-right text-[var(--erp-fir-text)]">{formatMoney(sale.ivaReduced, 'USD')}</td>
                        <td className="py-3 px-4 text-right font-bold text-[var(--erp-text-primary)]">{formatMoney(sale.totalAmountUsd, 'USD')}</td>
                        <td className="py-3 px-4 text-right text-[var(--erp-fir-text)]">{formatMoney(sale.withholdingIva, 'USD')}</td>
                        <td className="py-3 px-4 text-right text-[var(--erp-tomato-600)]">{formatMoney(sale.withholdingIslr, 'USD')}</td>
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
            {filteredSales.length === 0 && (
              <div className="p-8 text-center text-[var(--erp-text-muted)]">
                <BookOpen size={30} className="mx-auto mb-2 opacity-60" />
                <p className="text-xs">No hay ventas registradas en este período</p>
              </div>
            )}
          </div>
        </div>
      )}

      <ClientModal
        isOpen={clientModalOpen}
        onClose={() => setClientModalOpen(false)}
        onSave={handleSaveClient}
        initialClient={editingClient}
      />

      <SalesModal
        isOpen={saleModalOpen}
        onClose={() => setSaleModalOpen(false)}
        onSave={handleSaveSale}
        initialSale={editingSale}
      />
    </div>
  );
};
