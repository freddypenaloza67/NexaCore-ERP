import React, { useState, useEffect } from 'react';
import { X, Save, ShieldCheck, AlertCircle } from 'lucide-react';
import { useApp } from '../AppContext';
import { validateRIF } from '../utils/formatters';

export const CompanyModal: React.FC = () => {
  const { state, setCompany } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [rif, setRif] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [rifError, setRifError] = useState<string | null>(null);

  useEffect(() => {
    if (state.company) {
      setRif(state.company.rif);
      setName(state.company.name);
      setAddress(state.company.address);
      setPhone(state.company.phone);
    }
  }, [state.company]);

  if (!isOpen) return null;

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateRIF(rif);
    if (!validation.isValid) {
      setRifError(validation.error || 'RIF inválido');
      return;
    }

    const newCompany = {
      id: state.company?.id || 'main-company',
      name: name.trim(),
      rif: rif.trim().toUpperCase(),
      address: address.trim(),
      phone: phone.trim()
    };
    setCompany(newCompany);
    setIsOpen(false);
    setRifError(null);
  };

  return (
    <div className="fixed inset-0 bg-black/45 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="erp-modal w-full max-w-md overflow-hidden">
        <div className="erp-modal-header px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={20} className="text-[var(--erp-tomato-500)]" />
            <h2 className="font-bold text-base">Datos de Empresa</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="text-white/75 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSaveCompany} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
              Razón Social *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="erp-input"
              placeholder="Ej: Mi Empresa, C.A."
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
              RIF *
            </label>
            <input
              type="text"
              value={rif}
              onChange={(e) => {
                setRif(e.target.value.toUpperCase());
                if (rifError) setRifError(null);
              }}
              className={`erp-input font-mono ${rifError ? 'border-[var(--erp-tomato-600)] bg-[var(--erp-tomato-100)]' : ''}`}
              placeholder="Ej: J-12345678-9"
            />
            {rifError && (
              <div className="flex items-center gap-2 mt-1.5 text-[var(--erp-tomato-600)] text-xs font-semibold">
                <AlertCircle size={14} />
                <span>{rifError}</span>
              </div>
            )}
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
              placeholder="Dirección completa"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
              Teléfono
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="erp-input"
              placeholder="Teléfono de contacto"
            />
          </div>

          <button type="submit" className="erp-btn-primary w-full">
            <Save size={15} />
            Guardar
          </button>
        </form>
      </div>
    </div>
  );
};