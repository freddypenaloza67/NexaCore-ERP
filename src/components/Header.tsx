import React from 'react';
import { Building2, DollarSign, User } from 'lucide-react';
import { useApp } from '../AppContext';
import { formatMoney } from '../utils/formatters';
import { ThemeToggle } from './ThemeToggle';

export const Header: React.FC = () => {
  const { state } = useApp();

  return (
    <header className="clay-card h-20 flex items-center justify-between px-6 md:px-8 z-10 sticky top-0 clay-hover:hover:shadow-lift transition-all duration-300">
      {/* Company Identity */}
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 clay-badge-clay-gold flex items-center justify-center shrink-0">
          <Building2 size={20} />
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] font-extrabold text-clay-text-accent uppercase tracking-wider">
            {state.company?.name?.split(',')[0] || 'Mi Empresa'}
          </span>
          <span className="text-sm font-bold text-clay-text-primary truncate max-w-xs">
            {state.company?.name} <span className="font-normal text-clay-text-secondary">({state.company?.rif})</span>
          </span>
        </div>
      </div>

      {/* Tasa BCV & Usuario */}
      <div className="flex items-center gap-4">
        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Tasa BCV */}
        <div className="flex items-center gap-3 clay-badge clay-rounded-md px-4 py-2 clay-hover:hover:shadow-lift transition-all">
          <div className="w-8 h-8 bg-clay-bg-accent text-clay-text-accent rounded-lg flex items-center justify-center shrink-0">
            <DollarSign size={16} />
          </div>
          <div className="flex flex-col">
            <span className="text-[9px] font-extrabold text-clay-text-accent uppercase tracking-wider">
              Tasa BCV
            </span>
            <span className="text-xs font-extrabold text-clay-text-primary">
              {formatMoney(state.exchangeRate.rate, 'BS')} / USD
            </span>
          </div>
        </div>

        <div className="h-5 w-px bg-clay-border mx-2"></div>

        {/* User Avatar */}
        <div className="flex items-center gap-3 pl-1">
          <div className="w-10 h-10 clay-badge-clay-gold border border-clay-border flex items-center justify-center text-clay-text-primary font-bold text-sm shadow-inner">
            <User size={18} />
          </div>
          <div className="hidden md:flex flex-col">
            <span className="text-xs font-bold text-clay-text-primary">Administrador</span>
            <span className="text-[10px] text-clay-text-muted font-semibold">ContaOffice Cloud</span>
          </div>
        </div>
      </div>
    </header>
  );
};