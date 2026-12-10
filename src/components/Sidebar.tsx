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
    <aside className={`bg-white border-r border-slate-200 transition-all duration-300 flex flex-col select-none z-20 ${collapsed ? 'w-20' : 'w-64'}`}>
      {/* Brand Header */}
      <div className="h-20 px-6 flex items-center justify-between">
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-blue-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/20">
              <ShieldCheck size={22} />
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-slate-900 tracking-tight leading-none text-lg">ContaOffice</span>
              <span className="text-[10px] text-blue-600 font-bold uppercase tracking-widest mt-0.5">Cloud VZ</span>
            </div>
          </div>
        )}
        {collapsed && (
          <div className="mx-auto w-9 h-9 bg-blue-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/20">
            <ShieldCheck size={22} />
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-1 mt-2">
        {menuItems.map((item) => {
          const isActive = currentView === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl font-semibold text-sm transition-all duration-200 ${
                isActive
                  ? 'bg-blue-50 text-blue-700 shadow-sm'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
              }`}
              title={collapsed ? item.label : undefined}
            >
              <Icon size={20} className={isActive ? 'text-blue-600' : 'text-slate-400'} />
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && isActive && (
                <Circle size={6} className="ml-auto fill-blue-600 text-blue-600" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer info */}
      <div className="p-6 border-t border-slate-100">
        {!collapsed ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sistema Cumplimiento</span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">SENIAT & NIIF Venezuela</p>
            <p className="text-[10px] text-slate-400">Versión 1.0.0</p>
          </div>
        ) : (
          <div className="flex justify-center">
            <button
              onClick={() => setCollapsed(false)}
              className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>

      {!collapsed && (
        <button
          onClick={() => setCollapsed(true)}
          className="absolute -right-3 top-20 w-6 h-6 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-400 hover:text-blue-600 shadow-sm transition-all z-30"
        >
          <ChevronLeft size={14} />
        </button>
      )}
    </aside>
  );
};
