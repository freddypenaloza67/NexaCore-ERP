import React, { useState, useEffect } from 'react';
import { X, Users, AlertCircle, CreditCard } from 'lucide-react';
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
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-100 animate-in fade-in zoom-in duration-200">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Users size={20} className="text-blue-400" />
            <h2 className="font-bold text-base">
              {initialClient ? 'Editar Cliente' : 'Registrar Nuevo Cliente'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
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
              className={`w-full border rounded-xl px-4 py-3 text-slate-900 font-bold text-sm focus:ring-2 outline-none transition-all ${
                rifError ? 'border-red-500 focus:ring-red-200 bg-red-50' : 'border-slate-200 focus:ring-blue-500'
              }`}
            />
            {rifError && (
              <div className="flex items-center gap-1.5 mt-1.5 text-red-600 text-xs font-medium">
                <AlertCircle size={14} />
                <span>{rifError}</span>
              </div>
            )}
            <p className="text-[11px] text-slate-400 mt-1">
              Formato: J/V/E/G/P + guion + 8 números + guion + 1 dígito.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Razón Social / Nombre Comercial *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Supermercado Central, C.A."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 font-medium text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Dirección Fiscal
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-all resize-none"
              placeholder="Ej: Av. Principal, Edif. Centro, Caracas"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Teléfono
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-all"
                placeholder="0212-5551111"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-slate-900 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white transition-all"
                placeholder="compras@cliente.com"
              />
            </div>
          </div>

          <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-100 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
              <CreditCard size={14} className="text-blue-600" />
              <span>Condiciones Comerciales y Retenciones</span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Límite Crédito ($)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-xs">$</span>
                  <input
                    type="number"
                    step="1"
                    value={creditLimit}
                    onChange={(e) => setCreditLimit(parseFloat(e.target.value) || 0)}
                    className="w-full pl-8 pr-4 py-2.5 border border-slate-200 rounded-xl text-slate-900 font-bold text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white text-right"
                    placeholder="50000"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Días Crédito
                </label>
                <input
                  type="number"
                  step="1"
                  value={creditDays}
                  onChange={(e) => setCreditDays(parseInt(e.target.value) || 0)}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 font-bold text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white text-right"
                  placeholder="30"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Retención IVA (%)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.01"
                    value={withholdingIvaRate}
                    onChange={(e) => setWithholdingIvaRate(parseFloat(e.target.value) || 0)}
                    className="w-full text-right font-bold text-sm px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  <span className="text-sm font-bold text-slate-600">%</span>
                </div>
                <p className="text-[10px] text-slate-500 mt-0.5">Estándar: 75%</p>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Retención ISLR (%)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.01"
                    value={withholdingIslrRate}
                    onChange={(e) => setWithholdingIslrRate(parseFloat(e.target.value) || 0)}
                    className="w-full text-right font-bold text-sm px-3 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  <span className="text-sm font-bold text-slate-600">%</span>
                </div>
                <p className="text-[10px] text-slate-500 mt-0.5">Según actividad</p>
              </div>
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
              {initialClient ? 'Guardar Cambios' : 'Crear Cliente'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
