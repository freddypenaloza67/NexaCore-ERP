import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { EmptyModule } from './components/EmptyModule';
import { ActivationScreen } from './components/ActivationScreen';
import { Configuration } from './modules/Configuration';
import { Inventory } from './modules/Inventory';
import { Purchases } from './modules/Purchases';
import { Sales } from './modules/Sales';
import { Accounting } from './modules/Accounting';
import { Dashboard } from './modules/Dashboard';
import { Reports } from './modules/Reports';
import { POS } from './modules/POS';
import { getOrCreateMachineId } from './licensing/machineId';
import {
  loadAndValidateStoredLicense,
  clearStoredLicense,
  type LicenseValidationResult
} from './licensing/licenseValidator';

export const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<string>('pos');
  const [machineId] = useState<string>(() => getOrCreateMachineId());
  const [licenseState, setLicenseState] = useState<LicenseValidationResult>(() =>
    loadAndValidateStoredLicense(getOrCreateMachineId())
  );

  // Revalidación periódica offline (detecta si una licencia expira mientras la app está abierta)
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const next = loadAndValidateStoredLicense(machineId);
      setLicenseState((prev) =>
        prev.valid !== next.valid || prev.status !== next.status ? next : prev
      );
    }, 60_000);

    return () => window.clearInterval(intervalId);
  }, [machineId]);

  const handleDeactivateLicense = () => {
    clearStoredLicense();
    setLicenseState(loadAndValidateStoredLicense(machineId));
  };

  // Bloqueo total del ERP mientras no exista una licencia válida y activa
  if (!licenseState.valid) {
    return (
      <ActivationScreen
        machineId={machineId}
        initialResult={licenseState}
        onActivated={(result) => setLicenseState(result)}
      />
    );
  }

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
        return (
          <Configuration
            machineId={machineId}
            licenseState={licenseState}
            onDeactivateLicense={handleDeactivateLicense}
          />
        );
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
        <main
          className={`flex-1 ${
            currentView === 'pos'
              ? 'p-2.5 md:p-3 overflow-y-auto lg:overflow-hidden'
              : 'p-6 md:p-8 overflow-y-auto'
          }`}
        >
          <div className={currentView === 'pos' ? 'w-full h-full' : 'max-w-7xl mx-auto'}>
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;