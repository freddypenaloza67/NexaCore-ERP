import React from 'react';
import { Building2, DollarSign, User } from 'lucide-react';
import { useApp } from '../AppContext';
import { formatMoney } from '../utils/formatters';

export const Header: React.FC = () => {
  const { state } = useApp();

  return (
    <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/80 h-20 flex items-center justify-between px-8 z-10 sticky top-0">
      {/* Company Identity */}
      <div className="flex items-center gap-4">
        <div className="w-9 h-9 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
          <Building2 size={20} />
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
            Mi Empresa
          </span>
          <span className="text-sm font-bold text-slate-900 truncate max-w-xs">
            {state.company?.name} <span className="font-normal text-slate-500">({state.company?.rif})</span>
          </span>
        </div>
      </div>

      {/* Tasa BCV & Usuario */}
      <div className="flex items-center gap-5">
        <div className="flex items-center gap-3 bg-emerald-50/80 border border-emerald-200/80 px-4 py-1.5 rounded-xl">
          <div className="w-7 h-7 bg-emerald-100 text-emerald-700 rounded-lg flex items-center justify-center shrink-0">
            <DollarSign size={16} />
          </div>
          <div className="flex flex-col">
            <span className="text-[9px] font-extrabold text-emerald-700 uppercase tracking-wider">
              Tasa BCV del Día
            </span>
            <span className="text-xs font-extrabold text-emerald-950">
              {formatMoney(state.exchangeRate.rate, 'BS')} <span className="text-[10px] text-emerald-700 font-bold">/ USD</span>
            </span>
          </div>
        </div>

        <div className="h-6 w-px bg-slate-200/80 mx-1"></div>

        <div className="flex items-center gap-3 pl-1">
          <div className="w-9 h-9 bg-slate-100 border border-slate-200/80 text-slate-700 font-bold rounded-xl flex items-center justify-center text-sm shadow-xs">
            <User size={18} />
          </div>
          <div className="hidden md:flex flex-col">
            <span className="text-xs font-bold text-slate-800">Administrador</span>
            <span className="text-[10px] text-slate-400 font-semibold">ContaOffice Cloud</span>
          </div>
        </div>
      </div>
    </header>
  );
};
