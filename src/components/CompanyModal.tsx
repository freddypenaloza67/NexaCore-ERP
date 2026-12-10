import React, { useState, useEffect } from 'react';
import { X, Building2, Save, MapPin, Phone, Mail, ShieldCheck } from 'lucide-react';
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
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="clay-card clay-rounded clay-hover:hover:shadow-lift transition-all duration-300 w-full max-w-md clay-rounded-md">
        <div className="border-b border-clay-border bg-clay-bg-accent px-6 py-4 flex items-center justify-between rounded-t-[2.5rem]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={20} className="text-clay-text-accent" />
            <h2 className="font-bold text-base text-clay-text-primary">Datos de Empresa</h2>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="text-clay-text-muted hover:text-clay-text-primary p-1 rounded-full hover:bg-clay-bg-hover transition-all"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSaveCompany} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
              Razón Social *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="clay-input clay-rounded-md"
              placeholder="Ej: Mi Empresa, C.A."
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
              RIF *
            </label>
            <input
              type="text"
              value={rif}
              onChange={(e) => setRif(e.target.value.toUpperCase())}
              className={`clay-input clay-rounded-md ${rifError ? 'border-red-400 bg-red-50' : ''}`}
              placeholder="Ej: J-12345678-9"
            />
            {rifError && (
              <div className="flex items-center gap-2 mt-2 text-red-600 text-sm font-medium">
                <AlertCircle size={14} />
                <span>{rifError}</span>
              </div>
            )}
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
              placeholder="Dirección completa"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
              Teléfono
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="clay-input clay-rounded-md"
              placeholder="Teléfono de contacto"
            />
          </div>

          <button
            type="submit"
            className="clay-button clay-rounded-full w-full px-5 py-2 bg-clay-bg-button text-white font-bold text-sm shadow-lift"
          >
            <Save size={16} className="mr-2" />
            Guardar
          </button>
        </form>
      </div>
    </div>
  );
};