import React, { useState, useEffect } from 'react';
import { X, Package, Save, TrendingUp } from 'lucide-react';
import type { Product } from '../types';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (product: Omit<Product, 'id'> | Product) => void;
  initialProduct?: Product | null;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialProduct
}) => {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [priceUsd, setPriceUsd] = useState(0);
  const [stock, setStock] = useState(0);
  const [unit, setUnit] = useState('Unid');

  useEffect(() => {
    if (initialProduct) {
      setCode(initialProduct.code);
      setName(initialProduct.name);
      setCategory(initialProduct.category);
      setPriceUsd(initialProduct.priceUsd);
      setStock(initialProduct.stock);
      setUnit(initialProduct.unit);
    } else {
      setCode('');
      setName('');
      setCategory('');
      setPriceUsd(0);
      setStock(0);
      setUnit('Unid');
    }
  }, [initialProduct, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (initialProduct) {
      onSave({
        ...initialProduct,
        code: code.trim(),
        name: name.trim(),
        category: category.trim(),
        priceUsd,
        stock,
        unit
      });
    } else {
      onSave({
        code: code.trim(),
        name: name.trim(),
        category: category.trim(),
        priceUsd,
        stock,
        unit
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
      <div className="clay-card clay-rounded clay-hover:hover:shadow-lift transition-all duration-300 w-full max-w-md clay-rounded-md">
        <div className="border-b border-clay-border bg-clay-bg-accent px-6 py-4 flex items-center justify-between rounded-t-[2.5rem]">
          <div className="flex items-center gap-2.5">
            <Package size={20} className="text-clay-text-accent" />
            <h2 className="font-bold text-base text-clay-text-primary">
              {initialProduct ? 'Editar Producto' : 'Nuevo Producto'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-clay-text-muted hover:text-clay-text-primary p-1 rounded-full hover:bg-clay-bg-hover transition-all"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
              Código
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="clay-input clay-rounded-md"
              placeholder="Ej: PROD-001"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
              Nombre *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="clay-input clay-rounded-md"
              placeholder="Ej: Aceite de Maíz"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
              Categoría
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="clay-input clay-rounded-md"
              placeholder="Ej: Alimentos"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
                Precio USD *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-clay-text-muted font-bold text-xs">$</span>
                <input
                  type="number"
                  step="0.01"
                  value={priceUsd}
                  onChange={(e) => setPriceUsd(parseFloat(e.target.value) || 0)}
                  className="clay-input clay-rounded-md text-right font-bold text-lg pl-8 pr-4 py-2.5 w-full"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
                Stock
              </label>
              <input
                type="number"
                value={stock}
                onChange={(e) => setStock(parseInt(e.target.value) || 0)}
                className="clay-input clay-rounded-md text-right font-bold text-lg w-full"
                placeholder="0"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-clay-text-accent uppercase tracking-wider mb-2">
              Unidad de Medida
            </label>
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="clay-input clay-rounded-md"
              placeholder="Ej: Unid, Kg, Litros"
            />
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-clay-border">
            <button
              type="button"
              onClick={onClose}
              className="clay-button clay-rounded-full px-4 py-2 text-sm font-bold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="clay-button clay-rounded-full px-5 py-2 bg-clay-bg-button text-white font-bold text-sm shadow-lift"
            >
              <Save size={16} className="mr-2" />
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};