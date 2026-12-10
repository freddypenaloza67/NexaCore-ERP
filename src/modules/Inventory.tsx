import React, { useState } from 'react';
import {
  Plus,
  Search,
  ArrowUpRight,
  ArrowDownLeft,
  DollarSign,
  Boxes,
  Tag
} from 'lucide-react';
import { useApp } from '../AppContext';
import { formatMoney } from '../utils/formatters';
import { ProductModal } from '../components/ProductModal';

export const Inventory: React.FC = () => {
  const { state, addProduct } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Filtrado de productos
  const filteredProducts = state.products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          product.code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'Todas' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Totales de valorización del inventario
  const totalItems = state.products.reduce((acc, p) => acc + p.stock, 0);
  const totalValueUsd = state.products.reduce((acc, p) => acc + (p.stock * p.priceUsd), 0);
  const totalValueBs = totalValueUsd * state.exchangeRate.rate;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 bg-slate-50/50 min-h-full">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/60 pb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Gestión de Inventario y Existencias
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Kardex bimonetario y control de stock valorado según tasa oficial del día.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-md shadow-blue-600/15 transition-all cursor-pointer"
        >
          <Plus size={16} />
          <span>Registrar Nuevo Producto</span>
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Total Artículos</span>
            <span className="text-2xl font-black text-slate-900 mt-1 block">{totalItems} <span className="text-xs font-medium text-slate-400">Unids</span></span>
          </div>
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
            <Boxes size={24} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Valoración Total ($ USD)</span>
            <span className="text-2xl font-black text-slate-900 mt-1 block">{formatMoney(totalValueUsd, 'USD')}</span>
          </div>
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
            <DollarSign size={24} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Valoración Total (Bs.)</span>
            <span className="text-2xl font-black text-slate-900 mt-1 block">{formatMoney(totalValueBs, 'BS')}</span>
          </div>
          <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center">
            <Tag size={24} />
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por código o nombre..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200/80 rounded-xl text-xs text-slate-800 font-medium focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-bold text-slate-400">Categoría:</span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-white border border-slate-200/80 rounded-xl px-4 py-2 text-xs font-bold text-slate-700 outline-none cursor-pointer"
          >
            <option value="Todas">Todas las categorías</option>
            <option value="Alimentos">Alimentos</option>
            <option value="Tecnología">Tecnología</option>
            <option value="Servicios">Servicios</option>
            <option value="General">General</option>
          </select>
        </div>
      </div>

      {/* Inventory Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                <th className="py-4 px-6">Código / SKU</th>
                <th className="py-4 px-6">Producto / Descripción</th>
                <th className="py-4 px-6">Categoría</th>
                <th className="py-4 px-6 text-right">Existencia</th>
                <th className="py-4 px-6 text-right">Precio USD ($)</th>
                <th className="py-4 px-6 text-right">Precio BCV (Bs.)</th>
                <th className="py-4 px-6 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredProducts.map((product) => {
                const priceBs = product.priceUsd * state.exchangeRate.rate;
                return (
                  <tr key={product.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-6 font-mono font-bold text-xs text-slate-700">
                      {product.code}
                    </td>
                    <td className="py-4 px-6">
                      <div className="font-bold text-slate-900 leading-snug">{product.name}</div>
                      <span className="text-[10px] text-slate-400">Unidad: {product.unit}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-semibold">
                        {product.category}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right font-extrabold text-slate-900">
                      {product.stock} <span className="text-xs font-normal text-slate-400">{product.unit}</span>
                    </td>
                    <td className="py-4 px-6 text-right font-extrabold text-slate-900">
                      {formatMoney(product.priceUsd, 'USD')}
                    </td>
                    <td className="py-4 px-6 text-right font-extrabold text-emerald-800">
                      {formatMoney(priceBs, 'BS')}
                    </td>
                    <td className="py-4 px-6 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button className="p-1.5 hover:bg-emerald-50 text-slate-400 hover:text-emerald-600 rounded-lg transition-colors" title="Entrada">
                          <ArrowDownLeft size={16} />
                        </button>
                        <button className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg transition-colors" title="Salida">
                          <ArrowUpRight size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ProductModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={addProduct}
        currentRate={state.exchangeRate.rate}
      />
    </div>
  );
};
