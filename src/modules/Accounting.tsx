import React, { useState, useMemo } from 'react';
import {
  BookOpen, Plus, Search, Filter, FileText, ChevronRight, ChevronDown,
  CheckCircle, AlertCircle, Edit2, Trash2, Calendar, PieChart, Layers, X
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

  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [selectedAccountForMayor, setSelectedAccountForMayor] = useState<string>(state.accounts[0]?.id || '');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  const toggleExpand = (id: string) => {
    setExpandedAccounts(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // ========== TAB 1: PLAN DE CUENTAS ==========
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
    const isConfirming = confirmDeleteId === account.id;

    return (
      <div key={account.id} className="select-none">
        <div
          className={`flex items-center justify-between py-2.5 px-3 rounded-xl hover:bg-[var(--erp-bg-hover)]/50 transition-colors border-b border-[var(--erp-border)]/60 ${
            account.level === 1
              ? 'bg-[var(--erp-bg-surface-alt)] font-bold text-[var(--erp-text-primary)]'
              : account.level === 2
              ? 'font-semibold text-[var(--erp-text-primary)] pl-6'
              : account.level === 3
              ? 'text-[var(--erp-text-primary)] pl-10'
              : 'text-[var(--erp-text-secondary)] pl-14'
          }`}
        >
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggleExpand(account.id)}
                className="p-1 hover:bg-[var(--erp-bg-hover)] rounded-md text-[var(--erp-text-secondary)] transition-colors cursor-pointer"
              >
                {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              </button>
            ) : (
              <span className="w-6 shrink-0" />
            )}

            <span className="font-mono text-xs font-bold px-2 py-0.5 bg-[var(--erp-bg-surface-alt)] border border-[var(--erp-border)] rounded text-[var(--erp-text-secondary)] shrink-0">
              {account.code}
            </span>

            <span className="truncate text-sm">{account.name}</span>

            {account.allowPosting && (
              <span className="text-[11px] font-bold text-[var(--erp-fir-text)] shrink-0">
                · Movimiento
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span
              className={`hidden sm:inline text-xs font-semibold ${
                account.nature === 'deudora' ? 'text-[var(--erp-fir-text)]' : 'text-[var(--erp-tomato-600)]'
              }`}
            >
              {account.nature === 'deudora' ? 'Deudora' : 'Acreedora'}
            </span>
            <span className="hidden md:inline text-xs text-[var(--erp-text-muted)] capitalize">
              · {account.type}
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setEditingAccount(account);
                  setIsAccountModalOpen(true);
                }}
                className="p-1.5 text-[var(--erp-text-muted)] hover:text-[var(--erp-fir-text)] hover:bg-[var(--erp-fir-100)] rounded-lg transition-colors cursor-pointer"
                title="Editar"
              >
                <Edit2 size={14} />
              </button>

              {isConfirming ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        deleteAccount(account.id);
                        showFeedback('success', `Cuenta ${account.code} eliminada`);
                      } catch (err: unknown) {
                        const message = err instanceof Error ? err.message : 'No se pudo eliminar la cuenta';
                        showFeedback('error', message);
                      } finally {
                        setConfirmDeleteId(null);
                      }
                    }}
                    className="px-2 py-1 text-[11px] font-bold bg-[var(--erp-tomato-600)] text-white rounded-md cursor-pointer"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="p-1 text-[var(--erp-text-muted)] hover:text-[var(--erp-text-primary)] cursor-pointer"
                    title="Cancelar"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(account.id)}
                  className="p-1.5 text-[var(--erp-text-muted)] hover:text-[var(--erp-tomato-600)] hover:bg-[var(--erp-tomato-100)] rounded-lg transition-colors cursor-pointer"
                  title="Eliminar"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        {hasChildren && isExpanded && (
          <div className="ml-3 pl-2 border-l border-[var(--erp-border)] space-y-0.5 mt-0.5">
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
  const mayorRows = useMemo(() => {
    if (!mayorAccount) return [];
    let runningUsd = 0;
    let runningBs = 0;
    return state.journalEntries
      .filter(
        e =>
          e.period === selectedPeriod &&
          e.isPosted &&
          e.lines.some(l => l.accountId === selectedAccountForMayor)
      )
      .map(entry => {
        const line = entry.lines.find(l => l.accountId === selectedAccountForMayor)!;
        if (mayorAccount.nature === 'deudora') {
          runningUsd += line.debitUsd - line.creditUsd;
          runningBs += line.debitBs - line.creditBs;
        } else {
          runningUsd += line.creditUsd - line.debitUsd;
          runningBs += line.creditBs - line.debitBs;
        }
        return {
          entry,
          line,
          balanceUsd: runningUsd,
          balanceBs: runningBs
        };
      });
  }, [mayorAccount, state.journalEntries, selectedPeriod, selectedAccountForMayor]);

  // ========== TAB 4: ESTADOS FINANCIEROS ==========
  const trialBalanceData = getTrialBalance(selectedPeriod, reportCurrency);
  const totalTrialDebit = trialBalanceData.reduce((sum, row) => sum + (reportCurrency === 'USD' ? row.closingDebitUsd : row.closingDebitBs), 0);
  const totalTrialCredit = trialBalanceData.reduce((sum, row) => sum + (reportCurrency === 'USD' ? row.closingCreditUsd : row.closingCreditBs), 0);
  const isTrialBalanced = Math.abs(totalTrialDebit - totalTrialCredit) < 0.01;

  const assets = trialBalanceData.filter(r => r.accountType === 'activo');
  const liabilities = trialBalanceData.filter(r => r.accountType === 'pasivo');
  const equity = trialBalanceData.filter(r => r.accountType === 'patrimonio');

  const totalAssets = assets.reduce((sum, r) => sum + (reportCurrency === 'USD' ? r.closingDebitUsd - r.closingCreditUsd : r.closingDebitBs - r.closingCreditBs), 0);
  const totalLiabilities = liabilities.reduce((sum, r) => sum + (reportCurrency === 'USD' ? r.closingCreditUsd - r.closingDebitUsd : r.closingCreditBs - r.closingDebitBs), 0);
  const totalEquity = equity.reduce((sum, r) => sum + (reportCurrency === 'USD' ? r.closingCreditUsd - r.closingDebitUsd : r.closingCreditBs - r.closingDebitBs), 0);

  const revenues = trialBalanceData.filter(r => r.accountType === 'ingreso');
  const expenses = trialBalanceData.filter(r => r.accountType === 'gasto' || r.accountType === 'costo');

  const totalRevenues = revenues.reduce((sum, r) => sum + (reportCurrency === 'USD' ? r.closingCreditUsd - r.closingDebitUsd : r.closingCreditBs - r.closingDebitBs), 0);
  const totalExpenses = expenses.reduce((sum, r) => sum + (reportCurrency === 'USD' ? r.closingDebitUsd - r.closingCreditUsd : r.closingDebitBs - r.closingCreditBs), 0);
  const netIncome = totalRevenues - totalExpenses;

  const currentPeriodObj = state.periods.find(p => p.period === selectedPeriod);

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--erp-border)] pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--erp-text-primary)] tracking-tight">
            Módulo Contable VEN-NIF
          </h1>
          <p className="text-[var(--erp-text-secondary)] text-sm mt-1">
            Plan de Cuentas, Libro Diario, Libro Mayor y Estados Financieros Multimoneda (USD / Bs).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 text-xs px-3 py-2 bg-[var(--erp-bg-surface)] border border-[var(--erp-border)] rounded-xl">
            <Calendar size={14} className="text-[var(--erp-fir-text)]" />
            <span className="font-mono font-bold text-[var(--erp-text-primary)]">{selectedPeriod}</span>
            <span aria-hidden="true" className="text-[var(--erp-text-muted)]">·</span>
            <span className={`font-bold ${currentPeriodObj?.status === 'closed' ? 'text-[var(--erp-fir-text)]' : 'text-[var(--erp-tomato-600)]'}`}>
              {currentPeriodObj?.status === 'closed' ? 'Cerrado' : 'Abierto'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingAccount(null);
              setIsAccountModalOpen(true);
            }}
            className="erp-btn-secondary"
          >
            <Plus size={15} />
            Nueva Cuenta
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingEntry(null);
              setIsEntryModalOpen(true);
            }}
            className="erp-btn-primary"
          >
            <Plus size={15} />
            Nuevo Asiento Manual
          </button>
          <button
            type="button"
            onClick={() => {
              if (!currentPeriodObj || currentPeriodObj.status === 'closed') {
                showFeedback('error', 'No se puede cerrar un período ya cerrado o inexistente');
                return;
              }
              const result = closePeriodWithCarryForward(selectedPeriod);
              showFeedback(result.success ? 'success' : 'error', result.message);
            }}
            className="erp-btn-accent"
          >
            <Calendar size={15} />
            Cerrar Ejercicio
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border text-xs font-semibold ${
            feedback.type === 'success'
              ? 'bg-[var(--erp-fir-100)] border-[var(--erp-fir-border)] text-[var(--erp-fir-text)]'
              : 'bg-[var(--erp-tomato-100)] border-[var(--erp-tomato-border)] text-[var(--erp-tomato-700)]'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
            <span>{feedback.text}</span>
          </div>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer opacity-75 hover:opacity-100">
            <X size={15} />
          </button>
        </div>
      )}

      {/* Tabs Principales */}
      <div className="flex items-center gap-1 border-b border-[var(--erp-border)] overflow-x-auto pb-px">
        <button
          type="button"
          onClick={() => setActiveTab('plan')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'plan'
              ? 'border-[var(--erp-tomato-600)] text-[var(--erp-fir-text)] bg-[var(--erp-bg-surface)] rounded-t-xl'
              : 'border-transparent text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
          }`}
        >
          <Layers size={15} />
          Plan de Cuentas ({state.accounts.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('diario')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'diario'
              ? 'border-[var(--erp-tomato-600)] text-[var(--erp-fir-text)] bg-[var(--erp-bg-surface)] rounded-t-xl'
              : 'border-transparent text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
          }`}
        >
          <BookOpen size={15} />
          Libro Diario ({state.journalEntries.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('mayor')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'mayor'
              ? 'border-[var(--erp-tomato-600)] text-[var(--erp-fir-text)] bg-[var(--erp-bg-surface)] rounded-t-xl'
              : 'border-transparent text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
          }`}
        >
          <FileText size={15} />
          Libro Mayor
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('reportes')}
          className={`px-4 py-3 text-xs font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'reportes'
              ? 'border-[var(--erp-tomato-600)] text-[var(--erp-fir-text)] bg-[var(--erp-bg-surface)] rounded-t-xl'
              : 'border-transparent text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
          }`}
        >
          <PieChart size={15} />
          Estados Financieros
        </button>
      </div>

      {/* Selector de Período Global */}
      {activeTab !== 'plan' && (
        <div className="erp-card p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Calendar size={17} className="text-[var(--erp-fir-text)]" />
            <span className="text-xs font-bold text-[var(--erp-text-secondary)]">Período Contable:</span>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="erp-select w-auto font-bold text-xs py-2 cursor-pointer"
            >
              {state.periods.map(p => (
                <option key={p.id} value={p.period}>
                  {p.name} ({p.status === 'open' ? 'Abierto' : 'Cerrado'})
                </option>
              ))}
            </select>
          </div>

          {activeTab === 'reportes' && (
            <div className="flex items-center gap-1 bg-[var(--erp-bg-surface-alt)] border border-[var(--erp-border)] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setReportCurrency('USD')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  reportCurrency === 'USD'
                    ? 'bg-[var(--erp-fir-800)] text-[var(--erp-fir-on-dark)]'
                    : 'text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
                }`}
              >
                USD ($)
              </button>
              <button
                type="button"
                onClick={() => setReportCurrency('BS')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  reportCurrency === 'BS'
                    ? 'bg-[var(--erp-fir-800)] text-[var(--erp-fir-on-dark)]'
                    : 'text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
                }`}
              >
                Bs.
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 1: PLAN DE CUENTAS */}
      {activeTab === 'plan' && (
        <div className="space-y-4">
          <div className="erp-card p-4 flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-3 text-[var(--erp-text-muted)]" />
              <input
                type="text"
                placeholder="Buscar por código o nombre de cuenta..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="erp-input pl-10 text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter size={15} className="text-[var(--erp-text-muted)]" />
              <select
                value={selectedTypeFilter}
                onChange={(e) => setSelectedTypeFilter(e.target.value)}
                className="erp-select w-auto text-xs font-bold cursor-pointer"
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

          <div className="erp-card p-4 space-y-1">
            {getChildAccounts(null).map(renderAccountNode)}

            {filteredAccounts.length === 0 && (
              <div className="text-center py-12 text-[var(--erp-text-muted)]">
                <Layers size={36} className="mx-auto mb-2 opacity-60" />
                <p className="text-sm font-medium">No se encontraron cuentas contables</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LIBRO DIARIO */}
      {activeTab === 'diario' && (
        <div className="erp-card divide-y divide-[var(--erp-border)]">
          {periodEntries.map((entry) => (
            <div key={entry.id} className="p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="font-mono font-bold px-2.5 py-1 bg-[var(--erp-fir-900)] text-[#FFFDF8] rounded-lg">
                    {entry.number || entry.id}
                  </span>
                  <span className="font-mono font-semibold text-[var(--erp-text-secondary)]">
                    {new Date(entry.date).toLocaleDateString('es-VE')}
                  </span>
                  <span aria-hidden="true" className="text-[var(--erp-text-muted)]">·</span>
                  <span className="font-semibold capitalize text-[var(--erp-text-secondary)]">
                    {entry.referenceType}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-bold ${
                      entry.isPosted ? 'text-[var(--erp-fir-text)]' : 'text-[var(--erp-tomato-600)]'
                    }`}
                  >
                    {entry.isPosted ? 'Contabilizado' : 'Borrador'}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      if (entry.isPosted) {
                        unpostJournalEntry(entry.id);
                      } else {
                        postJournalEntry(entry.id);
                      }
                    }}
                    className="erp-btn-secondary py-1.5 px-3"
                  >
                    {entry.isPosted ? 'Descontabilizar' : 'Contabilizar'}
                  </button>
                </div>
              </div>

              <p className="text-sm font-bold text-[var(--erp-text-primary)] mb-3">{entry.concept}</p>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[var(--erp-bg-surface-alt)] text-[var(--erp-text-secondary)] font-bold border-y border-[var(--erp-border)]">
                      <th className="py-2 px-3">Código</th>
                      <th className="py-2 px-3">Cuenta</th>
                      <th className="py-2 px-3">Descripción</th>
                      <th className="py-2 px-3 text-right">Debe USD</th>
                      <th className="py-2 px-3 text-right">Haber USD</th>
                      <th className="py-2 px-3 text-right">Debe Bs</th>
                      <th className="py-2 px-3 text-right">Haber Bs</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--erp-border)]">
                    {entry.lines.map((line, idx) => (
                      <tr key={idx} className="hover:bg-[var(--erp-bg-hover)]/40">
                        <td className="py-2 px-3 font-mono font-bold text-[var(--erp-text-secondary)]">{line.accountCode}</td>
                        <td className="py-2 px-3 font-medium text-[var(--erp-text-primary)]">{line.accountName}</td>
                        <td className="py-2 px-3 text-[var(--erp-text-secondary)]">{line.description || '—'}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-[var(--erp-fir-text)]">
                          {line.debitUsd > 0 ? `$${formatMoney(line.debitUsd)}` : '—'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-[var(--erp-tomato-600)]">
                          {line.creditUsd > 0 ? `$${formatMoney(line.creditUsd)}` : '—'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[var(--erp-text-secondary)]">
                          {line.debitBs > 0 ? `Bs. ${formatMoney(line.debitBs)}` : '—'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[var(--erp-text-secondary)]">
                          {line.creditBs > 0 ? `Bs. ${formatMoney(line.creditBs)}` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[var(--erp-bg-surface-alt)] font-bold text-[var(--erp-text-primary)] border-t border-[var(--erp-border-strong)] font-mono tabular-nums">
                      <td colSpan={3} className="py-2.5 px-3 text-right font-sans">TOTALES:</td>
                      <td className="py-2.5 px-3 text-right text-[var(--erp-fir-text)]">${formatMoney(entry.totalDebitUsd)}</td>
                      <td className="py-2.5 px-3 text-right text-[var(--erp-tomato-600)]">${formatMoney(entry.totalCreditUsd)}</td>
                      <td className="py-2.5 px-3 text-right">Bs. {formatMoney(entry.totalDebitBs)}</td>
                      <td className="py-2.5 px-3 text-right">Bs. {formatMoney(entry.totalCreditBs)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          ))}

          {periodEntries.length === 0 && (
            <div className="text-center py-12 text-[var(--erp-text-muted)]">
              <BookOpen size={36} className="mx-auto mb-2 opacity-60" />
              <p className="text-sm font-medium">No hay asientos contables registrados en este período</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LIBRO MAYOR */}
      {activeTab === 'mayor' && (
        <div className="space-y-4">
          <div className="erp-card p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <span className="text-xs font-bold text-[var(--erp-text-secondary)] whitespace-nowrap">
              Seleccionar Cuenta Mayor/Auxiliar:
            </span>
            <select
              value={selectedAccountForMayor}
              onChange={(e) => setSelectedAccountForMayor(e.target.value)}
              className="erp-select flex-1 font-bold text-xs cursor-pointer"
            >
              {state.accounts.map(acc => (
                <option key={acc.id} value={acc.id}>
                  {acc.code} - {acc.name} ({acc.type.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          {mayorAccount && (
            <div className="erp-card p-6 space-y-4">
              <div className="border-b border-[var(--erp-border)] pb-4">
                <h3 className="text-lg font-extrabold text-[var(--erp-text-primary)]">
                  <span className="font-mono">{mayorAccount.code}</span> - {mayorAccount.name}
                </h3>
                <p className="text-xs text-[var(--erp-text-secondary)] mt-0.5">
                  Tipo: <strong className="capitalize">{mayorAccount.type}</strong> · Naturaleza: <strong className="capitalize">{mayorAccount.nature}</strong>
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[var(--erp-bg-surface-alt)] text-[var(--erp-text-secondary)] font-bold border-y border-[var(--erp-border)]">
                      <th className="py-2.5 px-3">Fecha</th>
                      <th className="py-2.5 px-3">N° Asiento</th>
                      <th className="py-2.5 px-3">Concepto</th>
                      <th className="py-2.5 px-3 text-right">Debe ($)</th>
                      <th className="py-2.5 px-3 text-right">Haber ($)</th>
                      <th className="py-2.5 px-3 text-right">Saldo ($)</th>
                      <th className="py-2.5 px-3 text-right">Saldo (Bs)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--erp-border)]">
                    {mayorRows.map(({ entry, line, balanceUsd, balanceBs }) => (
                      <tr key={entry.id} className="hover:bg-[var(--erp-bg-hover)]/45">
                        <td className="py-2.5 px-3 font-mono text-[var(--erp-text-secondary)]">
                          {new Date(entry.date).toLocaleDateString('es-VE')}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-[var(--erp-text-primary)]">{entry.number}</td>
                        <td className="py-2.5 px-3 text-[var(--erp-text-primary)]">{line.description || entry.concept}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-[var(--erp-fir-text)]">
                          {line.debitUsd > 0 ? `$${formatMoney(line.debitUsd)}` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-[var(--erp-tomato-600)]">
                          {line.creditUsd > 0 ? `$${formatMoney(line.creditUsd)}` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-[var(--erp-text-primary)]">
                          ${formatMoney(balanceUsd)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-[var(--erp-text-secondary)]">
                          Bs. {formatMoney(balanceBs)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {mayorRows.length === 0 && (
                <div className="text-center py-8 text-[var(--erp-text-muted)]">
                  <FileText size={30} className="mx-auto mb-2 opacity-60" />
                  <p className="text-sm">No hay movimientos contabilizados para esta cuenta en el período</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ESTADOS FINANCIEROS */}
      {activeTab === 'reportes' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2 border-b border-[var(--erp-border)] pb-3">
            <button
              type="button"
              onClick={() => setActiveReport('comprobacion')}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                activeReport === 'comprobacion'
                  ? 'bg-[var(--erp-fir-800)] text-[var(--erp-fir-on-dark)]'
                  : 'bg-[var(--erp-bg-surface)] border border-[var(--erp-border)] text-[var(--erp-text-secondary)] hover:bg-[var(--erp-bg-hover)]'
              }`}
            >
              Balance de Comprobación
            </button>
            <button
              type="button"
              onClick={() => setActiveReport('balance')}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                activeReport === 'balance'
                  ? 'bg-[var(--erp-fir-800)] text-[var(--erp-fir-on-dark)]'
                  : 'bg-[var(--erp-bg-surface)] border border-[var(--erp-border)] text-[var(--erp-text-secondary)] hover:bg-[var(--erp-bg-hover)]'
              }`}
            >
              Balance General (Estado de Situación)
            </button>
            <button
              type="button"
              onClick={() => setActiveReport('resultados')}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                activeReport === 'resultados'
                  ? 'bg-[var(--erp-fir-800)] text-[var(--erp-fir-on-dark)]'
                  : 'bg-[var(--erp-bg-surface)] border border-[var(--erp-border)] text-[var(--erp-text-secondary)] hover:bg-[var(--erp-bg-hover)]'
              }`}
            >
              Estado de Resultados (Ganancias y Pérdidas)
            </button>
          </div>

          {/* 1. BALANCE DE COMPROBACIÓN */}
          {activeReport === 'comprobacion' && (
            <div className="erp-card p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--erp-border)] pb-4">
                <div>
                  <h3 className="text-lg font-extrabold text-[var(--erp-text-primary)]">Balance de Comprobación de Saldos</h3>
                  <p className="text-xs text-[var(--erp-text-secondary)]">Período: {selectedPeriod} · Moneda: {reportCurrency}</p>
                </div>

                <div
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                    isTrialBalanced
                      ? 'bg-[var(--erp-fir-100)] text-[var(--erp-fir-text)] border-[var(--erp-fir-border)]'
                      : 'bg-[var(--erp-tomato-100)] text-[var(--erp-tomato-700)] border-[var(--erp-tomato-border)]'
                  }`}
                >
                  {isTrialBalanced ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
                  <span>{isTrialBalanced ? 'Balance cuadrado' : 'Balance descuadrado'}</span>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[var(--erp-bg-surface-alt)] text-[var(--erp-text-secondary)] font-bold border-y border-[var(--erp-border)]">
                      <th className="py-2.5 px-3">Código</th>
                      <th className="py-2.5 px-3">Cuenta</th>
                      <th className="py-2.5 px-3 text-right">Saldos Deudores</th>
                      <th className="py-2.5 px-3 text-right">Saldos Acreedores</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--erp-border)]">
                    {trialBalanceData.map(row => {
                      const debit = reportCurrency === 'USD' ? row.closingDebitUsd : row.closingDebitBs;
                      const credit = reportCurrency === 'USD' ? row.closingCreditUsd : row.closingCreditBs;
                      return (
                        <tr key={row.accountId} className="hover:bg-[var(--erp-bg-hover)]/45">
                          <td className="py-2.5 px-3 font-mono font-bold text-[var(--erp-text-secondary)]">{row.accountCode}</td>
                          <td className="py-2.5 px-3 font-medium text-[var(--erp-text-primary)]">{row.accountName}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-[var(--erp-fir-text)]">
                            {debit > 0 ? `${reportCurrency === 'USD' ? '$' : 'Bs.'} ${formatMoney(debit)}` : '—'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-[var(--erp-tomato-600)]">
                            {credit > 0 ? `${reportCurrency === 'USD' ? '$' : 'Bs.'} ${formatMoney(credit)}` : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="bg-[var(--erp-bg-surface-alt)] font-bold text-[var(--erp-text-primary)] border-t-2 border-[var(--erp-border-strong)] font-mono tabular-nums">
                      <td colSpan={2} className="py-3 px-3 font-sans text-right">TOTALES BALANZA:</td>
                      <td className="py-3 px-3 text-right text-[var(--erp-fir-text)] text-sm">
                        {reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(totalTrialDebit)}
                      </td>
                      <td className="py-3 px-3 text-right text-[var(--erp-tomato-600)] text-sm">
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
            <div className="erp-card p-6 space-y-6">
              <div className="border-b border-[var(--erp-border)] pb-4">
                <h3 className="text-lg font-extrabold text-[var(--erp-text-primary)]">Estado de Situación Financiera (Balance General)</h3>
                <p className="text-xs text-[var(--erp-text-secondary)]">Al cierre de {selectedPeriod} · Moneda: {reportCurrency}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* ACTIVO */}
                <div className="space-y-3">
                  <h4 className="font-bold text-sm text-[var(--erp-fir-text)] border-b border-[var(--erp-fir-border)] pb-2">
                    ACTIVO
                  </h4>
                  <div className="space-y-2">
                    {assets.map(r => {
                      const amount = reportCurrency === 'USD' ? r.closingDebitUsd - r.closingCreditUsd : r.closingDebitBs - r.closingCreditBs;
                      return (
                        <div key={r.accountId} className="flex justify-between text-xs py-1 border-b border-[var(--erp-border)]/60">
                          <span className="font-medium text-[var(--erp-text-secondary)]">{r.accountCode} - {r.accountName}</span>
                          <span className="font-bold font-mono tabular-nums text-[var(--erp-text-primary)]">{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(amount)}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-between font-bold text-sm pt-2 border-t-2 border-[var(--erp-fir-800)] text-[var(--erp-fir-text)] font-mono tabular-nums">
                    <span className="font-sans">TOTAL ACTIVO:</span>
                    <span>{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(totalAssets)}</span>
                  </div>
                </div>

                {/* PASIVO Y PATRIMONIO */}
                <div className="space-y-6">
                  <div className="space-y-3">
                    <h4 className="font-bold text-sm text-[var(--erp-tomato-600)] border-b border-[var(--erp-tomato-border)] pb-2">
                      PASIVO
                    </h4>
                    <div className="space-y-2">
                      {liabilities.map(r => {
                        const amount = reportCurrency === 'USD' ? r.closingCreditUsd - r.closingDebitUsd : r.closingCreditBs - r.closingDebitBs;
                        return (
                          <div key={r.accountId} className="flex justify-between text-xs py-1 border-b border-[var(--erp-border)]/60">
                            <span className="font-medium text-[var(--erp-text-secondary)]">{r.accountCode} - {r.accountName}</span>
                            <span className="font-bold font-mono tabular-nums text-[var(--erp-text-primary)]">{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(amount)}</span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex justify-between font-bold text-xs pt-1 border-t border-[var(--erp-tomato-border)] text-[var(--erp-tomato-600)] font-mono tabular-nums">
                      <span className="font-sans">TOTAL PASIVO:</span>
                      <span>{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(totalLiabilities)}</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-bold text-sm text-[var(--erp-text-primary)] border-b border-[var(--erp-border)] pb-2">
                      PATRIMONIO
                    </h4>
                    <div className="space-y-2">
                      {equity.map(r => {
                        const amount = reportCurrency === 'USD' ? r.closingCreditUsd - r.closingDebitUsd : r.closingCreditBs - r.closingDebitBs;
                        return (
                          <div key={r.accountId} className="flex justify-between text-xs py-1 border-b border-[var(--erp-border)]/60">
                            <span className="font-medium text-[var(--erp-text-secondary)]">{r.accountCode} - {r.accountName}</span>
                            <span className="font-bold font-mono tabular-nums text-[var(--erp-text-primary)]">{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(amount)}</span>
                          </div>
                        );
                      })}
                      <div className="flex justify-between text-xs py-2 bg-[var(--erp-bg-surface-alt)] px-2.5 rounded-lg">
                        <span className="font-bold text-[var(--erp-text-primary)]">Resultado del Ejercicio</span>
                        <span className="font-bold font-mono tabular-nums text-[var(--erp-fir-text)]">{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(netIncome)}</span>
                      </div>
                    </div>
                    <div className="flex justify-between font-bold text-xs pt-1 border-t border-[var(--erp-border)] text-[var(--erp-text-primary)] font-mono tabular-nums">
                      <span className="font-sans">TOTAL PATRIMONIO:</span>
                      <span>{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(totalEquity + netIncome)}</span>
                    </div>
                  </div>

                  <div className="flex justify-between font-bold text-sm pt-3 border-t-2 border-[var(--erp-fir-800)] bg-[var(--erp-bg-surface-alt)] p-3 rounded-xl font-mono tabular-nums">
                    <span className="font-sans">TOTAL PASIVO + PATRIMONIO:</span>
                    <span>{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(totalLiabilities + totalEquity + netIncome)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. ESTADO DE RESULTADOS */}
          {activeReport === 'resultados' && (
            <div className="erp-card p-6 space-y-6 max-w-3xl mx-auto">
              <div className="border-b border-[var(--erp-border)] pb-4 text-center">
                <h3 className="text-xl font-extrabold text-[var(--erp-text-primary)]">Estado de Resultados Integrales</h3>
                <p className="text-xs text-[var(--erp-text-secondary)] mt-0.5">Período {selectedPeriod} · Moneda: {reportCurrency}</p>
              </div>

              <div className="space-y-5 text-sm">
                <div>
                  <h4 className="font-bold text-[var(--erp-fir-text)] text-xs border-b border-[var(--erp-fir-border)] pb-1.5 mb-2">
                    INGRESOS OPERACIONALES
                  </h4>
                  {revenues.map(r => {
                    const amount = reportCurrency === 'USD' ? r.closingCreditUsd - r.closingDebitUsd : r.closingCreditBs - r.closingDebitBs;
                    return (
                      <div key={r.accountId} className="flex justify-between py-1.5 border-b border-[var(--erp-border)]/60 text-xs">
                        <span className="text-[var(--erp-text-secondary)]">{r.accountName}</span>
                        <span className="font-mono tabular-nums font-semibold">{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(amount)}</span>
                      </div>
                    );
                  })}
                  <div className="flex justify-between font-bold text-[var(--erp-fir-text)] pt-2 border-t border-[var(--erp-fir-border)] font-mono tabular-nums">
                    <span className="font-sans">TOTAL INGRESOS:</span>
                    <span>{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(totalRevenues)}</span>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-[var(--erp-tomato-600)] text-xs border-b border-[var(--erp-tomato-border)] pb-1.5 mb-2">
                    COSTOS Y GASTOS OPERACIONALES
                  </h4>
                  {expenses.map(r => {
                    const amount = reportCurrency === 'USD' ? r.closingDebitUsd - r.closingCreditUsd : r.closingDebitBs - r.closingCreditBs;
                    return (
                      <div key={r.accountId} className="flex justify-between py-1.5 border-b border-[var(--erp-border)]/60 text-xs">
                        <span className="text-[var(--erp-text-secondary)]">{r.accountName}</span>
                        <span className="font-mono tabular-nums font-semibold text-[var(--erp-tomato-600)]">({reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(amount)})</span>
                      </div>
                    );
                  })}
                  <div className="flex justify-between font-bold text-[var(--erp-tomato-600)] pt-2 border-t border-[var(--erp-tomato-border)] font-mono tabular-nums">
                    <span className="font-sans">TOTAL COSTOS Y GASTOS:</span>
                    <span>({reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(totalExpenses)})</span>
                  </div>
                </div>

                <div
                  className={`p-4 rounded-xl flex justify-between font-extrabold text-base border font-mono tabular-nums ${
                    netIncome >= 0
                      ? 'bg-[var(--erp-fir-100)] text-[var(--erp-fir-text)] border-[var(--erp-fir-border)]'
                      : 'bg-[var(--erp-tomato-100)] text-[var(--erp-tomato-700)] border-[var(--erp-tomato-border)]'
                  }`}
                >
                  <span className="font-sans">{netIncome >= 0 ? 'UTILIDAD NETA DEL EJERCICIO:' : 'PÉRDIDA NETA DEL EJERCICIO:'}</span>
                  <span>{reportCurrency === 'USD' ? '$' : 'Bs.'} {formatMoney(netIncome)}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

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
