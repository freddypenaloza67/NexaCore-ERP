import React, { useState } from 'react';
import {
  Plus,
  Search,
  DollarSign,
  Boxes,
  Tag,
  Edit3
} from 'lucide-react';
import { useApp } from '../AppContext';
import type { Product } from '../types';
import { formatMoney } from '../utils/formatters';
import { ProductModal } from '../components/ProductModal';

export const Inventory: React.FC = () => {
  const { state, addProduct, updateProduct } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const filteredProducts = state.products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          product.code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'Todas' || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const totalItems = state.products.reduce((acc, p) => acc + p.stock, 0);
  const totalValueUsd = state.products.reduce((acc, p) => acc + (p.stock * p.priceUsd), 0);
  const totalValueBs = totalValueUsd * state.exchangeRate.rate;

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--erp-border)] pb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--erp-text-primary)] tracking-tight">
            Gestión de Inventario y Existencias
          </h1>
          <p className="text-sm text-[var(--erp-text-secondary)] mt-1">
            Kardex bimonetario y control de stock valorado según tasa oficial del día.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingProduct(null);
            setIsModalOpen(true);
          }}
          className="erp-btn-primary self-start md:self-auto"
        >
          <Plus size={16} />
          <span>Registrar Nuevo Producto</span>
        </button>
      </div>

      {/* Tarjetas de métricas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="erp-card p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[var(--erp-text-secondary)] block">Total Artículos</span>
            <span className="text-2xl font-extrabold font-mono tabular-nums text-[var(--erp-text-primary)] mt-1 block">
              {totalItems}{' '}
              <span className="text-xs font-sans font-medium text-[var(--erp-text-muted)]">Unids</span>
            </span>
          </div>
          <div className="w-12 h-12 bg-[var(--erp-fir-100)] text-[var(--erp-fir-text)] rounded-xl flex items-center justify-center shrink-0">
            <Boxes size={22} />
          </div>
        </div>

        <div className="erp-card p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[var(--erp-text-secondary)] block">Valoración Total ($ USD)</span>
            <span className="text-2xl font-extrabold font-mono tabular-nums text-[var(--erp-fir-text)] mt-1 block">
              {formatMoney(totalValueUsd, 'USD')}
            </span>
          </div>
          <div className="w-12 h-12 bg-[var(--erp-fir-100)] text-[var(--erp-fir-text)] rounded-xl flex items-center justify-center shrink-0">
            <DollarSign size={22} />
          </div>
        </div>

        <div className="erp-card p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-[var(--erp-text-secondary)] block">Valoración Total (Bs.)</span>
            <span className="text-2xl font-extrabold font-mono tabular-nums text-[var(--erp-text-primary)] mt-1 block">
              {formatMoney(totalValueBs, 'BS')}
            </span>
          </div>
          <div className="w-12 h-12 bg-[var(--erp-tomato-100)] text-[var(--erp-tomato-600)] rounded-xl flex items-center justify-center shrink-0">
            <Tag size={22} />
          </div>
        </div>
      </div>

      {/* Filtros y búsqueda */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3.5 top-3 text-[var(--erp-text-muted)]" />
          <input
            type="text"
            placeholder="Buscar por código o nombre..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="erp-input pl-10 text-xs"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs font-bold text-[var(--erp-text-secondary)] whitespace-nowrap">Categoría:</span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="erp-select text-xs font-bold cursor-pointer w-auto"
          >
            <option value="Todas">Todas las categorías</option>
            <option value="Alimentos">Alimentos</option>
            <option value="Tecnología">Tecnología</option>
            <option value="Servicios">Servicios</option>
            <option value="General">General</option>
          </select>
        </div>
      </div>

      {/* Tabla de Inventario */}
      <div className="erp-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--erp-border)] text-[11px] font-bold text-[var(--erp-text-secondary)] bg-[var(--erp-bg-surface-alt)]">
                <th className="py-3.5 px-5">SKU / Cód. Barras</th>
                <th className="py-3.5 px-5">Producto / Descripción</th>
                <th className="py-3.5 px-5">Categoría</th>
                <th className="py-3.5 px-5 text-right">Existencia</th>
                <th className="py-3.5 px-5 text-right">Costo Und. ($)</th>
                <th className="py-3.5 px-5 text-right">P. Venta ($)</th>
                <th className="py-3.5 px-5 text-right">P. Venta (Bs.)</th>
                <th className="py-3.5 px-5 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--erp-border)] text-sm">
              {filteredProducts.map((product) => {
                const priceBs = product.priceUsd * state.exchangeRate.rate;
                return (
                  <tr key={product.id} className="hover:bg-[var(--erp-bg-hover)]/45 transition-colors">
                    <td className="py-3.5 px-5 font-mono font-bold text-xs text-[var(--erp-text-secondary)]">
                      {product.code}
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-[var(--erp-text-primary)] leading-snug">{product.name}</div>
                      <span className="text-xs text-[var(--erp-text-muted)]">Unidad: {product.unit}</span>
                    </td>
                    <td className="py-3.5 px-5 text-xs font-semibold text-[var(--erp-text-secondary)]">
                      {product.category}
                    </td>
                    <td className="py-3.5 px-5 text-right font-bold font-mono tabular-nums text-[var(--erp-text-primary)]">
                      {product.stock}{' '}
                      <span className="text-xs font-sans font-normal text-[var(--erp-text-muted)]">{product.unit}</span>
                    </td>
                    <td className="py-3.5 px-5 text-right font-mono tabular-nums text-xs text-[var(--erp-text-secondary)]">
                      {product.costUsd !== undefined ? formatMoney(product.costUsd, 'USD') : '—'}
                    </td>
                    <td className="py-3.5 px-5 text-right font-bold font-mono tabular-nums text-[var(--erp-text-primary)]">
                      {formatMoney(product.priceUsd, 'USD')}
                    </td>
                    <td className="py-3.5 px-5 text-right font-bold font-mono tabular-nums text-[var(--erp-fir-text)]">
                      {formatMoney(priceBs, 'BS')}
                    </td>
                    <td className="py-3.5 px-5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProduct(product);
                            setIsModalOpen(true);
                          }}
                          className="p-1.5 hover:bg-[var(--erp-fir-100)] text-[var(--erp-text-muted)] hover:text-[var(--erp-fir-text)] rounded-lg transition-colors cursor-pointer"
                          title="Editar producto, SKU o precio"
                        >
                          <Edit3 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredProducts.length === 0 && (
          <div className="p-8 text-center text-[var(--erp-text-muted)]">
            <Boxes size={32} className="mx-auto mb-2 opacity-60" />
            <p className="text-xs">No se encontraron productos con ese criterio</p>
          </div>
        )}
      </div>

      <ProductModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingProduct(null);
        }}
        initialProduct={editingProduct}
        onSave={(prodData) => {
          if ('id' in prodData) {
            updateProduct(prodData);
          } else {
            addProduct(prodData);
          }
        }}
      />
    </div>
  );
};
