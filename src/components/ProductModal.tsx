import React, { useState, useEffect } from 'react';
import { X, Package } from 'lucide-react';
import type { Product } from '../types';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (product: Omit<Product, 'id'>) => void;
  currentRate: number;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  onClose,
  onSave,
  currentRate
}) => {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('General');
  const [priceUsd, setPriceUsd] = useState('');
  const [stock, setStock] = useState('');
  const [unit, setUnit] = useState('Unid');

  useEffect(() => {
    if (isOpen) {
      setCode(`PROD-${Math.floor(100 + Math.random() * 900)}`);
      setName('');
      setCategory('General');
      setPriceUsd('');
      setStock('');
      setUnit('Unid');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      category: category.trim(),
      priceUsd: parseFloat(priceUsd) || 0,
      stock: parseFloat(stock) || 0,
      unit: unit.trim()
    });
    onClose();
  };

  const calculatedBs = (parseFloat(priceUsd) || 0) * currentRate;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-100 animate-in fade-in zoom-in duration-200">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Package size={20} className="text-blue-400" />
            <h2 className="font-bold text-base">Registrar Nuevo Producto / Servicio</h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Código SKU *
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-slate-900 font-bold text-xs bg-slate-50 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Categoría *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-slate-900 font-bold text-xs bg-white outline-none cursor-pointer"
              >
                <option value="Alimentos">Alimentos</option>
                <option value="Tecnología">Tecnología</option>
                <option value="Servicios">Servicios</option>
                <option value="General">General</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Nombre del Producto o Servicio *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Harina de Trigo 1Kg"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-slate-900 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Precio USD ($) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2 text-slate-400 font-bold text-xs">$</span>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={priceUsd}
                  onChange={(e) => setPriceUsd(e.target.value)}
                  className="w-full pl-8 pr-3.5 py-2 border border-slate-200 rounded-xl text-slate-900 font-bold text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <p className="text-[10px] text-emerald-700 font-bold mt-1">
                Equivalente: Bs. {calculatedBs.toFixed(2)}
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Existencia Inicial *
              </label>
              <input
                type="number"
                step="1"
                required
                placeholder="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-slate-900 font-bold text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Unidad de Medida
            </label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-slate-900 text-xs bg-white outline-none cursor-pointer"
            >
              <option value="Unid">Unidades (Unid)</option>
              <option value="Kg">Kilogramos (Kg)</option>
              <option value="Litros">Litros (Litros)</option>
              <option value="Metros">Metros (Mts)</option>
              <option value="Servicio">Servicio (Serv)</option>
            </select>
          </div>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-bold rounded-xl hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all"
            >
              Guardar Producto
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
