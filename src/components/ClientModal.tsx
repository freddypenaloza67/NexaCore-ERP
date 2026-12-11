import React, { useState, useEffect } from 'react';
import { X, User, AlertCircle, UserCheck, Save } from 'lucide-react';
import type { Client } from '../types';
import { validateRIF } from '../utils/formatters';

interface ClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (client: Omit<Client, 'id'> | Client) => void;
  initialClient?: Client | null;
}

export const ClientModal: React.FC<ClientModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialClient
}) => {
  const [rif, setRif] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [withholdingIvaRate, setWithholdingIvaRate] = useState(75.00);
  const [withholdingIslrRate, setWithholdingIslrRate] = useState(1.00);
  const [creditLimit, setCreditLimit] = useState(0);
  const [creditDays, setCreditDays] = useState(30);
  const [rifError, setRifError] = useState<string | null>(null);

  useEffect(() => {
    if (initialClient) {
      setRif(initialClient.rif);
      setName(initialClient.name);
      setAddress(initialClient.address);
      setPhone(initialClient.phone);
      setEmail(initialClient.email);
      setWithholdingIvaRate(initialClient.withholdingIvaRate);
      setWithholdingIslrRate(initialClient.withholdingIslrRate);
      setCreditLimit(initialClient.creditLimit);
      setCreditDays(initialClient.creditDays);
    } else {
      setRif('');
      setName('');
      setAddress('');
      setPhone('');
      setEmail('');
      setWithholdingIvaRate(75.00);
      setWithholdingIslrRate(1.00);
      setCreditLimit(0);
      setCreditDays(30);
    }
    setRifError(null);
  }, [initialClient, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const validation = validateRIF(rif);
    if (!validation.isValid) {
      setRifError(validation.error || 'RIF inválido');
      return;
    }

    const formattedRif = rif.trim().toUpperCase();

    if (initialClient) {
      onSave({
        ...initialClient,
        rif: formattedRif,
        name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
        email: email.trim(),
        withholdingIvaRate,
        withholdingIslrRate,
        creditLimit,
        creditDays
      });
    } else {
      onSave({
        rif: formattedRif,
        name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
        email: email.trim(),
        withholdingIvaRate,
        withholdingIslrRate,
        creditLimit,
        creditDays
      });
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/45 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="erp-modal w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        <div className="erp-modal-header px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <User size={20} className="text-[var(--erp-tomato-500)]" />
            <h2 className="font-bold text-base">
              {initialClient ? 'Editar Cliente' : 'Registrar Nuevo Cliente'}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          <div>
            <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
              RIF *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: J-12345678-9"
              value={rif}
              onChange={(e) => {
                setRif(e.target.value);
                if (rifError) setRifError(null);
              }}
              className={`erp-input font-mono ${rifError ? 'border-[var(--erp-tomato-600)] bg-[var(--erp-tomato-100)]' : ''}`}
            />
            {rifError && (
              <div className="flex items-center gap-2 mt-1.5 text-[var(--erp-tomato-600)] text-xs font-semibold">
                <AlertCircle size={14} />
                <span>{rifError}</span>
              </div>
            )}
            <p className="text-[11px] text-[var(--erp-text-muted)] mt-1">
              Formato: J/V/E/G/P + guion + 8 números + guion + dígito verificador.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
              Razón Social / Nombre Comercial *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Supermercado Central, C.A."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="erp-input"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
              Dirección Fiscal
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="erp-input resize-none"
              placeholder="Ej: Av. Principal, Edif. Centro, Caracas"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                Teléfono
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="erp-input"
                placeholder="0212-5551111"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="erp-input"
                placeholder="compras@cliente.com"
              />
            </div>
          </div>

          <div className="erp-surface-alt p-4 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--erp-fir-text)]">
              <UserCheck size={14} />
              <span>Condiciones Comerciales y Retenciones</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                  Límite Crédito ($)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-[var(--erp-text-muted)] font-bold text-xs">$</span>
                  <input
                    type="number"
                    step="1"
                    value={creditLimit}
                    onChange={(e) => setCreditLimit(parseFloat(e.target.value) || 0)}
                    className="erp-input text-right font-mono font-bold pl-8"
                    placeholder="50000"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                  Días Crédito
                </label>
                <input
                  type="number"
                  step="1"
                  value={creditDays}
                  onChange={(e) => setCreditDays(parseInt(e.target.value) || 0)}
                  className="erp-input text-right font-mono font-bold"
                  placeholder="30"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                  Retención IVA (%)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.01"
                    value={withholdingIvaRate}
                    onChange={(e) => setWithholdingIvaRate(parseFloat(e.target.value) || 0)}
                    className="erp-input text-right font-mono font-bold text-sm"
                  />
                  <span className="text-sm font-bold text-[var(--erp-text-muted)]">%</span>
                </div>
                <p className="text-[10px] text-[var(--erp-text-muted)] mt-0.5">Estándar: 75%</p>
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                  Retención ISLR (%)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.01"
                    value={withholdingIslrRate}
                    onChange={(e) => setWithholdingIslrRate(parseFloat(e.target.value) || 0)}
                    className="erp-input text-right font-mono font-bold text-sm"
                  />
                  <span className="text-sm font-bold text-[var(--erp-text-muted)]">%</span>
                </div>
                <p className="text-[10px] text-[var(--erp-text-muted)] mt-0.5">Según actividad</p>
              </div>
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
              {initialClient ? 'Guardar Cambios' : 'Crear Cliente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};