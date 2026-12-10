import React, { useState } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  ShoppingBag,
  Package,
  BookOpen,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Circle
} from 'lucide-react';

interface SidebarProps {
  currentView: string;
  onViewChange: (view: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onViewChange }) => {
  const [collapsed, setCollapsed] = useState(false);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'ventas', label: 'Ventas', icon: ShoppingCart },
    { id: 'compras', label: 'Compras', icon: ShoppingBag },
    { id: 'inventario', label: 'Inventario', icon: Package },
    { id: 'contabilidad', label: 'Contabilidad', icon: BookOpen },
    { id: 'reportes', label: 'Reportes Fiscales', icon: FileText },
    { id: 'configuracion', label: 'Configuración', icon: Settings },
  ];

  return (
    <aside className={`clay-card h-screen flex flex-col select-none z-20 transition-all duration-300 ${collapsed ? 'w-20' : 'w-64'} clay-hover:hover:shadow-lift`}>
      {/* Brand Header - Claymorphism style */}
      <div className="h-20 px-6 flex items-center justify-between border-b border-clay-border">
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 clay-badge-clay-gold flex items-center justify-center shadow-inner">
              <ShieldCheck size={22} />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-clay-text-primary tracking-tight leading-none text-base">ContaOffice</span>
              <span className="text-[10px] text-clay-text-accent font-bold uppercase tracking-widest mt-0.5">Cloud VZ</span>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="mx-auto w-10 h-10 clay-badge-clay-gold flex items-center justify-center shadow-inner">
            <ShieldCheck size={22} />
          </div>
        )}
      </div>

      {/* Navigation - Claymorphism menu items */}
      <nav className="flex-1 px-3 py-4 space-y-1.5 mt-2">
        {menuItems.map((item) => {
          const isActive = currentView === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 clay-rounded-full font-semibold text-sm transition-all duration-300 ${
                isActive
                  ? 'bg-clay-bg-button text-white shadow-lift border border-clay-border-accent'
                  : 'text-clay-text-secondary hover:bg-clay-bg-hover hover:text-clay-text-primary hover:shadow-inner'
              }`}
              title={collapsed ? item.label : undefined}
            >
              <Icon size={20} className={isActive ? 'text-white' : 'text-clay-text-accent'} />
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && isActive && (
                <Circle size={6} className="ml-auto fill-white text-white" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer info */}
      <div className="p-4 border-t border-clay-border">
        {!collapsed ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-[10px] font-bold text-clay-text-muted uppercase tracking-wider">Sistema Cumplimiento</span>
            </div>
            <p className="text-[11px] text-clay-text-secondary font-medium">SENIAT & NIIF Venezuela</p>
            <p className="text-[10px] text-clay-text-muted">Versión 1.0.0</p>
          </div>
        ) : (
          <div className="flex justify-center">
            <button
              onClick={() => setCollapsed(false)}
              className="clay-button clay-rounded-full w-10 h-10 flex items-center justify-center"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>

      {/* Collapse button - floating clay button */}
      {!collapsed && (
        <button
          onClick={() => setCollapsed(true)}
          className="absolute -right-3 top-20 w-7 h-7 clay-button clay-rounded-full flex items-center justify-center shadow-inner"
        >
          <ChevronLeft size={14} />
        </button>
      )}
    </aside>
  );
};