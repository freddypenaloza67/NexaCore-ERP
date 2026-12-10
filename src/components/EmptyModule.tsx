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
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm flex flex-col items-center">
        <div className="w-16 h-16 bg-blue-50 border border-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mb-5 shadow-xs">
          <HardHat size={32} />
        </div>
        <h2 className="text-xl font-bold text-slate-800 tracking-tight mb-2">
          {title}
        </h2>
        <p className="text-sm text-slate-500 leading-relaxed mb-6">
          {description}
        </p>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 text-slate-600 rounded-full text-xs font-semibold">
          <Sparkles size={14} className="text-blue-500" />
          <span>Fase 2 / 3 en preparación</span>
        </div>
      </div>
    </div>
  );
};
