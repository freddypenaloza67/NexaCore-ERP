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
        withholdingIvaRate: withholdingIvaRate,
        withholdingIslrRate: withholdingIslrRate,
        creditLimit: creditLimit,
        creditDays: creditDays
      });
    } else {
      onSave({
        rif: formattedRif,
        name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
        email: email.trim(),
        withholdingIvaRate: withholdingIvaRate,
        withholdingIslrRate: withholdingIslrRate,
        creditLimit: creditLimit,
        creditDays: creditDays
      });
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="clay-card clay-rounded clay-hover:hover:shadow-lift transition-all duration-300 w-full max-w-lg max-h-[90vh] flex flex-col overflow-y-auto">
        {/* Header - Clay modal style */}
        <div className="border-b border-clay-border bg-clay-bg-accent px-6 py-4 flex items-center justify-between rounded-t-[2.5rem]">
          <div className="flex items-center gap-2.5">
            <User size={20} className="text-clay-text-accent" />
            <h2 className="font-bold text-base text-clay-text-primary">
              {initialClient ? 'Editar Cliente' : 'Registrar Nuevo Cliente'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-clay-text-muted hover:text-clay-text-primary p-1 rounded-full hover:bg-clay-bg-hover transition-all"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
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
              className={`clay-input clay-rounded-md ${rifError ? 'border-red-400 bg-red-50' : ''}`}
            />
            {rifError && (
              <div className="flex items-center gap-2 mt-2 text-red-600 text-sm font-medium">
                <AlertCircle size={14} />
                <span>{rifError}</span>
              </div>
            )}
            <p className="text-[11px] text-clay-text-muted mt-1">
              Formato: J/V/E/G/P + guion + 8 números + guion + dígito verificador.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
              Razón Social / Nombre Comercial *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Supermercado Central, C.A."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="clay-input clay-rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
              Dirección Fiscal
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="clay-input clay-rounded-md resize-none"
              placeholder="Ej: Av. Principal, Edif. Centro, Caracas"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
                Teléfono
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="clay-input clay-rounded-md"
                placeholder="0212-5551111"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="clay-input clay-rounded-md"
                placeholder="compras@cliente.com"
              />
            </div>
          </div>

          <div className="bg-clay-bg-accent clay-rounded-md p-4 border border-clay-border space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-clay-text-accent uppercase tracking-wider">
              <UserCheck size={14} />
              <span>Condiciones Comerciales y Retenciones</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-clay-text-accent mb-2">
                  Límite Crédito ($)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-clay-text-muted font-bold text-xs">$</span>
                  <input
                    type="number"
                    step="1"
                    value={creditLimit}
                    onChange={(e) => setCreditLimit(parseFloat(e.target.value) || 0)}
                    className="clay-input clay-rounded-md text-right font-bold text-lg pl-8 pr-4 py-2.5 w-full"
                    placeholder="50000"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-clay-text-accent mb-2">
                  Días Crédito
                </label>
                <input
                  type="number"
                  step="1"
                  value={creditDays}
                  onChange={(e) => setCreditDays(parseInt(e.target.value) || 0)}
                  className="clay-input clay-rounded-md text-right font-bold text-lg w-full"
                  placeholder="30"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-clay-text-accent mb-2">
                  Retención IVA (%)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.01"
                    value={withholdingIvaRate}
                    onChange={(e) => setWithholdingIvaRate(parseFloat(e.target.value) || 0)}
                    className="clay-input clay-rounded-md text-right font-bold text-sm w-full"
                  />
                  <span className="text-sm font-bold text-clay-text-muted">%</span>
                </div>
                <p className="text-[10px] text-clay-text-muted mt-0.5">Estándar: 75%</p>
              </div>
              <div>
                <label className="block text-xs font-bold text-clay-text-accent mb-2">
                  Retención ISLR (%)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.01"
                    value={withholdingIslrRate}
                    onChange={(e) => setWithholdingIslrRate(parseFloat(e.target.value) || 0)}
                    className="clay-input clay-rounded-md text-right font-bold text-sm w-full"
                  />
                  <span className="text-sm font-bold text-clay-text-muted">%</span>
                </div>
                <p className="text-[10px] text-clay-text-muted mt-0.5">Según actividad</p>
              </div>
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
              {initialClient ? 'Guardar Cambios' : 'Crear Cliente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};