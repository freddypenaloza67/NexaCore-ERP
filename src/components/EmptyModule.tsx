import React from 'react';
import { HardHat, Sparkles } from 'lucide-react';

interface EmptyModuleProps {
  title: string;
  description?: string;
}

export const EmptyModule: React.FC<EmptyModuleProps> = ({
  title,
  description = "Este módulo está planificado para las siguientes fases del desarrollo según el roadmap fiscal y contable."
}) => {
  return (
    <div className="h-full flex items-center justify-center p-8">
      <div className="clay-card clay-rounded clay-hover:hover:shadow-lift transition-all duration-300 max-w-md w-full text-center flex flex-col items-center">
        <div className="w-16 h-16 bg-clay-bg-accent border border-clay-border-accent text-clay-text-accent clay-rounded-xl flex items-center justify-center mb-5 shadow-inner">
          <HardHat size={32} />
        </div>
        <h2 className="text-xl font-bold text-clay-text-primary tracking-tight mb-2">
          {title}
        </h2>
        <p className="text-sm text-clay-text-secondary leading-relaxed mb-6">
          {description}
        </p>
        <div className="clay-badge clay-rounded-full flex items-center gap-2 px-3 py-1.5 clay-hover:hover:shadow-lift transition-all duration-300">
          <Sparkles size={14} className="text-clay-text-accent" />
          <span className="text-xs font-semibold">Fase 2 / 3 en preparación</span>
        </div>
      </div>
    </div>
  );
};