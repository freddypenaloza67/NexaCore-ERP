import React, { useState } from 'react';
import {
  BookOpen, Plus, Search, Filter, FileText, ChevronRight, ChevronDown,
  CheckCircle, AlertCircle, Edit2, Trash2, Calendar, PieChart, Layers
} from 'lucide-react';
import { useApp } from '../AppContext';
import { AccountModal } from '../components/AccountModal';
import { JournalEntryModal } from '../components/JournalEntryModal';
import type { Account, JournalEntry } from '../types';
import { formatMoney } from '../utils/formatters';

type TabType = 'plan' | 'diario' | 'mayor' | 'reportes';
type ReportType = 'comprobacion' | 'balance' | 'resultados';

export const Accounting: React.FC = () => {
  const {
    state, addAccount, updateAccount, deleteAccount,
    addJournalEntry, postJournalEntry, unpostJournalEntry,
    closePeriodWithCarryForward, getTrialBalance
  } = useApp();

  const [activeTab, setActiveTab] = useState<TabType>('plan');
  const [activeReport, setActiveReport] = useState<ReportType>('comprobacion');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('2026-01');
  const [reportCurrency, setReportCurrency] = useState<'USD' | 'BS'>('USD');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');
  const [expandedAccounts, setExpandedAccounts] = useState<Record<string, boolean>>({
    'acc-1': true, 'acc-11': true, 'acc-2': true, 'acc-21': true, 'acc-3': true, 'acc-4': true, 'acc-5': true
  });

  // Modales
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [selectedAccountForMayor, setSelectedAccountForMayor] = useState<string>(state.accounts[0]?.id || '');

  const toggleExpand = (id: string) => {
    setExpandedAccounts(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // ========== TAB 1: PLAN DE CUENTAS (TREE VIEW) ==========
  const filteredAccounts = state.accounts.filter(acc => {
    const matchesSearch = acc.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          acc.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = selectedTypeFilter === 'all' || acc.type === selectedTypeFilter;
    return matchesSearch && matchesType;
  });

  const getChildAccounts = (parentId: string | null) => {
    return filteredAccounts.filter(acc => acc.parentId === parentId);
  };

  const renderAccountNode = (account: Account) => {
    const children = getChildAccounts(account.id);
    const hasChildren = children.length > 0;
    const isExpanded = expandedAccounts[account.id];

    return (
      <div key={account.id} className="select-none">
        <div className={`flex items-center justify-between py-2.5 px-3 rounded-xl hover:bg-slate-50 transition-colors border-b border-slate-100/50 ${
          account.level === 1 ? 'bg-slate-50/80 font-bold text-slate-900' :
          account.level === 2 ? 'font-semibold text-slate-800 pl-6' :
          account.level === 3 ? 'text-slate-700 pl-10' : 'text-slate-600 pl-14'
        }`}>
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            {hasChildren ? (
              <button
                onClick={() => toggleExpand(account.id)}
                className="p-1 hover:bg-slate-200/60 rounded-md text-slate-500 transition-colors"
              >
                {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>
            ) : (
              <span className="w-6" />
            )}

            <span className="font-mono text-xs font-bold px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-slate-600">
              {account.code}
            </span>

            <span className="truncate text-sm font-medium">{account.name}</span>

            {account.allowPosting && (
              <span className="px-2 py-0.5 text-[10px] font-bold bg-green-50 text-green-700 border border-green-200 rounded-full">
                MOVIMIENTO
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full ${
              account.nature === 'deudora' ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-purple-50 text-purple-700 border border-purple-200'
            }`}>
              {account.nature === 'deudora' ? 'Deudora' : 'Acreedora'}
            </span>

            <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full ${
              account.type === 'activo' ? 'bg-emerald-50 text-emerald-700' :
              account.type === 'pasivo' ? 'bg-rose-50 text-rose-700' :
              account.type === 'patrimonio' ? 'bg-amber-50 text-amber-700' :
              account.type === 'ingreso' ? 'bg-indigo-50 text-indigo-700' :
              account.type === 'gasto' ? 'bg-orange-50 text-orange-700' : 'bg-slate-100 text-slate-700'
            }`}>
              {account.type}
            </span>

            <div className="flex items-center gap-1 opacity-80 hover:opacity-100">
              <button
                onClick={() => {
                  setEditingAccount(account);
                  setIsAccountModalOpen(true);
                }}
                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="Editar"
              >
                <Edit2 size={14} />
              </button>
              <button
                onClick={() => {
                  if (confirm(`¿Eliminar la cuenta ${account.code} - ${account.name}?`)) {
                    try {
                      deleteAccount(account.id);
                    } catch (err: any) {
                      alert(err.message);
                    }
                  }
                }}
                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Eliminar"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className="ml-2 pl-2 border-l border-slate-100 space-y-0.5 mt-0.5">
            {children.map(renderAccountNode)}
          </div>
        )}
      </div>
    );
  };

  // ========== TAB 2: LIBRO DIARIO ==========
  const periodEntries = state.journalEntries.filter(e => e.period === selectedPeriod);

  // ========== TAB 3: LIBRO MAYOR ==========
  const mayorAccount = state.accounts.find(a => a.id === selectedAccountForMayor);
  const mayorEntries = state.journalEntries.filter(e =>
    e.period === selectedPeriod &&
    e.isPosted &&
    e.lines.some(l => l.accountId === selectedAccountForMayor)
  );

  let mayorBalanceUsd = 0;
  let mayorBalanceBs = 0;

  // ========== TAB 4: ESTADOS FINANCIEROS ==========
  const trialBalanceData = getTrialBalance(selectedPeriod, reportCurrency);
  const totalTrialDebit = trialBalanceData.reduce((sum, row) => sum + (reportCurrency === 'USD' ? row.closingDebitUsd : row.closingDebitBs), 0);
  const totalTrialCredit = trialBalanceData.reduce((sum, row) => sum + (reportCurrency === 'USD' ? row.closingCreditUsd : row.closingCreditBs), 0);
  const isTrialBalanced = Math.abs(totalTrialDebit - totalTrialCredit) < 0.01;

  // Balance General Data
  const assets = trialBalanceData.filter(r => r.accountType === 'activo');
  const liabilities = trialBalanceData.filter(r => r.accountType === 'pasivo');
  const equity = trialBalanceData.filter(r => r.accountType === 'patrimonio');

  const totalAssets = assets.reduce((sum, r) => sum + (reportCurrency === 'USD' ? r.closingDebitUsd - r.closingCreditUsd : r.closingDebitBs - r.closingCreditBs), 0);
  const totalLiabilities = liabilities.reduce((sum, r) => sum + (reportCurrency === 'USD' ? r.closingCreditUsd - r.closingDebitUsd : r.closingCreditBs - r.closingDebitBs), 0);
  const totalEquity = equity.reduce((sum, r) => sum + (reportCurrency === 'USD' ? r.closingCreditUsd - r.closingDebitUsd : r.closingCreditBs - r.closingDebitBs), 0);

  // Estado de Resultados Data
  const revenues = trialBalanceData.filter(r => r.accountType === 'ingreso');
  const expenses = trialBalanceData.filter(r => r.accountType === 'gasto' || r.accountType === 'costo');

  const totalRevenues = revenues.reduce((sum, r) => sum + (reportCurrency === 'USD' ? r.closingCreditUsd - r.closingDebitUsd : r.closingCreditBs - r.closingDebitBs), 0);
  const totalExpenses = expenses.reduce((sum, r) => sum + (reportCurrency === 'USD' ? r.closingDebitUsd - r.closingCreditUsd : r.closingDebitBs - r.closingCreditBs), 0);
  const netIncome = totalRevenues - totalExpenses;

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Módulo Contable VEN-NIF</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Plan de Cuentas, Libro Diario, Libro Mayor y Estados Financieros Multimoneda (USD / Bs)
          </p>
        </div>

        {/* Acciones principales */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setEditingAccount(null);
              setIsAccountModalOpen(true);
            }}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-2"
          >
            <Plus size={16} />
            Nueva Cuenta
          </button>
          <button
            onClick={() => {
              setEditingEntry(null);
              setIsEntryModalOpen(true);
            }}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-2"
          >
            <Plus size={16} />
            Nuevo Asiento Manual
          </button>
          <button
            onClick={() => {
              const currentPeriod = state.periods.find(p => p.period === selectedPeriod);
              if (!currentPeriod || currentPeriod.status === 'closed') {
                alert('No se puede cerrar un período ya cerrado o inexistente');
                return;
              }
              const result = closePeriodWithCarryForward(selectedPeriod);
              alert(result.message);
            }}
            className="px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center gap-2"
          >
            <Calendar size={16} />
            Cerrar Ejercicio
          </button>
        </div>

        {/* Indicador de estado del período */}
        <div className="flex items-center gap-2 text-xs">
          <Calendar size={16} className="text-slate-500" />
          <span className="font-medium text-slate-700">Período:</span>
          <span className="px-2.5 py-0.5 bg-slate-50 text-slate-700 font-bold rounded-lg text-sm">
            {selectedPeriod}
          </span>
          <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
            state.periods.find(p => p.period === selectedPeriod)?.status === 'closed'
              ? 'bg-green-50 text-green-700'
              : 'bg-amber-50 text-amber-700'
          }`}>
            {state.periods.find(p => p.period === selectedPeriod)?.status === 'closed' ? 'CERRADO' : 'ABIERTO'}
          </span>
        </div>
      </div>

      {/* Tabs Principales */}
      <div className="flex items-center gap-1 border-b border-slate-200 overflow-x-auto pb-px">
        <button
          onClick={() => setActiveTab('plan')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'plan'
              ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-t-xl'
          }`}
        >
          <Layers size={16} />
          Plan de Cuentas ({state.accounts.length})
        </button>
        <button
          onClick={() => setActiveTab('diario')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'diario'
              ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-t-xl'
          }`}
        >
          <BookOpen size={16} />
          Libro Diario ({state.journalEntries.length})
        </button>
        <button
          onClick={() => setActiveTab('mayor')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'mayor'
              ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-t-xl'
          }`}
        >
          <FileText size={16} />
          Libro Mayor
        </button>
        <button
          onClick={() => setActiveTab('reportes')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'reportes'
              ? 'border-blue-600 text-blue-600 bg-blue-50/50 rounded-t-xl'
              : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-t-xl'
          }`}
        >
          <PieChart size={16} />
          Estados Financieros
        </button>
      </div>

      {/* Selector de Período Global para vistas contables */}
      {activeTab !== 'plan' && (
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center gap-3">
            <Calendar size={18} className="text-blue-600" />
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Período Contable:</span>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="border border-slate-200 rounded-xl px-3 py-1.5 text-slate-900 font-bold text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
            >
              {state.periods.map(p => (
                <option key={p.id} value={p.period}>
                  {p.name} ({p.status === 'open' ? 'Abierto' : 'Cerrado'})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-3">
            {activeTab === 'reportes' && (
              <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => setReportCurrency('USD')}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                    reportCurrency === 'USD' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  USD ($)
                </button>
                <button
                  onClick={() => setReportCurrency('BS')}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                    reportCurrency === 'BS' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Bs.
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: PLAN DE CUENTAS */}
      {activeTab === 'plan' && (
        <div className="space-y-4">
          {/* Filtros */}
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="relative flex-1 w-full">
              <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por código o nombre de cuenta..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter size={16} className="text-slate-400" />
              <select
                value={selectedTypeFilter}
                onChange={(e) => setSelectedTypeFilter(e.target.value)}
                className="border border-slate-200 rounded-xl px-3 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="all">Todos los Tipos</option>
                <option value="activo">Activo</option>
                <option value="pasivo">Pasivo</option>
                <option value="patrimonio">Patrimonio</option>
                <option value="ingreso">Ingresos</option>
                <option value="gasto">Gastos</option>
                <option value="costo">Costos</option>
              </select>
            </div>
          </div>

          {/* Árbol Jerárquico */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-1">
            {getChildAccounts(null).map(renderAccountNode)}

            {filteredAccounts.length === 0 && (
              <div className="text-center py-12 text-slate-400">
                <Layers size={40} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm font-medium">No se encontraron cuentas contables</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LIBRO DIARIO */}
      {activeTab === 'diario' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm divide-y divide-slate-100">
            {periodEntries.map((entry) => (
              <div key={entry.id} className="p-5 hover:bg-slate-50/50 transition-colors">
                {/* Cabecera del asiento */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-bold px-2.5 py-1 bg-slate-900 text-white rounded-lg">
                      {entry.number || entry.id}
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      {new Date(entry.date).toLocaleDateString('es-VE')}
                    </span>
                    <span className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full ${
                      entry.referenceType === 'purchase' ? 'bg-purple-50 text-purple-700' :
                      entry.referenceType === 'sale' ? 'bg-blue-50 text-blue-700' :
                      entry.referenceType === 'manual' ? 'bg-slate-100 text-slate-700' : 'bg-amber-50 text-amber-700'
                    }`}>
                      {entry.referenceType}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${
                      entry.isPosted ? 'bg-green-50 text-green-700 border-green-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {entry.isPosted ? '✓ CONTABILIZADO' : 'BORRADOR'}
                    </span>

                    <button
                      onClick={() => {
                        if (entry.isPosted) {
                          unpostJournalEntry(entry.id);
                        } else {
                          postJournalEntry(entry.id);
                        }
                      }}
                      className="px-3 py-1 text-xs font-bold border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
                    >
                      {entry.isPosted ? 'Descontabilizar' : 'Contabilizar'}
                    </button>
                  </div>
                </div>

                <p className="text-sm font-bold text-slate-900 mb-3">{entry.concept}</p>

                {/* Tabla de líneas */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-y border-slate-100">
                        <th className="py-2 px-3">Código</th>
                        <th className="py-2 px-3">Cuenta</th>
                        <th className="py-2 px-3">Descripción</th>
                        <th className="py-2 px-3 text-right">Debe USD</th>
                        <th className="py-2 px-3 text-right">Haber USD</th>
                        <th className="py-2 px-3 text-right">Debe Bs</th>
                        <th className="py-2 px-3 text-right">Haber Bs</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {entry.lines.map((line, idx) => (
                        <tr key={idx} className="hover:bg-slate-100/50">
                          <td className="py-2 px-3 font-mono font-bold text-slate-600">{line.accountCode}</td>
                          <td className="py-2 px-3 font-medium text-slate-900">{line.accountName}</td>
                          <td className="py-2 px-3 text-slate-500">{line.description || '—'}</td>
                          <td className="py-2 px-3 text-right font-bold text-blue-700">
                            {line.debitUsd > 0 ? `$${formatMoney(line.debitUsd)}` : '—'}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-red-700">
                            {line.creditUsd > 0 ? `$${formatMoney(line.creditUsd)}` : '—'}
                          </td>
                          <td className="py-2 px-3 text-right text-slate-600">
                            {line.debitBs > 0 ? `Bs. ${formatMoney(line.debitBs)}` : '—'}
                          </td>
                          <td className="py-2 px-3 text-right text-slate-600">
                            {line.creditBs > 0 ? `Bs. ${formatMoney(line.creditBs)}` : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-50 font-bold text-slate-900 border-t border-slate-200">
                        <td colSpan={3} className="py-2.5 px-3 text-right uppercase">Totales:</td>
                        <td className="py-2.5 px-3 text-right text-blue-700">${formatMoney(entry.totalDebitUsd)}</td>
                        <td className="py-2.5 px-3 text-right text-red-700">${formatMoney(entry.totalCreditUsd)}</td>
                        <td className="py-2.5 px-3 text-right">Bs. {formatMoney(entry.totalDebitBs)}</td>
                        <td className="py-2.5 px-3 text-right">Bs. {formatMoney(entry.totalCreditBs)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            ))}

            {periodEntries.length === 0 && (
              <div className="text-center py-12 text-slate-400">
                <BookOpen size={40} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm font-medium">No hay asientos contables registrados en este período</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: LIBRO MAYOR */}
      {activeTab === 'mayor' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Seleccionar Cuenta Mayor/Auxiliar:</span>
            <select
              value={selectedAccountForMayor}
              onChange={(e) => setSelectedAccountForMayor(e.target.value)}
              className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-bold text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
            >
              {state.accounts.map(acc => (
                <option key={acc.id} value={acc.id}>
                  {acc.code} - {acc.name} ({acc.type.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          {mayorAccount && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-lg font-black text-slate-900">{mayorAccount.code} - {mayorAccount.name}</h3>
                  <p className="text-xs text-slate-500">
                    Tipo: <strong className="uppercase">{mayorAccount.type}</strong> | Naturaleza: <strong className="uppercase">{mayorAccount.nature}</strong>
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-y border-slate-100">
                      <th className="py-2.5 px-3">Fecha</th>
                      <th className="py-2.5 px-3">N° Asiento</th>
                      <th className="py-2.5 px-3">Concepto</th>
                      <th className="py-2.5 px-3 text-right">Debe ($)</th>
                      <th className="py-2.5 px-3 text-right">Haber ($)</th>
                      <th className="py-2.5 px-3 text-right">Saldo ($)</th>
                      <th className="py-2.5 px-3 text-right">Saldo (Bs)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {mayorEntries.map((entry) => {
                      const line = entry.lines.find(l => l.accountId === selectedAccountForMayor);
                      if (!line) return null;

                      if (mayorAccount.nature === 'deudora') {
                        mayorBalanceUsd += line.debitUsd - line.creditUsd;
                        mayorBalanceBs += line.debitBs - line.creditBs;
                      } else {
                        mayorBalanceUsd += line.creditUsd - line.debitUsd;
                        mayorBalanceBs += line.creditBs - line.debitBs;
                      }

                      return (
                        <tr key={entry.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-medium text-slate-600">
                            {new Date(entry.date).toLocaleDateString('es-VE')}
                          </td>
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{entry.number}</td>
                          <td className="py-2.5 px-3 text-slate-800">{line.description || entry.concept}</td>
                          <td className="py-2.5 px-3 text-right font-bold text-blue-700">
                            {line.debitUsd > 0 ? `$${formatMoney(line.debitUsd)}` : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-red-700">
                            {line.creditUsd > 0 ? `$${formatMoney(line.creditUsd)}` : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                            ${formatMoney(mayorBalanceUsd)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-600">
                            Bs. {formatMoney(mayorBalanceBs)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {mayorEntries.length === 0 && (
                <div className="text-center py-8 text-slate-400">
                  <FileText size={32} className="mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No hay movimientos contabilizados para esta cuenta en el período</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ESTADOS FINANCIEROS */}
      {activeTab === 'reportes' && (
        <div className="space-y-6">
          {/* Sub-tabs de Reportes */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <button
              onClick={() => setActiveReport('comprobacion')}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                activeReport === 'comprobacion' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Balance de Comprobación
            </button>
            <button
              onClick={() => setActiveReport('balance')}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                activeReport === 'balance' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Balance General (Estado de Situación)
            </button>
            <button
              onClick={() => setActiveReport('resultados')}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                activeReport === 'resultados' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Estado de Resultados (Ganancias y Pérdidas)
            </button>
          </div>

          {/* 1. BALANCE DE COMPROBACIÓN */}
          {activeReport === 'comprobacion' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-lg font-black text-slate-900">Balance de Comprobación de Saldos</h3>
                  <p className="text-xs text-slate-500">Período: {selectedPeriod} | Moneda: {reportCurrency}</p>
                </div>

                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                  isTrialBalanced ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'
                }`}>
                  {isTrialBalanced ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                  <span>{isTrialBalanced ? 'BALANCE CUADRADO ✓' : 'BALANCE DESCUADRADO ✗'}</span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-y border-slate-100">
                      <th className="py-2.5 px-3">Código</th>
                      <th className="py-2.5 px-3">Cuenta</th>
                      <th className="py-2.5 px-3 text-right">Saldos Deudores</th>
                      <th className="py-2.5 px-3 text-right">Saldos Acreedores</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {trialBalanceData.map(row => {
                      const debit = reportCurrency === 'USD' ? row.closingDebitUsd : row.closingDebitBs;
                      const credit = reportCurrency === 'USD' ? row.closingCreditUsd : row.closingCreditBs;
                      return (
                        <tr key={row.accountId} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-mono font-bold text-slate-600">{row.accountCode}</td>
                          <td className="py-2.5 px-3 font-medium text-slate-900">{row.accountName}</td>
                          <td className="py-2.5 px-3 text-right font-bold text-blue-700">
                            {debit > 0 ? `${reportCurrency === 'USD' ? '$' : 'Bs.'} ${formatMoney(debit)}` : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-bold text-red-700">
                            {credit > 0 ? `${reportCurrency === 'USD' ? '$' : 'Bs.'} ${formatMoney(credit)}` : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300">
                      <td colSpan={2} className="py-3 px-3 uppercase text-right">TOTALES BALANZA:</td>
                      <td className="py-3 px-3 text-right text-blue-700 text-sm">
                        {reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(totalTrialDebit)}
                      </td>
                      <td className="py-3 px-3 text-right text-red-700 text-sm">
                        {reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(totalTrialCredit)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* 2. BALANCE GENERAL */}
          {activeReport === 'balance' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-6">
              <div className="border-b border-slate-100 pb-4">
                <h3 className="text-lg font-black text-slate-900">Estado de Situación Financiera (Balance General)</h3>
                <p className="text-xs text-slate-500">Al cierre de {selectedPeriod} | Moneda: {reportCurrency}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* ACTIVO */}
                <div className="space-y-3">
                  <h4 className="font-bold text-sm text-emerald-700 border-b border-emerald-100 pb-2 uppercase tracking-wider">
                    ACTIVO
                  </h4>
                  <div className="space-y-2">
                    {assets.map(r => {
                      const amount = reportCurrency === 'USD' ? r.closingDebitUsd - r.closingCreditUsd : r.closingDebitBs - r.closingCreditBs;
                      return (
                        <div key={r.accountId} className="flex justify-between text-xs py-1 border-b border-slate-50">
                          <span className="font-medium text-slate-700">{r.accountCode} - {r.accountName}</span>
                          <span className="font-bold text-slate-900">{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(amount)}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between font-bold text-sm pt-2 border-t-2 border-emerald-500 text-emerald-900">
                    <span>TOTAL ACTIVO:</span>
                    <span>{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(totalAssets)}</span>
                  </div>
                </div>

                {/* PASIVO Y PATRIMONIO */}
                <div className="space-y-6">
                  {/* PASIVO */}
                  <div className="space-y-3">
                    <h4 className="font-bold text-sm text-rose-700 border-b border-rose-100 pb-2 uppercase tracking-wider">
                      PASIVO
                    </h4>
                    <div className="space-y-2">
                      {liabilities.map(r => {
                        const amount = reportCurrency === 'USD' ? r.closingCreditUsd - r.closingDebitUsd : r.closingCreditBs - r.closingDebitBs;
                        return (
                          <div key={r.accountId} className="flex justify-between text-xs py-1 border-b border-slate-50">
                            <span className="font-medium text-slate-700">{r.accountCode} - {r.accountName}</span>
                            <span className="font-bold text-slate-900">{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(amount)}</span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex justify-between font-bold text-xs pt-1 border-t border-rose-200 text-rose-800">
                      <span>TOTAL PASIVO:</span>
                      <span>{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(totalLiabilities)}</span>
                    </div>
                  </div>

                  {/* PATRIMONIO */}
                  <div className="space-y-3">
                    <h4 className="font-bold text-sm text-amber-700 border-b border-amber-100 pb-2 uppercase tracking-wider">
                      PATRIMONIO
                    </h4>
                    <div className="space-y-2">
                      {equity.map(r => {
                        const amount = reportCurrency === 'USD' ? r.closingCreditUsd - r.closingDebitUsd : r.closingCreditBs - r.closingDebitBs;
                        return (
                          <div key={r.accountId} className="flex justify-between text-xs py-1 border-b border-slate-50">
                            <span className="font-medium text-slate-700">{r.accountCode} - {r.accountName}</span>
                            <span className="font-bold text-slate-900">{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(amount)}</span>
                          </div>
                        );
                      })}
                      <div className="flex justify-between text-xs py-1 border-b border-slate-50 bg-amber-50/50 p-1.5 rounded-lg">
                        <span className="font-bold text-amber-900">Resultado del Ejercicio (Ganancia/Pérdida)</span>
                        <span className="font-bold text-amber-900">{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(netIncome)}</span>
                      </div>
                    </div>
                    <div className="flex justify-between font-bold text-xs pt-1 border-t border-amber-200 text-amber-800">
                      <span>TOTAL PATRIMONIO:</span>
                      <span>{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(totalEquity + netIncome)}</span>
                    </div>
                  </div>

                  {/* TOTAL PASIVO + PATRIMONIO */}
                  <div className="flex justify-between font-bold text-sm pt-3 border-t-2 border-slate-900 text-slate-900 bg-slate-50 p-3 rounded-xl">
                    <span>TOTAL PASIVO + PATRIMONIO:</span>
                    <span>{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(totalLiabilities + totalEquity + netIncome)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. ESTADO DE RESULTADOS */}
          {activeReport === 'resultados' && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 space-y-6 max-w-3xl mx-auto">
              <div className="border-b border-slate-100 pb-4 text-center">
                <h3 className="text-xl font-black text-slate-900">Estado de Resultados Integrales</h3>
                <p className="text-xs text-slate-500">Período del 01 al {selectedPeriod} | Moneda: {reportCurrency}</p>
              </div>

              <div className="space-y-4 text-sm">
                {/* INGRESOS */}
                <div>
                  <h4 className="font-bold text-indigo-700 uppercase tracking-wider text-xs border-b border-indigo-100 pb-1 mb-2">
                    INGRESOS OPERACIONALES
                  </h4>
                  {revenues.map(r => {
                    const amount = reportCurrency === 'USD' ? r.closingCreditUsd - r.closingDebitUsd : r.closingCreditBs - r.closingDebitBs;
                    return (
                      <div key={r.accountId} className="flex justify-between py-1 border-b border-slate-50 text-xs">
                        <span className="text-slate-700">{r.accountName}</span>
                        <span className="font-medium">{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(amount)}</span>
                      </div>
                    );
                  })}
                  <div className="flex justify-between font-bold text-indigo-900 pt-2 border-t border-indigo-200">
                    <span>TOTAL INGRESOS:</span>
                    <span>{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(totalRevenues)}</span>
                  </div>
                </div>

                {/* COSTOS Y GASTOS */}
                <div>
                  <h4 className="font-bold text-orange-700 uppercase tracking-wider text-xs border-b border-orange-100 pb-1 mb-2">
                    COSTOS Y GASTOS OPERACIONALES
                  </h4>
                  {expenses.map(r => {
                    const amount = reportCurrency === 'USD' ? r.closingDebitUsd - r.closingCreditUsd : r.closingDebitBs - r.closingCreditBs;
                    return (
                      <div key={r.accountId} className="flex justify-between py-1 border-b border-slate-50 text-xs">
                        <span className="text-slate-700">{r.accountName}</span>
                        <span className="font-medium text-red-600">({reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(amount)})</span>
                      </div>
                    );
                  })}
                  <div className="flex justify-between font-bold text-orange-900 pt-2 border-t border-orange-200">
                    <span>TOTAL COSTOS Y GASTOS:</span>
                    <span className="text-red-600">({reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(totalExpenses)})</span>
                  </div>
                </div>

                {/* UTILIDAD NETA */}
                <div className={`p-4 rounded-xl flex justify-between font-black text-base border ${
                  netIncome >= 0 ? 'bg-emerald-50 text-emerald-900 border-emerald-200' : 'bg-red-50 text-red-900 border-red-200'
                }`}>
                  <span>{netIncome >= 0 ? 'UTILIDAD NETA DEL EJERCICIO:' : 'PÉRDIDA NETADEL EJERCICIO:'}</span>
                  <span>{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(netIncome)}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modales */}
      <AccountModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        onSave={(acc) => {
          if ('id' in acc) {
            updateAccount(acc as Account);
          } else {
            addAccount(acc);
          }
        }}
        initialAccount={editingAccount}
        accounts={state.accounts}
      />

      <JournalEntryModal
        isOpen={isEntryModalOpen}
        onClose={() => setIsEntryModalOpen(false)}
        onSave={(entry) => {
          addJournalEntry(entry);
        }}
        initialEntry={editingEntry}
        accounts={state.accounts}
        exchangeRate={state.exchangeRate.rate}
      />
    </div>
  );
};
