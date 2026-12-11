import React from 'react';
import { HardHat } from 'lucide-react';

interface EmptyModuleProps {
  title: string;
  description?: string;
}

export const EmptyModule: React.FC<EmptyModuleProps> = ({
  title,
  description = 'Este módulo está planificado para las siguientes fases del desarrollo según la hoja de ruta fiscal y contable.'
}) => {
  return (
    <div className="h-full flex items-center justify-center p-8">
      <div className="erp-card p-8 max-w-md w-full text-center flex flex-col items-center">
        <div className="w-16 h-16 bg-[var(--erp-fir-100)] border border-[var(--erp-fir-border)] text-[var(--erp-fir-text)] rounded-2xl flex items-center justify-center mb-5">
          <HardHat size={30} />
        </div>
        <h2 className="text-xl font-bold text-[var(--erp-text-primary)] tracking-tight mb-2">
          {title}
        </h2>
        <p className="text-sm text-[var(--erp-text-secondary)] leading-relaxed mb-5">
          {description}
        </p>
        <span className="text-xs font-semibold text-[var(--erp-tomato-600)]">
          Próximamente en NexaCore-ERP
        </span>
      </div>
    </div>
  );
};