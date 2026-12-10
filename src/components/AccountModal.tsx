import React, { useState, useEffect } from 'react';
import { X, BookOpen, ChevronDown, AlertCircle, CheckCircle } from 'lucide-react';
import type { Account, AccountType, AccountNature } from '../types';

const ACCOUNT_TYPES: { value: AccountType; label: string; icon: string }[] = [
  { value: 'activo', label: 'Activo', icon: '💰' },
  { value: 'pasivo', label: 'Pasivo', icon: '📋' },
  { value: 'patrimonio', label: 'Patrimonio', icon: '🏛️' },
  { value: 'ingreso', label: 'Ingreso', icon: '📈' },
  { value: 'gasto', label: 'Gasto', icon: '📉' },
  { value: 'costo', label: 'Costo', icon: '🏭' },
];

const ACCOUNT_NATURES: { value: AccountNature; label: string }[] = [
  { value: 'deudora', label: 'Deudora (Débito)' },
  { value: 'acreedora', label: 'Acreedora (Crédito)' },
];

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (account: Omit<Account, 'id'> | Account) => void;
  initialAccount?: Account | null;
  accounts: Account[]; // Para selector de cuenta padre
}

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialAccount,
  accounts
}) => {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('activo');
  const [nature, setNature] = useState<AccountNature>('deudora');
  const [level, setLevel] = useState(1);
  const [parentId, setParentId] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [allowPosting, setAllowPosting] = useState(false);
  const [description, setDescription] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [showParentSelector, setShowParentSelector] = useState(false);

  // Cuentas disponibles como padre (solo nivel 1-2, activas, que permitan subcuentas)
  const availableParents = accounts.filter(a =>
    a.isActive &&
    a.level <= 2 &&
    a.id !== (initialAccount?.id || '')
  );

  useEffect(() => {
    if (initialAccount) {
      setCode(initialAccount.code);
      setName(initialAccount.name);
      setType(initialAccount.type);
      setNature(initialAccount.nature);
      setLevel(initialAccount.level);
      setParentId(initialAccount.parentId);
      setIsActive(initialAccount.isActive);
      setAllowPosting(initialAccount.allowPosting);
      setDescription(initialAccount.description || '');
    } else {
      setCode('');
      setName('');
      setType('activo');
      setNature('deudora');
      setLevel(1);
      setParentId(null);
      setIsActive(true);
      setAllowPosting(false);
      setDescription('');
    }
    setCodeError(null);
    setNameError(null);
  }, [initialAccount, isOpen]);

  // Auto-ajustar naturaleza según tipo
  useEffect(() => {
    if (type === 'activo' || type === 'gasto' || type === 'costo') {
      setNature('deudora');
    } else {
      setNature('acreedora');
    }
  }, [type]);

  // Auto-ajustar allowPosting según nivel
  useEffect(() => {
    setAllowPosting(level >= 3);
  }, [level]);

  const validateForm = () => {
    let valid = true;
    if (!code.trim()) {
      setCodeError('El código es obligatorio');
      valid = false;
    } else if (!/^[\d\-]+$/.test(code.trim())) {
      setCodeError('Solo números y guiones');
      valid = false;
    }
    if (!name.trim()) {
      setNameError('El nombre es obligatorio');
      valid = false;
    }
    return valid;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const formattedCode = code.trim();
    const formattedName = name.trim();

    if (initialAccount) {
      onSave({
        ...initialAccount,
        code: formattedCode,
        name: formattedName,
        type,
        nature,
        level,
        parentId,
        isActive,
        allowPosting,
        description: description.trim()
      });
    } else {
      onSave({
        code: formattedCode,
        name: formattedName,
        type,
        nature,
        level,
        parentId,
        isActive,
        allowPosting,
        description: description.trim()
      });
    }
    onClose();
  };

  if (!isOpen) return null;

  const getParentName = (id: string | null) => {
    if (!id) return '— Sin cuenta padre (Nivel 1 — Mayor) —';
    const parent = accounts.find(a => a.id === id);
    return parent ? `${parent.code} - ${parent.name}` : 'Cuenta no encontrada';
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden border border-slate-100 animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BookOpen size={20} className="text-blue-400" />
            <h2 className="font-bold text-base">
              {initialAccount ? 'Editar Cuenta Contable' : 'Crear Nueva Cuenta'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">

          {/* Código y Nombre */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Código *
              </label>
              <input
                type="text"
                required
                placeholder="Ej: 1-1-01-001"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  if (codeError) setCodeError(null);
                }}
                className={`w-full border rounded-xl px-4 py-3 text-slate-900 font-bold text-sm focus:ring-2 outline-none transition-all font-mono ${
                  codeError ? 'border-red-500 focus:ring-red-200 bg-red-50' : 'border-slate-200 focus:ring-blue-500'
                }`}
              />
              {codeError && (
                <div className="flex items-center gap-1.5 mt-1.5 text-red-600 text-xs font-medium">
                  <AlertCircle size={14} />
                  <span>{codeError}</span>
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Nombre de la Cuenta *
              </label>
              <input
                type="text"
                required
                placeholder="Ej: Caja General"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                className={`w-full border rounded-xl px-4 py-3 text-slate-900 font-medium text-sm focus:ring-2 outline-none transition-all ${
                  nameError ? 'border-red-500 focus:ring-red-200 bg-red-50' : 'border-slate-200 focus:ring-blue-500'
                }`}
              />
              {nameError && (
                <div className="flex items-center gap-1.5 mt-1.5 text-red-600 text-xs font-medium">
                  <AlertCircle size={14} />
                  <span>{nameError}</span>
                </div>
              )}
            </div>
          </div>

          {/* Tipo y Naturaleza */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Tipo de Cuenta *
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as AccountType)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 font-medium text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-all appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%2216%22%20viewBox%3D%220%200%2016%2016%22%3E%3Cpath%20fill%3D%22%2364748b%22%20d%3D%22M4.646%207.646a.5.5%200%201%20.708-.708L8%209.293l2.646-2.647a.5.5%200%201%20.708.708l-3%203a.5.5%200%201-.708%200l-3-3z%22%2F%3E%3C%2Fsvg%3E')] bg-[right_12px_center] bg-no-repeat pr-10"
              >
                {ACCOUNT_TYPES.map(t => (
                  <option key={t.value} value={t.value}>
                    {t.icon} {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Naturaleza *
              </label>
              <select
                value={nature}
                onChange={(e) => setNature(e.target.value as AccountNature)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 font-medium text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-all appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%2216%22%20viewBox%3D%220%200%2016%2016%22%3E%3Cpath%20fill%3D%22%2364748b%22%20d%3D%22M4.646%207.646a.5.5%200%201%20.708-.708L8%209.293l2.646-2.647a.5.5%200%201%20.708.708l-3%203a.5.5%200%201-.708%200l-3-3z%22%2F%3E%3C%2Fsvg%3E')] bg-[right_12px_center] bg-no-repeat pr-10"
              >
                {ACCOUNT_NATURES.map(n => (
                  <option key={n.value} value={n.value}>
                    {n.label}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-slate-500 mt-1">
                {type === 'activo' || type === 'gasto' || type === 'costo'
                  ? '💡 Activos, Gastos y Costos son deudoras por norma'
                  : '💡 Pasivos, Patrimonio e Ingresos son acreedores por norma'}
              </p>
            </div>
          </div>

          {/* Nivel y Cuenta Padre */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Nivel Jerárquico *
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(parseInt(e.target.value))}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 font-bold text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-all appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%2216%22%20viewBox%3D%220%200%2016%2016%22%3E%3Cpath%20fill%3D%22%2364748b%22%20d%3D%22M4.646%207.646a.5.5%200%201%20.708-.708L8%209.293l2.646-2.647a.5.5%200%201%20.708.708l-3%203a.5.5%200%201-.708%200l-3-3z%22%2F%3E%3C%2Fsvg%3E')] bg-[right_12px_center] bg-no-repeat pr-10"
              >
                <option value={1}>1 - Cuenta Mayor (Resumen)</option>
                <option value={2}>2 - Subcuenta Mayor (Grupo)</option>
                <option value={3}>3 - Cuenta de Movimiento (Detalle) ✓</option>
                <option value={4}>4 - Cuenta Auxiliar (Detalle) ✓</option>
              </select>
              <p className="text-[10px] text-slate-500 mt-1">
                {level >= 3 ? '✓ Permite contabilizar asientos' : '✗ Solo agrupadora (no permite asiento)'}
              </p>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Cuenta Padre
              </label>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowParentSelector(!showParentSelector)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 font-medium text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-all text-left flex items-center justify-between"
                >
                  <span>{getParentName(parentId)}</span>
                  <ChevronDown size={16} className={`text-slate-400 transition-transform ${showParentSelector ? 'rotate-180' : ''}`} />
                </button>
                {showParentSelector && (
                  <div className="absolute z-20 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-auto">
                    <button
                      type="button"
                      onClick={() => { setParentId(null); setShowParentSelector(false); }}
                      className={`w-full px-4 py-2.5 text-left text-sm transition-colors ${!parentId ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50'}`}
                    >
                      <span className="font-medium">— Sin cuenta padre (Nivel 1 — Mayor) —</span>
                    </button>
                    {availableParents.map(parent => (
                      <button
                        key={parent.id}
                        type="button"
                        onClick={() => { setParentId(parent.id); setShowParentSelector(false); }}
                        className={`w-full px-4 py-2.5 text-left text-sm transition-colors ${parentId === parent.id ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50'}`}
                      >
                        <span className="font-mono font-bold text-xs text-slate-500 mr-2">{parent.code}</span>
                        <span className="font-medium">{parent.name}</span>
                        {parent.level === 1 && <span className="ml-2 px-1.5 py-0.5 bg-slate-100 text-[10px] text-slate-500 rounded">MAYOR</span>}
                        {parent.level === 2 && <span className="ml-2 px-1.5 py-0.5 bg-amber-50 text-[10px] text-amber-700 rounded">SUBMAYOR</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                {level === 1 ? 'Las cuentas nivel 1 no tienen padre' : 'Solo cuentas Nivel 1 y 2 activas'}
              </p>
            </div>
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Descripción
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-all resize-none"
              placeholder="Descripción opcional de la cuenta..."
            />
          </div>

          {/* Estado y Permisos */}
          <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-100 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
              <CheckCircle size={14} className="text-green-600" />
              <span>Configuración de la Cuenta</span>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-slate-700">Cuenta Activa</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowPosting}
                  onChange={(e) => setAllowPosting(e.target.checked)}
                  disabled={level < 3}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:opacity-50"
                />
                <span className={`text-sm font-medium ${level < 3 ? 'text-slate-400' : 'text-slate-700'}`}>
                  Permite Contabilizar
                  {level < 3 && ' (solo Nivel 3+)'}
                </span>
              </label>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all"
            >
              {initialAccount ? 'Guardar Cambios' : 'Crear Cuenta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
