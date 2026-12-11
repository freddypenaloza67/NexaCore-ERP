import React, { useState, useEffect } from 'react';
import { X, BookOpen, AlertCircle, CheckCircle, Save } from 'lucide-react';
import type { Account, AccountType, AccountNature } from '../types';

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'activo', label: 'Activo' },
  { value: 'pasivo', label: 'Pasivo' },
  { value: 'patrimonio', label: 'Patrimonio' },
  { value: 'ingreso', label: 'Ingreso' },
  { value: 'gasto', label: 'Gasto' },
  { value: 'costo', label: 'Costo' },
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

  const handleTypeChange = (nextType: AccountType) => {
    setType(nextType);
    setNature(nextType === 'activo' || nextType === 'gasto' || nextType === 'costo' ? 'deudora' : 'acreedora');
  };

  const handleLevelChange = (nextLevel: number) => {
    setLevel(nextLevel);
    setAllowPosting(nextLevel >= 3);
  };

  const validateForm = () => {
    let valid = true;
    if (!code.trim()) {
      setCodeError('El código es obligatorio');
      valid = false;
    } else if (!/^[\d-]+$/.test(code.trim())) {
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

  return (
    <div className="fixed inset-0 bg-black/45 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="erp-modal w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="erp-modal-header px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BookOpen size={20} className="text-[var(--erp-tomato-500)]" />
            <h2 className="font-bold text-base">
              {initialAccount ? 'Editar Cuenta Contable' : 'Crear Nueva Cuenta'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/75 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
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
                className={`erp-input font-mono text-sm ${codeError ? 'border-[var(--erp-tomato-600)] bg-[var(--erp-tomato-100)]' : ''}`}
              />
              {codeError && (
                <div className="flex items-center gap-2 mt-1.5 text-[var(--erp-tomato-600)] text-xs font-semibold">
                  <AlertCircle size={14} />
                  <span>{codeError}</span>
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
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
                className={`erp-input ${nameError ? 'border-[var(--erp-tomato-600)] bg-[var(--erp-tomato-100)]' : ''}`}
              />
              {nameError && (
                <div className="flex items-center gap-2 mt-1.5 text-[var(--erp-tomato-600)] text-xs font-semibold">
                  <AlertCircle size={14} />
                  <span>{nameError}</span>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                Tipo de Cuenta *
              </label>
              <select
                value={type}
                onChange={(e) => handleTypeChange(e.target.value as AccountType)}
                className="erp-select text-sm"
              >
                {ACCOUNT_TYPES.map(t => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                Naturaleza *
              </label>
              <select
                value={nature}
                onChange={(e) => setNature(e.target.value as AccountNature)}
                className="erp-select text-sm"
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
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                Nivel Jerárquico *
              </label>
              <select
                value={level}
                onChange={(e) => handleLevelChange(parseInt(e.target.value))}
                className="erp-select text-sm"
              >
                <option value={1}>1 - Cuenta Mayor (Resumen)</option>
                <option value={2}>2 - Subcuenta Mayor (Grupo)</option>
                <option value={3}>3 - Cuenta de Movimiento (Detalle)</option>
                <option value={4}>4 - Cuenta Auxiliar (Detalle)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                Cuenta Padre
              </label>
              <select
                value={parentId || ''}
                onChange={(e) => setParentId(e.target.value || null)}
                className="erp-select text-sm"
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

          <div>
            <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
              Descripción
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="erp-input resize-none"
              placeholder="Descripción opcional"
            />
          </div>

          <div className="erp-surface-alt p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--erp-fir-text)] mb-3">
              <CheckCircle size={14} />
              <span>Configuración de la Cuenta</span>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded accent-[var(--erp-fir-800)]"
                />
                <span className="text-sm font-medium text-[var(--erp-text-primary)]">Cuenta Activa</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowPosting}
                  onChange={(e) => setAllowPosting(e.target.checked)}
                  disabled={level < 3}
                  className="w-4 h-4 rounded accent-[var(--erp-fir-800)] disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <span className={`text-sm font-medium ${level < 3 ? 'text-[var(--erp-text-muted)]' : 'text-[var(--erp-text-primary)]'}`}>
                  Permite Contabilizar {level < 3 && '(solo Nivel 3+)'}
                </span>
              </label>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-[var(--erp-border)]">
            <button
              type="button"
              onClick={onClose}
              className="erp-btn-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="erp-btn-primary"
            >
              <Save size={15} />
              {initialAccount ? 'Guardar Cambios' : 'Crear Cuenta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};