import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { EmptyModule } from './components/EmptyModule';
import { Configuration } from './modules/Configuration';
import { Inventory } from './modules/Inventory';
import { Purchases } from './modules/Purchases';
import { Sales } from './modules/Sales';
import { Accounting } from './modules/Accounting';
import { Dashboard } from './modules/Dashboard';
import { Reports } from './modules/Reports';

export const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<string>('dashboard');

  const renderContent = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard />;
      case 'ventas':
        return <Sales />;
      case 'compras':
        return <Purchases />;
      case 'inventario':
        return <Inventory />;
      case 'contabilidad':
        return <Accounting />;
      case 'reportes':
        return <Reports />;
      case 'configuracion':
        return <Configuration />;
      default:
        return <EmptyModule title="Módulo en Preparación" />;
    }
  };

  return (
    <div className="flex h-screen clay-bg-primary overflow-hidden font-sans text-clay-text-primary clay-rounded" style={{ background: 'var(--clay-bg-primary)' }}>
      {/* Barra Lateral Colapsable - Claymorphism */}
      <Sidebar currentView={currentView} onViewChange={setCurrentView} />

      {/* Área Principal */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Barra Superior con Selector de Empresa Activa y Tasa */}
        <Header />

        {/* Contenido Dinámico */}
        <main className="flex-1 overflow-y-auto p-6 clay-rounded-md clay-hover:hover:shadow-lift transition-all duration-300">
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

export default App;