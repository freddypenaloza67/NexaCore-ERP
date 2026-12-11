import React, { useState } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  ShoppingBag,
  Package,
  BookOpen,
  FileText,
  Settings,
  ChevronLeft,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';

interface SidebarProps {
  currentView: string;
  onViewChange: (view: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onViewChange }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [hoverExpanded, setHoverExpanded] = useState(false);
  const [suppressedId, setSuppressedId] = useState<string | null>(null);

  const isExpanded = !collapsed || hoverExpanded;

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'pos', label: 'Punto de Venta', icon: ShoppingCart },
    { id: 'ventas', label: 'Ventas', icon: Receipt },
    { id: 'compras', label: 'Compras', icon: ShoppingBag },
    { id: 'inventario', label: 'Inventario', icon: Package },
    { id: 'contabilidad', label: 'Contabilidad', icon: BookOpen },
    { id: 'reportes', label: 'Reportes Fiscales', icon: FileText },
    { id: 'configuracion', label: 'Configuración', icon: Settings },
  ];

  const handleSelectItem = (id: string) => {
    onViewChange(id);
    setCollapsed(true);
    setHoverExpanded(false);
    setSuppressedId(id);
  };

  const handleIconHover = (id: string) => {
    if (collapsed && suppressedId !== id) {
      setHoverExpanded(true);
    }
  };

  return (
    <aside
      onMouseLeave={() => {
        setHoverExpanded(false);
        setSuppressedId(null);
      }}
      className={`relative h-screen flex flex-col select-none z-20 transition-all duration-200 bg-[var(--erp-fir-900)] text-[var(--erp-fir-on-dark)] border-r border-white/10 shrink-0 ${
        isExpanded ? 'w-64' : 'w-20'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/10 overflow-hidden shrink-0">
        {isExpanded ? (
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-10 h-10 rounded-xl bg-[#235741] border border-white/15 flex items-center justify-center shrink-0">
              <ShieldCheck size={20} className="text-[#F7F1E3]" />
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[var(--erp-tomato-500)] ring-2 ring-[var(--erp-fir-900)]"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-extrabold tracking-tight leading-none text-base text-[#F7F1E3] truncate whitespace-nowrap">
                NexaCore-ERP
              </span>
              <span className="text-[11px] text-[#B7D8C5] font-medium mt-1 truncate whitespace-nowrap">
                Gestión Fiscal & Contable
              </span>
            </div>
          </div>
        ) : (
          <div className="relative mx-auto w-10 h-10 rounded-xl bg-[#235741] border border-white/15 flex items-center justify-center shrink-0">
            <ShieldCheck size={20} className="text-[#F7F1E3]" />
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[var(--erp-tomato-500)] ring-2 ring-[var(--erp-fir-900)]"
            />
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto overflow-x-hidden">
        {menuItems.map((item) => {
          const isActive = currentView === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectItem(item.id)}
              onMouseEnter={() => handleIconHover(item.id)}
              className={`w-full flex items-center ${
                isExpanded ? 'gap-3 px-3.5' : 'justify-center px-2'
              } py-2.5 rounded-xl font-semibold text-sm transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#235741] text-[#FFFDF8] border border-white/15'
                  : 'text-[#C8DFD1] hover:bg-white/8 hover:text-[#FFFDF8] border border-transparent'
              }`}
              title={!isExpanded ? item.label : undefined}
            >
              <span
                onMouseEnter={() => handleIconHover(item.id)}
                className="flex items-center justify-center shrink-0"
              >
                <Icon
                  size={19}
                  className={`shrink-0 ${
                    isActive ? 'text-[var(--erp-tomato-500)]' : 'text-[#9EC7B0]'
                  }`}
                />
              </span>
              {isExpanded && <span className="truncate whitespace-nowrap">{item.label}</span>}
              {isExpanded && isActive && (
                <span
                  aria-hidden="true"
                  className="ml-auto w-2 h-2 rounded-full bg-[var(--erp-tomato-500)] shrink-0"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer info */}
      <div className="p-3.5 border-t border-white/10 overflow-hidden shrink-0">
        {isExpanded ? (
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shrink-0 border border-white/20 shadow-sm overflow-hidden">
              <img
                src="/assets/aistudio/image_e247f22f.png"
                alt="AITech Soluciones"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="text-xs font-bold text-[#F7F1E3] tracking-tight truncate whitespace-nowrap">
              AITech Soluciones
            </span>
          </div>
        ) : (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                setCollapsed(false);
                setHoverExpanded(false);
                setSuppressedId(null);
              }}
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/15 text-[#F7F1E3] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Fijar menú expandido"
              title="Fijar menú abierto"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>

      {/* Collapse button */}
      {isExpanded && (
        <button
          type="button"
          onClick={() => {
            setCollapsed(true);
            setHoverExpanded(false);
            setSuppressedId('toggle');
          }}
          className="absolute -right-3.5 top-16 w-7 h-7 rounded-full bg-[var(--erp-bg-surface)] border border-[var(--erp-border-strong)] text-[var(--erp-text-primary)] hover:bg-[var(--erp-bg-hover)] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
          aria-label="Colapsar menú"
        >
          <ChevronLeft size={14} />
        </button>
      )}
    </aside>
  );
};