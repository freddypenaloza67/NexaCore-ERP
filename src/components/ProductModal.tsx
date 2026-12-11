import React, { useState, useEffect } from 'react';
import { X, Package, Save, RefreshCw, AlertCircle } from 'lucide-react';
import { useApp } from '../AppContext';
import type { Product } from '../types';
import { allocateSingleUniqueSku } from '../utils/sku';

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
  const { state } = useApp();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [costUsd, setCostUsd] = useState(0);
  const [priceUsd, setPriceUsd] = useState(0);
  const [stock, setStock] = useState(0);
  const [unit, setUnit] = useState('Unid');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const latestKnownCodesRef = React.useRef<string[]>([]);
  useEffect(() => {
    latestKnownCodesRef.current = [
      ...state.products.map(p => p.code),
      ...state.purchases.flatMap(p => p.items.map(i => i.sku || ''))
    ];
  }, [state.products, state.purchases]);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    if (initialProduct) {
      setCode(initialProduct.code);
      setName(initialProduct.name);
      setCategory(initialProduct.category);
      setCostUsd(initialProduct.costUsd ?? 0);
      setPriceUsd(initialProduct.priceUsd);
      setStock(initialProduct.stock);
      setUnit(initialProduct.unit);
    } else {
      setCode(allocateSingleUniqueSku(latestKnownCodesRef.current));
      setName('');
      setCategory('General');
      setCostUsd(0);
      setPriceUsd(0);
      setStock(0);
      setUnit('Unid');
    }
  }, [initialProduct, isOpen]);

  if (!isOpen) return null;

  const handleRegenerateSku = () => {
    const knownCodes = [
      ...state.products.map(p => p.code),
      ...state.purchases.flatMap(p => p.items.map(i => i.sku || '')),
      code
    ];
    setCode(allocateSingleUniqueSku(knownCodes));
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = code.trim();
    if (!trimmedCode) {
      setErrorMsg('El SKU o código de barras es obligatorio.');
      return;
    }

    const duplicate = state.products.find(
      p => p.code.trim().toUpperCase() === trimmedCode.toUpperCase() && p.id !== initialProduct?.id
    );
    if (duplicate) {
      setErrorMsg(`El código "${trimmedCode}" ya pertenece a "${duplicate.name}". Usa otro código de barras o genera un nuevo SKU.`);
      return;
    }

    if (initialProduct) {
      onSave({
        ...initialProduct,
        code: trimmedCode,
        name: name.trim(),
        category: category.trim() || 'General',
        costUsd,
        priceUsd,
        stock,
        unit: unit.trim() || 'Unid'
      });
    } else {
      onSave({
        code: trimmedCode,
        name: name.trim(),
        category: category.trim() || 'General',
        costUsd,
        priceUsd,
        stock,
        unit: unit.trim() || 'Unid'
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/45 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="erp-modal w-full max-w-md overflow-hidden">
        <div className="erp-modal-header px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Package size={20} className="text-[var(--erp-tomato-500)]" />
            <h2 className="font-bold text-base">
              {initialProduct ? 'Editar Producto' : 'Nuevo Producto'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/75 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)]">
                SKU / Código de Barras *
              </label>
              <button
                type="button"
                onClick={handleRegenerateSku}
                className="text-[11px] font-bold text-[var(--erp-fir-text)] hover:underline cursor-pointer flex items-center gap-1"
              >
                <RefreshCw size={11} />
                <span>Generar SKU único</span>
              </button>
            </div>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              className="erp-input font-mono font-bold"
              placeholder="SKU-00001 o escanear código de barras"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
              Descripción / Nombre *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="erp-input"
              placeholder="Ej: Aceite de Maíz 1L"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
              Categoría
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="erp-input"
              placeholder="Ej: Alimentos"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                Costo Und. USD
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-[var(--erp-text-muted)] font-bold text-xs">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={costUsd}
                  onChange={(e) => setCostUsd(parseFloat(e.target.value) || 0)}
                  className="erp-input text-right font-mono font-bold pl-8"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                Precio Venta USD *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-[var(--erp-text-muted)] font-bold text-xs">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={priceUsd}
                  onChange={(e) => setPriceUsd(parseFloat(e.target.value) || 0)}
                  className="erp-input text-right font-mono font-bold pl-8"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                Stock
              </label>
              <input
                type="number"
                step="0.01"
                value={stock}
                onChange={(e) => setStock(parseFloat(e.target.value) || 0)}
                className="erp-input text-right font-mono font-bold"
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                Unidad de Medida
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="erp-input"
                placeholder="Ej: Unid, Kg, Litros"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-2.5 bg-[var(--erp-tomato-100)] border border-[var(--erp-tomato-border)] text-[var(--erp-tomato-700)] rounded-xl text-xs font-semibold flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-[var(--erp-border)]">
            <button
              type="button"
              onClick={onClose}
              className="erp-btn-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="erp-btn-primary"
            >
              <Save size={15} />
              Guardar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};