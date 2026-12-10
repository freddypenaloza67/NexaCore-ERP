import React, { useState, useEffect } from 'react';
import { X, BookOpen, ChevronDown, AlertCircle, CheckCircle, Save } from 'lucide-react';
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
  accounts: Account[];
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

  const availableParents = accounts.filter(a =>
    a.isActive && a.level <= 2 && a.id !== (initialAccount?.id || '')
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

  useEffect(() => {
    if (type === 'activo' || type === 'gasto' || type === 'costo') {
      setNature('deudora');
    } else {
      setNature('acreedora');
    }
  }, [type]);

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
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="clay-card clay-rounded clay-hover:hover:shadow-lift transition-all duration-300 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-y-auto">
        <div className="border-b border-clay-border bg-clay-bg-accent px-6 py-4 flex items-center justify-between rounded-t-[2.5rem]">
          <div className="flex items-center gap-2.5">
            <BookOpen size={20} className="text-clay-text-accent" />
            <h2 className="font-bold text-base text-clay-text-primary">
              {initialAccount ? 'Editar Cuenta Contable' : 'Crear Nueva Cuenta'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-clay-text-muted hover:text-clay-text-primary p-1 rounded-full hover:bg-clay-bg-hover transition-all"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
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
                className={`clay-input clay-rounded-md font-mono text-sm ${rifError ? 'border-red-400 bg-red-50' : ''}`}
              />
              {codeError && (
                <div className="flex items-center gap-2 mt-2 text-red-600 text-sm font-medium">
                  <AlertCircle size={14} />
                  <span>{codeError}</span>
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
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
                className="clay-input clay-rounded-md"
              />
              {nameError && (
                <div className="flex items-center gap-2 mt-2 text-red-600 text-sm font-medium">
                  <AlertCircle size={14} />
                  <span>{nameError}</span>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
                Tipo de Cuenta *
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as AccountType)}
                className="clay-input clay-rounded-md text-sm bg-clay-bg-card"
              >
                {ACCOUNT_TYPES.map(t => (
                  <option key={t.value} value={t.value}>
                    {t.icon} {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
                Naturaleza *
              </label>
              <select
                value={nature}
                onChange={(e) => setNature(e.target.value as AccountNature)}
                className="clay-input clay-rounded-md text-sm bg-clay-bg-card"
              >
                {ACCOUNT_NATURES.map(n => (
                  <option key={n.value} value={n.value}>
                    {n.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
                Nivel Jerárquico *
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(parseInt(e.target.value))}
                className="clay-input clay-rounded-md text-sm bg-clay-bg-card"
              >
                <option value={1}>1 - Cuenta Mayor (Resumen)</option>
                <option value={2}>2 - Subcuenta Mayor (Grupo)</option>
                <option value={3}>3 - Cuenta de Movimiento (Detalle)</option>
                <option value={4}>4 - Cuenta Auxiliar (Detalle)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
                Cuenta Padre
              </label>
              <div className="relative">
                <select
                  value={parentId || ''}
                  onChange={(e) => setParentId(e.target.value || null)}
                  className="clay-input clay-rounded-md text-sm bg-clay-bg-card w-full appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2216%22%20height%3D%2216%22%20viewBox%3D%220%200%2016%2016%22%3E%3Cpath%20fill%3D%22%2364748b%22%20d%3D%22M4.646%207.646a.5.5%200%201%20.708-.708L8%209.293l2.646-2.647a.5.5%200%201%20.708.708l-3%203a.5.5%200%201-.708%200l-3-3z%22%2F%3E%3C%2Fsvg%3E')] bg-[right_12px_center] bg-no-repeat pr-10"
                >
                  <option value="">— Sin cuenta padre —</option>
                  {availableParents.map(parent => (
                    <option key={parent.id} value={parent.id}>
                      {parent.code} - {parent.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
              Descripción
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="clay-input clay-rounded-md resize-none"
              placeholder="Descripción opcional"
            />
          </div>

          <div className="bg-clay-bg-accent clay-rounded-md p-4 border border-clay-border">
            <div className="flex items-center gap-2 text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-3">
              <CheckCircle size={14} />
              <span>Configuración de la Cuenta</span>
            </div>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded border-clay-border text-clay-bg-button focus:ring-clay-border-accent"
                />
                <span className="text-sm font-medium text-clay-text-secondary">Cuenta Activa</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowPosting}
                  onChange={(e) => setAllowPosting(e.target.checked)}
                  disabled={level < 3}
                  className="w-4 h-4 rounded border-clay-border text-clay-bg-button focus:ring-clay-border-accent disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <span className={`text-sm font-medium ${level < 3 ? 'text-clay-text-muted' : 'text-clay-text-secondary'}`}>
                  Permite Contabilizar {level < 3 && '(solo Nivel 3+)'}
                </span>
              </label>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-clay-border">
            <button
              type="button"
              onClick={onClose}
              className="clay-button clay-rounded-full px-4 py-2 text-sm font-bold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="clay-button clay-rounded-full px-5 py-2 bg-clay-bg-button text-white font-bold text-sm shadow-lift"
            >
              <Save size={16} className="mr-2" />
              {initialAccount ? 'Guardar Cambios' : 'Crear Cuenta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};