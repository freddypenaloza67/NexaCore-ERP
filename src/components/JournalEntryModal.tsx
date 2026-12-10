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
  const [showAccountSelector, setShowAccountSelector] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Cuentas que permiten contabilizar (nivel 3-4, activas)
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
        debitBs: l.debitBs,
        creditBs: l.creditBs,
        referenceType: l.referenceType,
        referenceId: l.referenceId
      })));
    } else {
      const today = new Date().toISOString().split('T')[0];
      setDate(today);
      setConcept('');
      setReferenceType('manual');
      setLines([{ accountId: '', debitUsd: 0, creditUsd: 0, debitBs: 0, creditBs: 0 }]);
    }
    setError(null);
  }, [initialEntry, isOpen, exchangeRate]);

  // Recalcular Bs cuando cambia USD o tasa de cambio
  useEffect(() => {
    setLines(prev => prev.map(line => ({
      ...line,
      debitBs: round2(line.debitUsd * exchangeRate),
      creditBs: round2(line.creditUsd * exchangeRate)
    })));
  }, [exchangeRate]);

  const addLine = () => {
    setLines(prev => [...prev, { accountId: '', debitUsd: 0, creditUsd: 0, debitBs: 0, creditBs: 0 }]);
  };

  const removeLine = (index: number) => {
    if (lines.length <= 2) return; // Mínimo 2 líneas para asiento válido
    setLines(prev => prev.filter((_, i) => i !== index));
  };

  const updateLine = (index: number, field: keyof Omit<JournalEntryLine, 'id'>, value: any) => {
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
        line.creditUsd = 0; // Solo debe O haber
        line.debitBs = round2(num * exchangeRate);
        line.creditBs = 0;
      } else if (field === 'creditUsd') {
        const num = parseFloat(value) || 0;
        line.creditUsd = round2(num);
        line.debitUsd = 0;
        line.creditBs = round2(num * exchangeRate);
        line.debitBs = 0;
      } else {
        (line as any)[field] = value;
      }

      newLines[index] = line;
      return newLines;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validaciones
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

    // Verificar que todas las líneas tienen cuenta
    const incompleteLines = lines.filter(l => !l.accountId);
    if (incompleteLines.length > 0) {
      setError('Todas las líneas deben tener una cuenta seleccionada');
      return;
    }

    // Verificar que hay al menos un debe y un haber
    const hasDebit = lines.some(l => l.debitUsd > 0);
    const hasCredit = lines.some(l => l.creditUsd > 0);
    if (!hasDebit || !hasCredit) {
      setError('El asiento debe tener al menos un Débito y un Crédito');
      return;
    }

    // Verificar cuadratura
    if (!isBalanced) {
      setError(`El asiento no cuadra: Débito $${formatMoney(totals.debitUsd)} vs Crédito $${formatMoney(totals.creditUsd)}`);
      return;
    }

    const period = date.slice(0, 7); // YYYY-MM

    onSave({
      date,
      period,
      number: '', // Se genera en el contexto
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
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl overflow-hidden border border-slate-100 animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BookOpen size={20} className="text-blue-400" />
            <h2 className="font-bold text-base">
              {initialEntry ? 'Editar Asiento Contable' : 'Nuevo Asiento Manual'}
            </h2>
            <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${
              initialEntry?.isPosted ? 'bg-green-900/50 text-green-300' : 'bg-amber-900/50 text-amber-300'
            }`}>
              {initialEntry?.isPosted ? 'CONTABILIZADO' : 'BORRADOR'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          {/* Header del asiento */}
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Fecha *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-bold text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Tipo
              </label>
              <select
                value={referenceType}
                onChange={(e) => setReferenceType(e.target.value as 'manual' | 'adjustment')}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-medium text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%2216%22%20viewBox%3D%220%200%2016%2016%22%3E%3Cpath%20fill%3D%22%2364748b%22%20d%3D%22M4.646%207.646a.5.5%200%201%20.708-.708L8%209.293l2.646-2.647a.5.5%200%201%20.708.708l-3%203a.5.5%200%201-.708%200l-3-3z%22%2F%3E%3C%2Fsvg%3E')] bg-[right_12px_center] bg-no-repeat pr-10"
              >
                <option value="manual">Manual</option>
                <option value="adjustment">Ajuste</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Concepto / Glosa *
              </label>
              <input
                type="text"
                required
                placeholder="Ej: Ajuste por depreciación mensual, Provisión gastos, etc."
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-slate-900 font-medium text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
              />
            </div>
          </div>

          {/* Líneas del asiento */}
          <div className="flex-1 overflow-auto p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                <Calculator size={14} className="text-blue-600" />
                Líneas del Asiento (Mínimo 2 líneas: 1 Débito + 1 Crédito)
              </h3>
              <button
                type="button"
                onClick={addLine}
                disabled={initialEntry?.isPosted}
                className="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                <Plus size={14} />
                Agregar Línea
              </button>
            </div>

            {/* Encabezados de columnas */}
            <div className="grid grid-cols-[auto_1fr_80px_80px_80px_80px_40px] gap-1 px-2 py-2 bg-slate-100 rounded-lg text-[10px] font-bold text-slate-500 uppercase tracking-wider sticky top-0 z-10">
              <span>Cuenta</span>
              <span>Descripción</span>
              <span className="text-right pr-2">Débito $</span>
              <span className="text-right pr-2">Crédito $</span>
              <span className="text-right pr-2">Débito Bs</span>
              <span className="text-right pr-2">Crédito Bs</span>
              <span></span>
            </div>

            {lines.map((line, index) => (
              <div key={index} className="grid grid-cols-[auto_1fr_80px_80px_80px_80px_40px] gap-1 items-center py-1.5 px-2 border-b border-slate-50 last:border-0 hover:bg-slate-50/50 rounded-lg transition-colors">
                {/* Cuenta */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowAccountSelector(line.accountId)}
                    disabled={initialEntry?.isPosted}
                    className={`w-full min-w-[200px] max-w-[280px] text-left px-2 py-1.5 border rounded-lg text-sm font-medium transition-all ${
                      line.accountId
                        ? 'bg-white border-slate-200 text-slate-900'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                    }`}
                  >
                    {getAccountDisplay(line.accountId)}
                  </button>
                  {showAccountSelector === line.accountId && (
                    <div className="absolute z-20 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-auto">
                      {postableAccounts.map(acc => (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => {
                            updateLine(index, 'accountId', acc.id);
                            setShowAccountSelector(null);
                          }}
                          className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50 transition-colors flex items-center gap-2"
                        >
                          <span className="font-mono font-bold text-xs text-slate-500 w-24">{acc.code}</span>
                          <span className="font-medium flex-1">{acc.name}</span>
                          <span className={`px-1.5 py-0.5 text-[10px] font-bold rounded ${
                            acc.nature === 'deudora' ? 'bg-blue-50 text-blue-700' : 'bg-green-50 text-green-700'
                          }`}>
                            {acc.nature === 'deudora' ? 'D' : 'C'}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Descripción */}
                <input
                  type="text"
                  value={line.description || ''}
                  onChange={(e) => updateLine(index, 'description', e.target.value)}
                  placeholder="Descripción línea"
                  disabled={initialEntry?.isPosted}
                  className="px-2 py-1.5 border border-slate-200 rounded-lg text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none bg-white disabled:opacity-50"
                />

                {/* Débito USD */}
                <input
                  type="number"
                  step="0.01"
                  value={line.debitUsd > 0 ? line.debitUsd : ''}
                  onChange={(e) => updateLine(index, 'debitUsd', e.target.value)}
                  placeholder="0.00"
                  disabled={initialEntry?.isPosted || line.creditUsd > 0}
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-sm font-bold text-right text-blue-700 focus:ring-2 focus:ring-blue-500 outline-none bg-white disabled:opacity-50 text-blue-700"
                />

                {/* Crédito USD */}
                <input
                  type="number"
                  step="0.01"
                  value={line.creditUsd > 0 ? line.creditUsd : ''}
                  onChange={(e) => updateLine(index, 'creditUsd', e.target.value)}
                  placeholder="0.00"
                  disabled={initialEntry?.isPosted || line.debitUsd > 0}
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-sm font-bold text-right text-red-700 focus:ring-2 focus:ring-red-500 outline-none bg-white disabled:opacity-50 text-red-700"
                />

                {/* Débito Bs */}
                <input
                  type="text"
                  value={formatMoney(line.debitBs)}
                  readOnly
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-sm font-bold text-right text-slate-500 bg-slate-50 text-blue-700"
                />

                {/* Crédito Bs */}
                <input
                  type="text"
                  value={formatMoney(line.creditBs)}
                  readOnly
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-sm font-bold text-right text-slate-500 bg-slate-50 text-red-700"
                />

                {/* Acciones */}
                <div className="flex items-center justify-center gap-1">
                  <button
                    type="button"
                    onClick={() => duplicateLine(index)}
                    disabled={initialEntry?.isPosted}
                    className="p-1 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors disabled:opacity-50"
                    title="Duplicar línea"
                  >
                    <RotateCcw size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLine(index)}
                    disabled={initialEntry?.isPosted || lines.length <= 2}
                    className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                    title="Eliminar línea"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}

            {lines.length === 0 && (
              <div className="text-center py-8 text-slate-400">
                <BookOpen size={32} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">No hay líneas. Agregue al menos 2 líneas (1 Débito + 1 Crédito)</p>
              </div>
            )}
          </div>

          {/* Totales y validación - Sticky footer */}
          <div className={`border-t border-slate-100 p-4 bg-slate-50/50 sticky bottom-0 ${isBalanced && hasLines ? 'bg-green-50/30' : ''}`}>
            {/* Totales */}
            <div className="grid grid-cols-[1fr_80px_80px_80px_80px_40px] gap-1 mb-3">
              <div className="col-span-2 flex items-end">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider text-right w-full pr-2">TOTALES:</span>
              </div>
              <div className="text-right pr-2 font-bold text-blue-700 text-sm">
                {formatMoney(totals.debitUsd)}
              </div>
              <div className="text-right pr-2 font-bold text-red-700 text-sm">
                {formatMoney(totals.creditUsd)}
              </div>
              <div className="text-right pr-2 font-bold text-blue-700 text-sm">
                {formatMoney(totals.debitBs)}
              </div>
              <div className="text-right pr-2 font-bold text-red-700 text-sm">
                {formatMoney(totals.creditBs)}
              </div>
              <div></div>
            </div>

            {/* Diferencia */}
            <div className="grid grid-cols-[1fr_80px_80px_80px_80px_40px] gap-1 mb-3">
              <div className="col-span-2 flex items-end">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider text-right w-full pr-2">DIFERENCIA:</span>
              </div>
              <div className="text-right pr-2 font-bold text-sm">
                {formatMoney(round2(totals.debitUsd - totals.creditUsd))}
              </div>
              <div className="text-right pr-2 font-bold text-sm"></div>
              <div className="text-right pr-2 font-bold text-sm">
                {formatMoney(round2(totals.debitBs - totals.creditBs))}
              </div>
              <div className="text-right pr-2 font-bold text-sm"></div>
              <div>
                {isBalanced && hasLines ? (
                  <CheckCircle size={16} className="text-green-600 mx-auto" />
                ) : hasLines ? (
                  <AlertCircle size={16} className="text-red-600 mx-auto" />
                ) : (
                  <span className="text-slate-400 mx-auto text-xs">—</span>
                )}
              </div>
            </div>

            {/* Mensaje de error/estado */}
            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm mb-3">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {isBalanced && hasLines && !error && (
              <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm mb-3">
                <CheckCircle size={16} />
                <span className="font-medium">Asiento cuadrado ✓ Listo para guardar</span>
              </div>
            )}

            {/* Botones */}
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={!isBalanced || !hasLines || initialEntry?.isPosted}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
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
