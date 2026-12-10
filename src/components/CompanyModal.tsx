import React, { useState, useEffect } from 'react';
import { X, Building2, AlertCircle } from 'lucide-react';
import type { Company } from '../types';
import { validateRIF } from '../utils/formatters';

interface CompanyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (company: Omit<Company, 'id'> | Company) => void;
  initialCompany?: Company | null;
}

export const CompanyModal: React.FC<CompanyModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialCompany
}) => {
  const [name, setName] = useState('');
  const [rif, setRif] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [rifError, setRifError] = useState<string | null>(null);

  useEffect(() => {
    if (initialCompany) {
      setName(initialCompany.name);
      setRif(initialCompany.rif);
      setAddress(initialCompany.address);
      setPhone(initialCompany.phone);
    } else {
      setName('');
      setRif('');
      setAddress('');
      setPhone('');
    }
    setRifError(null);
  }, [initialCompany, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const validation = validateRIF(rif);
    if (!validation.isValid) {
      setRifError(validation.error || 'RIF inválido');
      return;
    }

    const formattedRif = rif.trim().toUpperCase();

    if (initialCompany) {
      onSave({
        ...initialCompany,
        name: name.trim(),
        rif: formattedRif,
        address: address.trim(),
        phone: phone.trim()
      });
    } else {
      onSave({
        name: name.trim(),
        rif: formattedRif,
        address: address.trim(),
        phone: phone.trim()
      });
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-100 animate-in fade-in zoom-in duration-200">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 size={20} className="text-blue-400" />
            <h2 className="font-bold text-lg">
              {initialCompany ? 'Editar Empresa' : 'Registrar Nueva Empresa'}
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
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Razón Social / Nombre Comercial *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Inversiones El Sol, C.A."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-800 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              RIF (Registro de Información Fiscal) *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: J-12345678-9 (Formato: J-, V-, G-, E-, P-)"
              value={rif}
              onChange={(e) => {
                setRif(e.target.value);
                if (rifError) setRifError(null);
              }}
              className={`w-full border rounded-lg px-3 py-2 text-slate-800 text-sm focus:ring-2 outline-none transition-all ${
                rifError ? 'border-red-500 focus:ring-red-200' : 'border-slate-300 focus:ring-blue-500'
              }`}
            />
            {rifError && (
              <div className="flex items-center gap-1.5 mt-1 text-red-600 text-xs font-medium">
                <AlertCircle size={14} />
                <span>{rifError}</span>
              </div>
            )}
            <p className="text-[11px] text-slate-400 mt-1">
              Formato obligatorio: Letra (J/V/E/G/P) + guion + 8 números + guion + 1 número.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Teléfono de Contacto
            </label>
            <input
              type="text"
              placeholder="Ej: 0212-5551234"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Dirección Fiscal
            </label>
            <textarea
              rows={3}
              placeholder="Ej: Av. Francisco de Miranda, Edif. Galipán, Chacao, Caracas"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-slate-800 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none"
            />
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg shadow-sm hover:shadow transition-all"
            >
              {initialCompany ? 'Guardar Cambios' : 'Crear Empresa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
