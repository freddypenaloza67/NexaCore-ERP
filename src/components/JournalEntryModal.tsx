import React, { useState, useEffect } from 'react';
import { X, Plus, Trash2, AlertCircle, CheckCircle, Calculator, BookOpen, Save, RotateCcw } from 'lucide-react';
import type { Account, JournalEntry, JournalEntryLine } from '../types';
import { formatMoney, round2 } from '../utils/formatters';

interface JournalEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (entry: Omit<JournalEntry, 'id'>) => void;
  initialEntry?: JournalEntry | null;
  accounts: Account[];
  exchangeRate: number;
}

export const JournalEntryModal: React.FC<JournalEntryModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialEntry,
  accounts,
  exchangeRate
}) => {
  const [date, setDate] = useState('');
  const [concept, setConcept] = useState('');
  const [referenceType, setReferenceType] = useState<'manual' | 'adjustment'>('manual');
  const [lines, setLines] = useState<Omit<JournalEntryLine, 'id'>[]>([]);
  const [showAccountSelector, setShowAccountSelector] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const postableAccounts = accounts.filter(a => a.allowPosting && a.isActive);

  const totals = lines.reduce(
    (acc, line) => ({
      debitUsd: round2(acc.debitUsd + line.debitUsd),
      creditUsd: round2(acc.creditUsd + line.creditUsd),
      debitBs: round2(acc.debitBs + line.debitBs),
      creditBs: round2(acc.creditBs + line.creditBs),
    }),
    { debitUsd: 0, creditUsd: 0, debitBs: 0, creditBs: 0 }
  );

  const isBalanced = totals.debitUsd === totals.creditUsd && totals.debitBs === totals.creditBs;
  const hasLines = lines.length > 0;

  useEffect(() => {
    if (initialEntry) {
      setDate(initialEntry.date.split('T')[0]);
      setConcept(initialEntry.concept);
      setReferenceType(initialEntry.referenceType as 'manual' | 'adjustment');
      setLines(initialEntry.lines.map(l => ({
        accountId: l.accountId,
        accountCode: l.accountCode,
        accountName: l.accountName,
        description: l.description,
        debitUsd: l.debitUsd,
        creditUsd: l.creditUsd,
        debitBs: round2(l.debitUsd * exchangeRate),
        creditBs: round2(l.creditUsd * exchangeRate),
        referenceType: l.referenceType,
        referenceId: l.referenceId
      })));
    } else {
      const today = new Date().toISOString().split('T')[0];
      setDate(today);
      setConcept('');
      setReferenceType('manual');
      setLines([
        { accountId: '', debitUsd: 0, creditUsd: 0, debitBs: 0, creditBs: 0 },
        { accountId: '', debitUsd: 0, creditUsd: 0, debitBs: 0, creditBs: 0 }
      ]);
    }
    setError(null);
    setShowAccountSelector(null);
  }, [initialEntry, isOpen, exchangeRate]);

  const addLine = () => {
    setLines(prev => [...prev, { accountId: '', debitUsd: 0, creditUsd: 0, debitBs: 0, creditBs: 0 }]);
  };

  const removeLine = (index: number) => {
    if (lines.length <= 2) return;
    setLines(prev => prev.filter((_, i) => i !== index));
  };

  const updateLine = (index: number, field: keyof Omit<JournalEntryLine, 'id'>, value: string) => {
    setLines(prev => {
      const newLines = [...prev];
      const line = { ...newLines[index] };

      if (field === 'accountId') {
        const account = accounts.find(a => a.id === value);
        if (account) {
          line.accountId = value;
          line.accountCode = account.code;
          line.accountName = account.name;
        } else {
          line.accountId = '';
          line.accountCode = undefined;
          line.accountName = undefined;
        }
      } else if (field === 'debitUsd') {
        const num = parseFloat(value) || 0;
        line.debitUsd = round2(num);
        line.creditUsd = 0;
        line.debitBs = round2(num * exchangeRate);
        line.creditBs = 0;
      } else if (field === 'creditUsd') {
        const num = parseFloat(value) || 0;
        line.creditUsd = round2(num);
        line.debitUsd = 0;
        line.creditBs = round2(num * exchangeRate);
        line.debitBs = 0;
      } else {
        (line as Record<string, unknown>)[field] = value;
      }

      newLines[index] = line;
      return newLines;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!date) {
      setError('La fecha es obligatoria');
      return;
    }
    if (!concept.trim()) {
      setError('El concepto es obligatorio');
      return;
    }
    if (!hasLines) {
      setError('Debe agregar al menos una línea');
      return;
    }

    const incompleteLines = lines.filter(l => !l.accountId);
    if (incompleteLines.length > 0) {
      setError('Todas las líneas deben tener una cuenta seleccionada');
      return;
    }

    const hasDebit = lines.some(l => l.debitUsd > 0);
    const hasCredit = lines.some(l => l.creditUsd > 0);
    if (!hasDebit || !hasCredit) {
      setError('El asiento debe tener al menos un Débito y un Crédito');
      return;
    }

    if (!isBalanced) {
      setError(`El asiento no cuadra: Débito $${formatMoney(totals.debitUsd)} vs Crédito $${formatMoney(totals.creditUsd)}`);
      return;
    }

    const period = date.slice(0, 7);

    onSave({
      date,
      period,
      number: '',
      concept: concept.trim(),
      referenceType,
      lines: lines.map(l => ({
        ...l,
        id: `jel-${Date.now()}-${Math.random()}`,
        debitBs: round2(l.debitUsd * exchangeRate),
        creditBs: round2(l.creditUsd * exchangeRate)
      })),
      totalDebitUsd: totals.debitUsd,
      totalCreditUsd: totals.creditUsd,
      totalDebitBs: totals.debitBs,
      totalCreditBs: totals.creditBs,
      isPosted: false,
      createdAt: new Date().toISOString(),
      createdBy: 'Usuario'
    });
    onClose();
  };

  const duplicateLine = (index: number) => {
    setLines(prev => {
      const newLines = [...prev];
      const line = { ...prev[index], accountId: '', debitUsd: 0, creditUsd: 0, debitBs: 0, creditBs: 0 };
      newLines.splice(index + 1, 0, line);
      return newLines;
    });
  };

  if (!isOpen) return null;

  const getAccountDisplay = (accountId: string) => {
    if (!accountId) return '— Seleccionar Cuenta —';
    const acc = accounts.find(a => a.id === accountId);
    return acc ? `${acc.code} - ${acc.name}` : 'Cuenta no encontrada';
  };

  return (
    <div className="fixed inset-0 bg-black/45 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="erp-modal w-full max-w-5xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="erp-modal-header px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BookOpen size={20} className="text-[var(--erp-tomato-500)]" />
            <h2 className="font-bold text-base">
              {initialEntry ? 'Editar Asiento Contable' : 'Nuevo Asiento Manual'}
            </h2>
            <span className="text-xs font-semibold text-[#C8DFD1]">
              · {initialEntry?.isPosted ? 'Contabilizado' : 'Borrador'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/75 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-4 border-b border-[var(--erp-border)] bg-[var(--erp-bg-surface-alt)] grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1">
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
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1">
                Tipo
              </label>
              <select
                value={referenceType}
                onChange={(e) => setReferenceType(e.target.value as 'manual' | 'adjustment')}
                className="erp-select text-sm"
              >
                <option value="manual">Manual</option>
                <option value="adjustment">Ajuste</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1">
                Concepto / Glosa *
              </label>
              <input
                type="text"
                required
                placeholder="Ej: Ajuste por depreciación mensual, Provisión gastos, etc."
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
                className="erp-input text-sm"
              />
            </div>
          </div>

          <div className="flex-1 overflow-auto p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-[var(--erp-fir-text)] flex items-center gap-2">
                <Calculator size={14} />
                Líneas del Asiento (Mínimo 2 líneas: 1 Débito + 1 Crédito)
              </h3>
              <button
                type="button"
                onClick={addLine}
                disabled={initialEntry?.isPosted}
                className="erp-btn-primary py-1.5 px-3"
              >
                <Plus size={14} />
                Agregar Línea
              </button>
            </div>

            <div className="grid grid-cols-[minmax(210px,1.2fr)_1fr_92px_92px_96px_96px_64px] gap-2 px-2 py-2 bg-[var(--erp-bg-surface-alt)] border border-[var(--erp-border)] rounded-lg text-[11px] font-bold text-[var(--erp-text-secondary)] sticky top-0 z-10">
              <span>Cuenta</span>
              <span>Descripción</span>
              <span className="text-right pr-1">Débito $</span>
              <span className="text-right pr-1">Crédito $</span>
              <span className="text-right pr-1">Débito Bs</span>
              <span className="text-right pr-1">Crédito Bs</span>
              <span className="text-center">Acc.</span>
            </div>

            <div className="divide-y divide-[var(--erp-border)] mt-1">
              {lines.map((line, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[minmax(210px,1.2fr)_1fr_92px_92px_96px_96px_64px] gap-2 items-center py-2 px-2"
                >
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowAccountSelector(showAccountSelector === index ? null : index)}
                      disabled={initialEntry?.isPosted}
                      className={`w-full text-left px-2.5 py-2 border rounded-lg text-xs font-medium truncate transition-colors cursor-pointer ${
                        line.accountId
                          ? 'bg-[var(--erp-bg-surface)] border-[var(--erp-border-strong)] text-[var(--erp-text-primary)]'
                          : 'bg-[var(--erp-bg-surface-alt)] border-[var(--erp-border)] text-[var(--erp-text-muted)]'
                      }`}
                    >
                      {getAccountDisplay(line.accountId)}
                    </button>
                    {showAccountSelector === index && (
                      <div className="absolute z-20 w-80 mt-1 bg-[var(--erp-bg-surface)] border border-[var(--erp-border-strong)] rounded-xl shadow-lg max-h-60 overflow-auto">
                        {postableAccounts.map(acc => (
                          <button
                            key={acc.id}
                            type="button"
                            onClick={() => {
                              updateLine(index, 'accountId', acc.id);
                              setShowAccountSelector(null);
                            }}
                            className="w-full px-3 py-2 text-left text-xs hover:bg-[var(--erp-bg-hover)] transition-colors flex items-center gap-2 cursor-pointer"
                          >
                            <span className="font-mono font-bold text-[var(--erp-text-secondary)] w-20 shrink-0">{acc.code}</span>
                            <span className="font-medium flex-1 truncate text-[var(--erp-text-primary)]">{acc.name}</span>
                            <span className={`font-bold text-[10px] ${acc.nature === 'deudora' ? 'text-[var(--erp-fir-text)]' : 'text-[var(--erp-tomato-600)]'}`}>
                              {acc.nature === 'deudora' ? 'D' : 'C'}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <input
                    type="text"
                    value={line.description || ''}
                    onChange={(e) => updateLine(index, 'description', e.target.value)}
                    placeholder="Descripción línea"
                    disabled={initialEntry?.isPosted}
                    className="erp-input py-1.5 text-xs disabled:opacity-50"
                  />

                  <input
                    type="number"
                    step="0.01"
                    value={line.debitUsd > 0 ? line.debitUsd : ''}
                    onChange={(e) => updateLine(index, 'debitUsd', e.target.value)}
                    placeholder="0.00"
                    disabled={initialEntry?.isPosted || line.creditUsd > 0}
                    className="erp-input py-1.5 text-xs font-mono font-bold text-right text-[var(--erp-fir-text)] disabled:opacity-50"
                  />

                  <input
                    type="number"
                    step="0.01"
                    value={line.creditUsd > 0 ? line.creditUsd : ''}
                    onChange={(e) => updateLine(index, 'creditUsd', e.target.value)}
                    placeholder="0.00"
                    disabled={initialEntry?.isPosted || line.debitUsd > 0}
                    className="erp-input py-1.5 text-xs font-mono font-bold text-right text-[var(--erp-tomato-600)] disabled:opacity-50"
                  />

                  <input
                    type="text"
                    value={formatMoney(round2(line.debitUsd * exchangeRate))}
                    readOnly
                    className="w-full px-2 py-1.5 border border-[var(--erp-border)] rounded-lg text-xs font-mono font-bold text-right text-[var(--erp-fir-text)] bg-[var(--erp-bg-surface-alt)]"
                  />

                  <input
                    type="text"
                    value={formatMoney(round2(line.creditUsd * exchangeRate))}
                    readOnly
                    className="w-full px-2 py-1.5 border border-[var(--erp-border)] rounded-lg text-xs font-mono font-bold text-right text-[var(--erp-tomato-600)] bg-[var(--erp-bg-surface-alt)]"
                  />

                  <div className="flex items-center justify-center gap-1">
                    <button
                      type="button"
                      onClick={() => duplicateLine(index)}
                      disabled={initialEntry?.isPosted}
                      className="p-1.5 text-[var(--erp-text-muted)] hover:text-[var(--erp-fir-text)] hover:bg-[var(--erp-fir-100)] rounded transition-colors disabled:opacity-50 cursor-pointer"
                      title="Duplicar línea"
                    >
                      <RotateCcw size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeLine(index)}
                      disabled={initialEntry?.isPosted || lines.length <= 2}
                      className="p-1.5 text-[var(--erp-text-muted)] hover:text-[var(--erp-tomato-600)] hover:bg-[var(--erp-tomato-100)] rounded transition-colors disabled:opacity-50 cursor-pointer"
                      title="Eliminar línea"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-[var(--erp-border)] p-4 bg-[var(--erp-bg-surface-alt)] sticky bottom-0 space-y-3">
            <div className="grid grid-cols-[1fr_92px_92px_96px_96px_64px] gap-2 items-center text-xs font-mono tabular-nums">
              <div className="text-right font-sans font-bold text-[var(--erp-text-secondary)] pr-2">TOTALES:</div>
              <div className="text-right font-bold text-[var(--erp-fir-text)]">{formatMoney(totals.debitUsd)}</div>
              <div className="text-right font-bold text-[var(--erp-tomato-600)]">{formatMoney(totals.creditUsd)}</div>
              <div className="text-right font-bold text-[var(--erp-fir-text)]">{formatMoney(totals.debitBs)}</div>
              <div className="text-right font-bold text-[var(--erp-tomato-600)]">{formatMoney(totals.creditBs)}</div>
              <div className="flex justify-center">
                {isBalanced && hasLines ? (
                  <CheckCircle size={16} className="text-[var(--erp-fir-text)]" />
                ) : (
                  <AlertCircle size={16} className="text-[var(--erp-tomato-600)]" />
                )}
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-[var(--erp-tomato-100)] border border-[var(--erp-tomato-border)] rounded-xl text-[var(--erp-tomato-700)] text-xs font-semibold">
                <AlertCircle size={15} />
                <span>{error}</span>
              </div>
            )}

            {isBalanced && hasLines && !error && (
              <div className="flex items-center gap-2 p-2.5 bg-[var(--erp-fir-100)] border border-[var(--erp-fir-border)] rounded-xl text-[var(--erp-fir-text)] text-xs font-semibold">
                <CheckCircle size={15} />
                <span>Asiento cuadrado — Listo para guardar</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              <button type="button" onClick={onClose} className="erp-btn-secondary">
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!isBalanced || !hasLines || initialEntry?.isPosted}
                className="erp-btn-primary"
              >
                <Save size={14} />
                {initialEntry ? 'Actualizar Asiento' : 'Crear Asiento'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
