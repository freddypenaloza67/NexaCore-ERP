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
import { POS } from './modules/POS';

export const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<string>('pos');

  const renderContent = () => {
    switch (currentView) {
      case 'pos':
        return <POS />;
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
    <div className="flex h-screen overflow-hidden bg-[var(--erp-bg-canvas)] text-[var(--erp-text-primary)]">
      {/* Barra Lateral Colapsable — Verde Abeto */}
      <Sidebar currentView={currentView} onViewChange={setCurrentView} />

      {/* Área Principal — Crema Clásica */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className={`flex-1 overflow-y-auto ${currentView === 'pos' ? 'p-4 md:p-5' : 'p-6 md:p-8'}`}>
          <div className={currentView === 'pos' ? 'w-full' : 'max-w-7xl mx-auto'}>
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;