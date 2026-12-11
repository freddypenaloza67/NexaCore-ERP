import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Plus,
  Trash2,
  Calculator,
  FileText,
  AlertCircle,
  Upload,
  Sparkles,
  Loader2,
  CheckCircle2,
  Eye,
  UserPlus,
  FileImage,
  RotateCcw,
  RefreshCw,
  Boxes
} from 'lucide-react';
import { useApp } from '../AppContext';
import type { PurchaseItem, PurchaseInvoice, PurchasePackageType } from '../types';
import { formatMoney, round2 } from '../utils/formatters';
import { allocateSingleUniqueSku, allocateUniqueSkus } from '../utils/sku';
import {
  unlockNotificationAudio,
  playInvoiceReadySound,
  playInvoiceErrorSound
} from '../utils/sound';

const PACKAGE_TYPE_OPTIONS: { value: PurchasePackageType; label: string; unitLabel: string }[] = [
  { value: 'unidad', label: 'Unidad', unitLabel: 'Unid' },
  { value: 'kg', label: 'Kilos (Kg)', unitLabel: 'Kg' },
  { value: 'display', label: 'Display', unitLabel: 'Unid' },
  { value: 'caja', label: 'Caja', unitLabel: 'Unid' },
  { value: 'bulto', label: 'Bulto', unitLabel: 'Unid' },
  { value: 'paquete', label: 'Paquete', unitLabel: 'Unid' },
  { value: 'litro', label: 'Litros', unitLabel: 'Litros' },
  { value: 'docena', label: 'Docena', unitLabel: 'Unid' },
  { value: 'servicio', label: 'Servicio / Gasto', unitLabel: 'Serv' }
];

interface PurchaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (purchase: Omit<PurchaseInvoice, 'id'>, syncInventory?: boolean) => void;
  initialPurchase?: PurchaseInvoice | null;
  startWithAiUpload?: boolean;
}

interface DetectedSupplierDraft {
  name: string;
  rif: string;
  address: string;
  phone: string;
}

interface ParsedApiResponse {
  supplierName: string;
  supplierRif: string;
  supplierAddress: string;
  supplierPhone: string;
  invoiceNumber: string;
  controlNumber: string;
  date: string;
  documentType: 'compra' | 'nota_debito' | 'nota_credito';
  currency: 'USD' | 'BS';
  detectedExchangeRate: number;
  items: {
    barcode?: string;
    description: string;
    packageType?: PurchasePackageType;
    unitsPerPackage?: number;
    quantity: number;
    unitPriceUsd: number;
    unitCostUsd?: number;
    unitPriceOriginal: number;
    ivaRate: 'general' | 'reduced' | 'exempt';
  }[];
  notes: string;
  error?: string;
}

export const PurchaseModal: React.FC<PurchaseModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialPurchase,
  startWithAiUpload = false
}) => {
  const { state, addSupplier } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [supplierId, setSupplierId] = useState('');
  const [date, setDate] = useState('');
  const [controlNumber, setControlNumber] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [type, setType] = useState<'compra' | 'nota_debito' | 'nota_credito'>('compra');
  const [items, setItems] = useState<PurchaseItem[]>([]);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [syncToInventory, setSyncToInventory] = useState(true);
  const [defaultMarginPct, setDefaultMarginPct] = useState('30');

  const [itemSku, setItemSku] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemPackageType, setItemPackageType] = useState<PurchasePackageType>('unidad');
  const [itemUnitsPerPackage, setItemUnitsPerPackage] = useState('1');
  const [itemQty, setItemQty] = useState('');
  const [itemPriceUsd, setItemPriceUsd] = useState('');
  const [itemSalePriceUsd, setItemSalePriceUsd] = useState('');
  const [itemMarginPct, setItemMarginPct] = useState('30');
  const [itemIvaRate, setItemIvaRate] = useState<'general' | 'reduced' | 'exempt'>('general');

  // Borradores de texto para edición decimal fluida en la tabla
  const [salePriceDrafts, setSalePriceDrafts] = useState<Record<string, string>>({});
  const [marginDrafts, setMarginDrafts] = useState<Record<string, string>>({});
  const [unitPriceDrafts, setUnitPriceDrafts] = useState<Record<string, string>>({});
  const [qtyDrafts, setQtyDrafts] = useState<Record<string, string>>({});

  // Estado de carga y lectura IA (Imagen o PDF)
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<{
    currency: 'USD' | 'BS';
    detectedRate: number;
    notes: string;
  } | null>(null);
  const [detectedSupplier, setDetectedSupplier] = useState<DetectedSupplierDraft | null>(null);
  const [uploadedFile, setUploadedFile] = useState<{
    name: string;
    mimeType: string;
    dataUrl: string;
  } | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Creación rápida manual de proveedor dentro del modal
  const [showQuickSupplierForm, setShowQuickSupplierForm] = useState(false);
  const [quickSupplierName, setQuickSupplierName] = useState('');
  const [quickSupplierRif, setQuickSupplierRif] = useState('');
  const [quickSupplierRetIva, setQuickSupplierRetIva] = useState('75');
  const [quickSupplierRetIslr, setQuickSupplierRetIslr] = useState('1');

  const latestKnownCodesRef = useRef<string[]>([]);
  useEffect(() => {
    latestKnownCodesRef.current = [
      ...state.products.map(p => p.code),
      ...state.purchases.flatMap(p => p.items.map(i => i.sku || ''))
    ];
  }, [state.products, state.purchases]);

  useEffect(() => {
    if (!isOpen) return;
    const knownCodes = latestKnownCodesRef.current;

    if (initialPurchase) {
      setSupplierId(initialPurchase.supplierId);
      setDate(initialPurchase.date.split('T')[0]);
      setControlNumber(initialPurchase.controlNumber);
      setInvoiceNumber(initialPurchase.invoiceNumber);
      setType(initialPurchase.type);
      setItems(initialPurchase.items);
      setSyncToInventory(false);
    } else {
      const today = new Date().toISOString().split('T')[0];
      setSupplierId('');
      setDate(today);
      setControlNumber('');
      setInvoiceNumber('');
      setType('compra');
      setItems([]);
      setSyncToInventory(true);
    }

    setItemSku(allocateSingleUniqueSku(knownCodes));
    setItemDesc('');
    setItemPackageType('unidad');
    setItemUnitsPerPackage('1');
    setItemQty('');
    setItemPriceUsd('');
    setItemSalePriceUsd('');
    setItemMarginPct('30');
    setItemIvaRate('general');
    setSalePriceDrafts({});
    setMarginDrafts({});
    setUnitPriceDrafts({});
    setQtyDrafts({});
    setSaveFeedback(null);
    setAiLoading(false);
    setAiError(null);
    setAiSummary(null);
    setDetectedSupplier(null);
    setUploadedFile(null);
    setShowPreview(false);
    setShowQuickSupplierForm(false);
    setQuickSupplierName('');
    setQuickSupplierRif('');
    setQuickSupplierRetIva('75');
    setQuickSupplierRetIslr('1');

    if (startWithAiUpload && !initialPurchase) {
      const t = window.setTimeout(() => {
        fileInputRef.current?.click();
      }, 120);
      return () => window.clearTimeout(t);
    }
  }, [initialPurchase, isOpen, startWithAiUpload]);

  if (!isOpen) return null;

  const calculateTotals = () => {
    const taxRates = state.taxRates;
    let baseGeneral = 0;
    let baseReduced = 0;
    let baseExempt = 0;
    let ivaGeneral = 0;
    let ivaReduced = 0;

    items.forEach(item => {
      const lineTotal = item.quantity * item.unitPriceUsd;
      if (item.ivaRate === 'general') {
        baseGeneral += lineTotal;
        ivaGeneral += lineTotal * (taxRates.general / 100);
      } else if (item.ivaRate === 'reduced') {
        baseReduced += lineTotal;
        ivaReduced += lineTotal * (taxRates.reduced / 100);
      } else {
        baseExempt += lineTotal;
      }
    });

    const totalIva = ivaGeneral + ivaReduced;
    const totalAmountUsd = baseGeneral + baseReduced + baseExempt + totalIva;
    const totalAmountBs = totalAmountUsd * state.exchangeRate.rate;

    const supplier = state.suppliers.find(s => s.id === supplierId);
    const withholdingIvaRate = supplier?.withholdingIvaRate ?? 75;
    const withholdingIslrRate = supplier?.withholdingIslrRate ?? 0;
    const withholdingIva = totalIva * (withholdingIvaRate / 100);
    const withholdingIslr = (baseGeneral + baseReduced + baseExempt) * (withholdingIslrRate / 100);

    return {
      baseGeneral: round2(baseGeneral),
      baseReduced: round2(baseReduced),
      baseExempt: round2(baseExempt),
      ivaGeneral: round2(ivaGeneral),
      ivaReduced: round2(ivaReduced),
      totalIva: round2(totalIva),
      totalAmountUsd: round2(totalAmountUsd),
      totalAmountBs: round2(totalAmountBs),
      withholdingIva: round2(withholdingIva),
      withholdingIslr: round2(withholdingIslr)
    };
  };

  const totals = calculateTotals();

  const analyzeInvoicePayload = async (dataUrl: string, mime: string) => {
    unlockNotificationAudio();
    setAiError(null);
    setAiLoading(true);
    try {
      const resp = await fetch('/api/purchases/parse-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileBase64: dataUrl,
          mimeType: mime,
          exchangeRate: state.exchangeRate.rate
        })
      });

      const data = (await resp.json()) as ParsedApiResponse;
      if (!resp.ok || data.error) {
        throw new Error(data.error || 'No se pudo procesar la factura con IA.');
      }

      if (data.date && /^\d{4}-\d{2}-\d{2}$/.test(data.date)) setDate(data.date);
      if (data.controlNumber) setControlNumber(data.controlNumber);
      if (data.invoiceNumber) setInvoiceNumber(data.invoiceNumber);
      if (data.documentType) setType(data.documentType);

      const normalizeText = (txt: string) =>
        txt.toLowerCase().replace(/[^a-z0-9\s]/gi, ' ').replace(/\s+/g, ' ').trim();

      const cleanRif = (data.supplierRif || '').replace(/[^A-Z0-9]/gi, '').toUpperCase();
      const cleanName = normalizeText(data.supplierName || '');

      const matchedSupplier = state.suppliers.find(s => {
        const sRif = s.rif.replace(/[^A-Z0-9]/gi, '').toUpperCase();
        const sName = normalizeText(s.name);
        const rifMatch = cleanRif.length >= 6 && sRif === cleanRif;
        const nameMatch =
          cleanName.length >= 4 && (sName.includes(cleanName) || cleanName.includes(sName));
        return rifMatch || nameMatch;
      });

      if (matchedSupplier) {
        setSupplierId(matchedSupplier.id);
        setDetectedSupplier(null);
      } else if (data.supplierName || data.supplierRif) {
        setSupplierId('');
        setDetectedSupplier({
          name: (data.supplierName || 'Proveedor Detectado').trim(),
          rif: (data.supplierRif || 'J-00000000-0').trim().toUpperCase(),
          address: (data.supplierAddress || 'Dirección no especificada').trim(),
          phone: (data.supplierPhone || 'No especificado').trim()
        });
      }

      if (Array.isArray(data.items) && data.items.length > 0) {
        const marginPct = Math.max(0, parseFloat(defaultMarginPct) || 0);
        const knownCodes = [
          ...state.products.map(p => p.code),
          ...state.purchases.flatMap(p => p.items.map(i => i.sku || '')),
          itemSku
        ].filter(Boolean);

        const autoSkus = allocateUniqueSkus(data.items.length, knownCodes);
        const usedInInvoice = new Set<string>();

        const prefilledItems: PurchaseItem[] = data.items.map((it, idx) => {
          const pkgType: PurchasePackageType = it.packageType || 'unidad';
          const unitsPerPkg =
            it.unitsPerPackage && it.unitsPerPackage > 0 ? round2(it.unitsPerPackage) : 1;
          const billedPriceUsd = it.unitPriceUsd >= 0 ? round2(it.unitPriceUsd) : 0;
          const unitCost = round2(
            it.unitCostUsd !== undefined ? it.unitCostUsd : billedPriceUsd / unitsPerPkg
          );

          const rawBarcode = (it.barcode || '').trim();
          const normalizedBarcode = rawBarcode.toUpperCase();
          let assignedSku = autoSkus[idx];
          if (rawBarcode && !usedInInvoice.has(normalizedBarcode)) {
            assignedSku = rawBarcode;
          }
          usedInInvoice.add(assignedSku.toUpperCase());

          const matchedProduct = state.products.find(
            p => p.code.trim().toUpperCase() === assignedSku.toUpperCase()
          );
          const suggestedSalePrice = matchedProduct
            ? matchedProduct.priceUsd
            : round2(unitCost * (1 + marginPct / 100));

          return {
            id: `ai-item-${Date.now()}-${idx}`,
            sku: assignedSku,
            description: it.description,
            packageType: pkgType,
            unitsPerPackage: unitsPerPkg,
            quantity: it.quantity > 0 ? it.quantity : 1,
            unitPriceUsd: billedPriceUsd,
            unitCostUsd: unitCost,
            salePriceUsd: suggestedSalePrice,
            ivaRate: it.ivaRate
          };
        });
        setItems(prefilledItems);
        setSalePriceDrafts({});
        setMarginDrafts({});
        setUnitPriceDrafts({});
        setQtyDrafts({});
      }

      const nextInvoiceNum = data.invoiceNumber || '';
      const nextControlNum = data.controlNumber || '';
      const nextSupplierId = matchedSupplier ? matchedSupplier.id : '';
      const dupCheck = findDuplicatePurchase(nextInvoiceNum, nextControlNum, nextSupplierId);

      setAiSummary({
        currency: data.currency,
        detectedRate: data.detectedExchangeRate || 0,
        notes: data.notes || 'Datos extraídos. Revisa cada campo antes de guardar definitivamente.'
      });

      if (dupCheck.duplicate) {
        setSyncToInventory(false);
        playInvoiceErrorSound();
      } else {
        playInvoiceReadySound();
      }
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al leer la factura con la Inteligencia Artificial.'
      );
      playInvoiceErrorSound();
    } finally {
      setAiLoading(false);
    }
  };

  const processInvoiceFile = (file: File) => {
    const validTypes = [
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'image/heic',
      'image/heif',
      'application/pdf'
    ];
    const mime = file.type.toLowerCase();
    if (!validTypes.includes(mime)) {
      setAiError('Formato no admitido. Selecciona una imagen (JPG, PNG, WEBP) o un archivo PDF.');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setAiError('El archivo supera el límite de 15 MB. Comprímelo o sube una captura más liviana.');
      return;
    }

    setAiError(null);
    setAiSummary(null);
    setDetectedSupplier(null);
    setSaveFeedback(null);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setAiError('No se pudo leer el archivo seleccionado.');
        return;
      }

      setUploadedFile({
        name: file.name,
        mimeType: mime,
        dataUrl
      });
      setShowPreview(true);
      void analyzeInvoicePayload(dataUrl, mime);
    };
    reader.onerror = () => {
      setAiError('Error al leer el archivo local.');
    };
    reader.readAsDataURL(file);
  };

  const registerDetectedSupplierNow = (): string => {
    if (!detectedSupplier) return '';
    const cleanRif = detectedSupplier.rif.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    const existingByRif = cleanRif.length >= 6
      ? state.suppliers.find(s => s.rif.replace(/[^A-Z0-9]/gi, '').toUpperCase() === cleanRif)
      : undefined;

    if (existingByRif) {
      setSupplierId(existingByRif.id);
      setDetectedSupplier(null);
      setSaveFeedback(null);
      return existingByRif.id;
    }

    const created = addSupplier({
      name: detectedSupplier.name.trim() || 'Proveedor Detectado',
      rif: detectedSupplier.rif.trim().toUpperCase() || 'J-00000000-0',
      address: detectedSupplier.address.trim() || 'Dirección no especificada',
      phone: detectedSupplier.phone.trim() || 'No especificado',
      email: '',
      withholdingIvaRate: 75,
      withholdingIslrRate: 1
    });
    setSupplierId(created.id);
    setDetectedSupplier(null);
    setSaveFeedback(null);
    return created.id;
  };

  const handleQuickCreateManualSupplier = () => {
    if (!quickSupplierName.trim() || !quickSupplierRif.trim()) {
      setSaveFeedback('Ingresa el nombre y el RIF del nuevo proveedor.');
      return;
    }
    const cleanRif = quickSupplierRif.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    const existingByRif = cleanRif.length >= 6
      ? state.suppliers.find(s => s.rif.replace(/[^A-Z0-9]/gi, '').toUpperCase() === cleanRif)
      : undefined;

    if (existingByRif) {
      setSupplierId(existingByRif.id);
      setShowQuickSupplierForm(false);
      setDetectedSupplier(null);
      setSaveFeedback(null);
      return;
    }

    const created = addSupplier({
      name: quickSupplierName.trim(),
      rif: quickSupplierRif.trim().toUpperCase(),
      address: 'Dirección no especificada',
      phone: 'No especificado',
      email: '',
      withholdingIvaRate: Math.max(0, Math.min(100, parseFloat(quickSupplierRetIva) || 75)),
      withholdingIslrRate: Math.max(0, Math.min(100, parseFloat(quickSupplierRetIslr) || 0))
    });
    setSupplierId(created.id);
    setShowQuickSupplierForm(false);
    setQuickSupplierName('');
    setQuickSupplierRif('');
    setDetectedSupplier(null);
    setSaveFeedback(null);
  };

  const getKnownSkuList = (extraCodes: string[] = []): string[] => [
    ...state.products.map(p => p.code),
    ...state.purchases.flatMap(p => p.items.map(i => i.sku || '')),
    ...items.map(i => i.sku || ''),
    ...extraCodes
  ].filter(Boolean);

  const handleAddItem = () => {
    const qty = parseFloat(itemQty);
    const price = parseFloat(itemPriceUsd);
    const unitsPerPkg = Math.max(1, parseFloat(itemUnitsPerPackage) || 1);
    if (!itemDesc.trim() || isNaN(qty) || qty <= 0 || isNaN(price) || price < 0) {
      setSaveFeedback('Complete descripción, cantidad y costo válidos para agregar el ítem');
      return;
    }

    const candidateSku = itemSku.trim() || allocateSingleUniqueSku(getKnownSkuList());
    const duplicateInItems = items.some(
      i => (i.sku || '').trim().toUpperCase() === candidateSku.toUpperCase()
    );
    if (duplicateInItems) {
      setSaveFeedback(`El SKU/Código "${candidateSku}" ya está usado en otro ítem de esta factura.`);
      return;
    }

    const unitCost = round2(price / unitsPerPkg);
    const marginPct = Math.max(0, parseFloat(defaultMarginPct) || 0);
    const parsedSale = parseFloat(itemSalePriceUsd);
    const salePrice =
      !isNaN(parsedSale) && parsedSale > 0
        ? round2(parsedSale)
        : round2(unitCost * (1 + marginPct / 100));

    const newItem: PurchaseItem = {
      id: `item-${Date.now()}`,
      sku: candidateSku,
      description: itemDesc.trim(),
      packageType: itemPackageType,
      unitsPerPackage: unitsPerPkg,
      quantity: qty,
      unitPriceUsd: round2(price),
      unitCostUsd: unitCost,
      salePriceUsd: salePrice,
      ivaRate: itemIvaRate
    };

    const nextItems = [...items, newItem];
    setItems(nextItems);
    setItemSku(
      allocateSingleUniqueSku([
        ...getKnownSkuList([candidateSku]),
        candidateSku
      ])
    );
    setItemDesc('');
    setItemPackageType('unidad');
    setItemUnitsPerPackage('1');
    setItemQty('');
    setItemPriceUsd('');
    setItemSalePriceUsd('');
    setItemMarginPct(defaultMarginPct || '30');
    setItemIvaRate('general');
    setSaveFeedback(null);
  };

  const handleUpdateItem = (
    itemId: string,
    patch: Partial<
      Pick<
        PurchaseItem,
        | 'sku'
        | 'description'
        | 'packageType'
        | 'unitsPerPackage'
        | 'quantity'
        | 'unitPriceUsd'
        | 'unitCostUsd'
        | 'salePriceUsd'
        | 'ivaRate'
      >
    >
  ) => {
    setItems(prev =>
      prev.map(i => {
        if (i.id !== itemId) return i;
        const next = { ...i, ...patch };
        const units = next.unitsPerPackage && next.unitsPerPackage > 0 ? next.unitsPerPackage : 1;
        if (
          patch.unitPriceUsd !== undefined ||
          patch.unitsPerPackage !== undefined
        ) {
          next.unitCostUsd = round2(next.unitPriceUsd / units);
        }
        return next;
      })
    );
  };

  const handleApplyMarginToAll = () => {
    const marginPct = Math.max(0, parseFloat(defaultMarginPct) || 0);
    setItems(prev =>
      prev.map(item => {
        const units = item.unitsPerPackage && item.unitsPerPackage > 0 ? item.unitsPerPackage : 1;
        const unitCost = round2(item.unitCostUsd ?? item.unitPriceUsd / units);
        return {
          ...item,
          unitCostUsd: unitCost,
          salePriceUsd: round2(unitCost * (1 + marginPct / 100))
        };
      })
    );
    setSalePriceDrafts({});
    setMarginDrafts({});
  };

  const handleRegenerateItemSku = (itemId: string) => {
    const freshSku = allocateSingleUniqueSku(getKnownSkuList([itemSku]));
    handleUpdateItem(itemId, { sku: freshSku });
  };

  const handleRemoveItem = (itemId: string) => {
    setItems(items.filter(i => i.id !== itemId));
  };

  const normalizeDocCode = (val: string): string =>
    val.replace(/\s+/g, '').toUpperCase().replace(/^0+(?=\d)/, '');

  const findDuplicatePurchase = (
    invNum: string,
    ctrlNum: string,
    supId: string
  ): { duplicate: PurchaseInvoice | null; crossSupplier: PurchaseInvoice | null } => {
    const normInv = normalizeDocCode(invNum);
    const normCtrl = normalizeDocCode(ctrlNum);
    if (!normInv && normCtrl.length < 4) {
      return { duplicate: null, crossSupplier: null };
    }

    const candidates = state.purchases.filter(p => p.id !== initialPurchase?.id);

    const sameSupplierOrUnselected = candidates.find(p => {
      const matchesInv = normInv.length > 0 && normalizeDocCode(p.invoiceNumber) === normInv;
      const matchesCtrl = normCtrl.length >= 4 && normalizeDocCode(p.controlNumber) === normCtrl;
      if (!matchesInv && !matchesCtrl) return false;
      if (supId) return p.supplierId === supId;
      return true;
    });

    if (sameSupplierOrUnselected) {
      return { duplicate: sameSupplierOrUnselected, crossSupplier: null };
    }

    const crossSupplier =
      normInv.length > 0
        ? candidates.find(p => normalizeDocCode(p.invoiceNumber) === normInv) || null
        : null;

    return { duplicate: null, crossSupplier };
  };

  const { duplicate: duplicatePurchase, crossSupplier: crossSupplierMatch } = findDuplicatePurchase(
    invoiceNumber,
    controlNumber,
    supplierId
  );
  const duplicateSupplierName = duplicatePurchase
    ? state.suppliers.find(s => s.id === duplicatePurchase.supplierId)?.name || 'Proveedor registrado'
    : '';
  const crossSupplierName = crossSupplierMatch
    ? state.suppliers.find(s => s.id === crossSupplierMatch.supplierId)?.name || 'otro proveedor'
    : '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (duplicatePurchase) {
      setSaveFeedback(
        `La factura Nº ${duplicatePurchase.invoiceNumber} ya fue cargada el ${new Date(duplicatePurchase.date).toLocaleDateString('es-VE')} (${duplicateSupplierName}). No se permite cargarla al inventario ni registrarla duplicada.`
      );
      return;
    }

    let finalSupplierId = supplierId;

    if (!finalSupplierId && detectedSupplier && detectedSupplier.name.trim()) {
      finalSupplierId = registerDetectedSupplierNow();
    }

    if (!finalSupplierId) {
      setShowQuickSupplierForm(true);
      setSaveFeedback('Selecciona un proveedor de la lista o completa los datos del nuevo proveedor arriba.');
      return;
    }
    if (items.length === 0) {
      setSaveFeedback('Debe agregar al menos un ítem');
      return;
    }

    const seenSkus = new Set<string>();
    for (const item of items) {
      const code = (item.sku || '').trim().toUpperCase();
      if (!code) {
        setSaveFeedback(`El artículo "${item.description}" requiere un SKU o código de barras.`);
        return;
      }
      if (seenSkus.has(code)) {
        setSaveFeedback(`El SKU/Código "${item.sku}" está repetido en dos líneas. Cada artículo debe tener un código único.`);
        return;
      }
      seenSkus.add(code);
    }

    const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : new Date().toISOString().split('T')[0];

    const purchaseData: Omit<PurchaseInvoice, 'id'> = {
      supplierId: finalSupplierId,
      date: new Date(safeDate + 'T00:00:00').toISOString(),
      controlNumber: controlNumber.trim(),
      invoiceNumber: invoiceNumber.trim(),
      type,
      items,
      ...totals
    };

    onSave(purchaseData, !initialPurchase && syncToInventory && !duplicatePurchase);
    onClose();
  };

  const draftUnitCost = (() => {
    const price = parseFloat(itemPriceUsd);
    const units = Math.max(1, parseFloat(itemUnitsPerPackage) || 1);
    return !isNaN(price) && price >= 0 ? round2(price / units) : 0;
  })();

  const totalInventoryUnitsIncoming = items.reduce((acc, item) => {
    if (item.packageType === 'servicio') return acc;
    return acc + round2(item.quantity * (item.unitsPerPackage && item.unitsPerPackage > 0 ? item.unitsPerPackage : 1));
  }, 0);

  return (
    <div className="fixed inset-0 bg-black/45 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="erp-modal w-full max-w-7xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="erp-modal-header px-6 py-4 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-2.5">
            <FileText size={20} className="text-[var(--erp-tomato-500)]" />
            <h2 className="font-bold text-base">
              {initialPurchase ? 'Editar Factura de Compra' : 'Registrar Factura de Compra'}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* ZONA DE CARGA INTELIGENTE CON IA (IMAGEN O PDF) */}
          {!initialPurchase && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                unlockNotificationAudio();
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) processInvoiceFile(dropped);
              }}
              className={`rounded-2xl border-2 border-dashed p-4 transition-colors ${
                isDragging
                  ? 'border-[var(--erp-fir-800)] bg-[var(--erp-fir-100)]'
                  : 'border-[var(--erp-border-strong)] bg-[var(--erp-bg-surface-alt)]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/heic,image/heif,application/pdf"
                className="hidden"
                onChange={(e) => {
                  unlockNotificationAudio();
                  const f = e.target.files?.[0];
                  if (f) processInvoiceFile(f);
                  e.target.value = '';
                }}
              />

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[var(--erp-fir-800)] text-[var(--erp-fir-on-dark)] flex items-center justify-center shrink-0">
                    {aiLoading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-[var(--erp-text-primary)]">
                      Lectura Automática de Factura con Inteligencia Artificial
                    </h3>
                    <p className="text-xs text-[var(--erp-text-secondary)] mt-0.5">
                      Sube o arrastra una foto (JPG, PNG, WEBP) o un PDF. La IA extraerá proveedor, montos e ítems y te avisará con un sonido al terminar.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {uploadedFile && (
                    <button
                      type="button"
                      onClick={() => setShowPreview(prev => !prev)}
                      className="erp-btn-secondary py-2"
                    >
                      <Eye size={14} />
                      <span>{showPreview ? 'Ocultar archivo' : 'Ver archivo'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={aiLoading}
                    onClick={() => {
                      unlockNotificationAudio();
                      fileInputRef.current?.click();
                    }}
                    className="erp-btn-primary py-2"
                  >
                    <Upload size={14} />
                    <span>{aiLoading ? 'Leyendo factura...' : uploadedFile ? 'Subir otra factura' : 'Cargar Imagen / PDF'}</span>
                  </button>
                </div>
              </div>

              {/* Estado de error o confirmación de lectura IA */}
              {aiError && (
                <div className="mt-3 p-3 rounded-xl bg-[var(--erp-tomato-100)] border border-[var(--erp-tomato-border)] text-[var(--erp-tomato-700)] text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{aiError}</span>
                  </div>
                  {uploadedFile && (
                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={() => void analyzeInvoicePayload(uploadedFile.dataUrl, uploadedFile.mimeType)}
                      className="erp-btn-accent py-1.5 px-3 shrink-0 self-start sm:self-auto"
                    >
                      <RotateCcw size={13} />
                      <span>Reintentar lectura</span>
                    </button>
                  )}
                </div>
              )}

              {aiSummary && !aiLoading && (
                <div className="mt-3 p-3 rounded-xl bg-[var(--erp-fir-100)] border border-[var(--erp-fir-border)] text-[var(--erp-fir-text)] text-xs space-y-1">
                  <div className="font-extrabold flex items-center gap-2">
                    <CheckCircle2 size={15} className="shrink-0" />
                    <span>
                      Factura leída y precargada para tu revisión · Moneda detectada: {aiSummary.currency}
                      {aiSummary.detectedRate > 0 ? ` · Tasa en documento: Bs. ${aiSummary.detectedRate}` : ''}
                    </span>
                  </div>
                  {aiSummary.notes && (
                    <p className="text-[11px] opacity-90 pl-6">{aiSummary.notes}</p>
                  )}
                </div>
              )}

              {/* Proveedor nuevo detectado por IA */}
              {detectedSupplier && !aiLoading && !supplierId && (
                <div className="mt-3 p-3.5 rounded-xl bg-[var(--erp-bg-surface)] border border-[var(--erp-fir-border)] space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="font-extrabold text-[var(--erp-fir-text)]">
                        Proveedor nuevo detectado en la factura
                      </span>
                      <span className="text-[var(--erp-text-secondary)]"> — Se registrará automáticamente al guardar, o puedes editarlo y registrarlo ahora:</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => registerDetectedSupplierNow()}
                      className="erp-btn-accent shrink-0 py-1.5 px-3"
                    >
                      <UserPlus size={14} />
                      <span>Crear y Seleccionar Ahora</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={detectedSupplier.name}
                      onChange={(e) => setDetectedSupplier(prev => prev ? { ...prev, name: e.target.value } : prev)}
                      className="erp-input py-1.5 text-xs font-bold"
                      placeholder="Nombre o Razón Social"
                    />
                    <input
                      type="text"
                      value={detectedSupplier.rif}
                      onChange={(e) => setDetectedSupplier(prev => prev ? { ...prev, rif: e.target.value.toUpperCase() } : prev)}
                      className="erp-input py-1.5 text-xs font-mono font-bold"
                      placeholder="RIF (Ej: J-12345678-9)"
                    />
                  </div>
                </div>
              )}

              {/* Vista previa del documento subido */}
              {uploadedFile && showPreview && (
                <div className="mt-3 rounded-xl border border-[var(--erp-border)] bg-[var(--erp-bg-surface)] p-3">
                  <div className="flex items-center justify-between text-xs font-bold text-[var(--erp-text-secondary)] mb-2">
                    <span className="flex items-center gap-2 truncate">
                      <FileImage size={14} />
                      {uploadedFile.name}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--erp-text-muted)]">
                      {uploadedFile.mimeType}
                    </span>
                  </div>
                  {uploadedFile.mimeType === 'application/pdf' ? (
                    <iframe
                      src={uploadedFile.dataUrl}
                      title="Vista previa PDF de factura"
                      className="w-full h-64 rounded-lg border border-[var(--erp-border)]"
                    />
                  ) : (
                    <div className="max-h-64 overflow-auto flex justify-center bg-[var(--erp-bg-canvas)] rounded-lg p-2">
                      <img
                        src={uploadedFile.dataUrl}
                        alt="Vista previa de factura cargada"
                        className="max-h-60 object-contain rounded"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Datos Fiscales del Encabezado */}
          <div className="space-y-3 erp-surface-alt p-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-[var(--erp-text-secondary)]">
                    Proveedor *
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowQuickSupplierForm(prev => !prev)}
                    className="text-[11px] font-bold text-[var(--erp-fir-text)] hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <UserPlus size={12} />
                    <span>{showQuickSupplierForm ? 'Cerrar' : '+ Nuevo'}</span>
                  </button>
                </div>
                <select
                  value={supplierId}
                  onChange={(e) => {
                    setSupplierId(e.target.value);
                    if (e.target.value) setSaveFeedback(null);
                  }}
                  className="erp-select text-sm cursor-pointer"
                >
                  <option value="">
                    {detectedSupplier
                      ? `Auto-registrar: ${detectedSupplier.name}`
                      : 'Seleccionar proveedor...'}
                  </option>
                  {state.suppliers.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.rif})
                    </option>
                  ))}
                </select>
                {!supplierId && detectedSupplier && (
                  <p className="mt-1 text-[11px] font-semibold text-[var(--erp-fir-text)]">
                    Listo para registrarse automáticamente al guardar.
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                  Fecha *
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="erp-input font-mono font-bold text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                  Nº Control SENIAT *
                </label>
                <input
                  type="text"
                  required
                  value={controlNumber}
                  onChange={(e) => setControlNumber(e.target.value)}
                  className="erp-input font-mono font-bold text-sm"
                  placeholder="000-00000001"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                  Nº Factura Proveedor *
                </label>
                <input
                  type="text"
                  required
                  value={invoiceNumber}
                  onChange={(e) => {
                    setInvoiceNumber(e.target.value);
                    setSaveFeedback(null);
                  }}
                  className={`erp-input font-mono font-bold text-sm ${
                    duplicatePurchase
                      ? 'border-[var(--erp-tomato-600)] bg-[var(--erp-tomato-100)]/40 text-[var(--erp-tomato-700)]'
                      : ''
                  }`}
                  placeholder="001-00001234"
                />
                {crossSupplierMatch && !duplicatePurchase && (
                  <p className="mt-1 text-[11px] font-semibold text-[var(--erp-tomato-600)]">
                    Aviso: este Nº ya existe en {crossSupplierName} ({new Date(crossSupplierMatch.date).toLocaleDateString('es-VE')}).
                  </p>
                )}
              </div>
            </div>

            {duplicatePurchase && (
              <div className="p-3.5 rounded-xl bg-[var(--erp-tomato-100)] border border-[var(--erp-tomato-border)] text-[var(--erp-tomato-700)] text-xs font-semibold flex items-start gap-2.5">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <div>
                  <div className="font-extrabold">
                    Factura ya cargada en el sistema (Nº {duplicatePurchase.invoiceNumber})
                  </div>
                  <p className="text-[11px] mt-0.5">
                    Esta factura fue registrada el{' '}
                    <span className="font-bold">{new Date(duplicatePurchase.date).toLocaleDateString('es-VE')}</span>{' '}
                    para <span className="font-bold">{duplicateSupplierName}</span>. Por seguridad, no se permite volver a cargarla al inventario ni registrarla duplicada.
                  </p>
                </div>
              </div>
            )}

            {/* Formulario rápido inline para registrar proveedor sin salir de la factura */}
            {showQuickSupplierForm && (
              <div className="p-3 rounded-xl bg-[var(--erp-bg-surface)] border border-[var(--erp-border-strong)] grid grid-cols-1 md:grid-cols-6 gap-2.5 items-end">
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-[var(--erp-text-secondary)] mb-1">
                    Nombre / Razón Social *
                  </label>
                  <input
                    type="text"
                    value={quickSupplierName}
                    onChange={(e) => setQuickSupplierName(e.target.value)}
                    className="erp-input py-1.5 text-xs"
                    placeholder="Ej: Distribuidora Central, C.A."
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[var(--erp-text-secondary)] mb-1">
                    RIF *
                  </label>
                  <input
                    type="text"
                    value={quickSupplierRif}
                    onChange={(e) => setQuickSupplierRif(e.target.value.toUpperCase())}
                    className="erp-input py-1.5 text-xs font-mono"
                    placeholder="J-12345678-9"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[var(--erp-text-secondary)] mb-1">
                    Ret. IVA %
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={quickSupplierRetIva}
                    onChange={(e) => setQuickSupplierRetIva(e.target.value)}
                    className="erp-input py-1.5 text-xs font-mono text-right"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[var(--erp-text-secondary)] mb-1">
                    Ret. ISLR %
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={quickSupplierRetIslr}
                    onChange={(e) => setQuickSupplierRetIslr(e.target.value)}
                    className="erp-input py-1.5 text-xs font-mono text-right"
                  />
                </div>
                <div>
                  <button
                    type="button"
                    onClick={handleQuickCreateManualSupplier}
                    className="erp-btn-primary w-full py-2 text-xs"
                  >
                    <UserPlus size={13} />
                    <span>Crear</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold text-[var(--erp-text-secondary)]">Tipo de Documento:</span>
            <div className="inline-flex p-1 bg-[var(--erp-bg-surface-alt)] border border-[var(--erp-border)] rounded-xl">
              {(['compra', 'nota_debito', 'nota_credito'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    type === t
                      ? 'bg-[var(--erp-fir-800)] text-[var(--erp-fir-on-dark)]'
                      : 'text-[var(--erp-text-secondary)] hover:text-[var(--erp-text-primary)]'
                  }`}
                >
                  {t === 'compra' ? 'Factura Compra' : t === 'nota_debito' ? 'Nota Débito' : 'Nota Crédito'}
                </button>
              ))}
            </div>
          </div>

          {/* Tabla de Ítems (Editable en revisión) */}
          <div className="border border-[var(--erp-border)] rounded-xl overflow-hidden">
            <div className="p-4 bg-[var(--erp-bg-surface-alt)] border-b border-[var(--erp-border)] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--erp-fir-text)]">
                  <Calculator size={14} />
                  <span>Agregar Ítem / Concepto (SKU antes de la descripción)</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[var(--erp-text-secondary)] font-semibold">Margen ganancia sugerido:</span>
                  <div className="relative w-20">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={defaultMarginPct}
                      onChange={(e) => setDefaultMarginPct(e.target.value)}
                      className="erp-input py-1 pr-6 pl-2 text-right font-mono font-bold text-xs"
                    />
                    <span className="absolute right-2 top-1.5 text-[var(--erp-text-muted)] text-[11px] font-bold">%</span>
                  </div>
                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={handleApplyMarginToAll}
                      className="erp-btn-secondary py-1 px-2.5 text-[11px]"
                    >
                      Aplicar a todos
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-12 gap-2.5 items-end">
                <div className="col-span-2 md:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-[var(--erp-text-secondary)]">SKU / Barras *</label>
                    <button
                      type="button"
                      onClick={() => setItemSku(allocateSingleUniqueSku(getKnownSkuList([itemSku])))}
                      className="text-[10px] font-bold text-[var(--erp-fir-text)] hover:underline cursor-pointer flex items-center gap-0.5"
                      title="Generar nuevo SKU único"
                    >
                      <RefreshCw size={10} />
                      <span>Nuevo</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    value={itemSku}
                    onChange={(e) => setItemSku(e.target.value)}
                    className="erp-input font-mono font-bold text-xs py-2"
                    placeholder="SKU-00001"
                  />
                </div>
                <div className="col-span-2 md:col-span-3">
                  <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1">Descripción *</label>
                  <input
                    type="text"
                    value={itemDesc}
                    onChange={(e) => setItemDesc(e.target.value)}
                    className="erp-input text-xs py-2"
                    placeholder="Ej: Galleta María o Queso Blanco"
                  />
                </div>
                <div className="col-span-1 md:col-span-1">
                  <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1">Presentación</label>
                  <select
                    value={itemPackageType}
                    onChange={(e) => {
                      const nextPkg = e.target.value as PurchasePackageType;
                      setItemPackageType(nextPkg);
                      if (nextPkg === 'docena' && itemUnitsPerPackage === '1') {
                        setItemUnitsPerPackage('12');
                      } else if ((nextPkg === 'unidad' || nextPkg === 'kg' || nextPkg === 'litro' || nextPkg === 'servicio') && itemUnitsPerPackage === '12') {
                        setItemUnitsPerPackage('1');
                      }
                    }}
                    className="erp-select font-bold text-xs py-2 cursor-pointer"
                  >
                    {PACKAGE_TYPE_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div className="col-span-1 md:col-span-1">
                  <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1" title="Unidades por presentación">
                    Und/Pres.
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={itemUnitsPerPackage}
                    onChange={(e) => setItemUnitsPerPackage(e.target.value)}
                    className="erp-input font-mono font-bold text-xs text-right py-2"
                  />
                </div>
                <div className="col-span-1 md:col-span-1">
                  <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1">Cant. *</label>
                  <input
                    type="number"
                    step="0.01"
                    value={itemQty}
                    onChange={(e) => setItemQty(e.target.value)}
                    className="erp-input font-mono font-bold text-xs text-right py-2"
                    placeholder="1"
                  />
                </div>
                <div className="col-span-1 md:col-span-1">
                  <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1">Costo Fact. $</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={itemPriceUsd}
                    onChange={(e) => {
                      const raw = e.target.value.replace(',', '.');
                      if (!/^\d*\.?\d*$/.test(raw)) return;
                      setItemPriceUsd(raw);
                      const price = parseFloat(raw);
                      const units = Math.max(1, parseFloat(itemUnitsPerPackage) || 1);
                      const pct = parseFloat(itemMarginPct);
                      if (Number.isFinite(price) && Number.isFinite(pct)) {
                        setItemSalePriceUsd(round2((price / units) * (1 + pct / 100)).toFixed(2));
                      }
                    }}
                    className="erp-input font-mono font-bold text-xs text-right py-2"
                    placeholder="0.00"
                  />
                </div>
                <div className="col-span-1 md:col-span-1">
                  <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1">
                    P. Venta Und. $
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={itemSalePriceUsd}
                    onChange={(e) => {
                      const raw = e.target.value.replace(',', '.');
                      if (!/^\d*\.?\d*$/.test(raw)) return;
                      setItemSalePriceUsd(raw);
                      const sp = parseFloat(raw);
                      if (draftUnitCost > 0 && Number.isFinite(sp)) {
                        setItemMarginPct(String(round2(((sp - draftUnitCost) / draftUnitCost) * 100)));
                      }
                    }}
                    className="erp-input font-mono font-bold text-xs text-right py-2"
                    placeholder={
                      draftUnitCost > 0
                        ? round2(draftUnitCost * (1 + (parseFloat(itemMarginPct) || 0) / 100)).toFixed(2)
                        : '0.00'
                    }
                  />
                  <div className="mt-1 flex items-center gap-1" title="Porcentaje sobre costo por unidad">
                    <span className="text-[10px] font-bold text-[var(--erp-text-muted)]">+</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={itemMarginPct}
                      onChange={(e) => {
                        const raw = e.target.value.replace(',', '.');
                        if (!/^-?\d*\.?\d*$/.test(raw)) return;
                        setItemMarginPct(raw);
                        const pct = parseFloat(raw);
                        if (draftUnitCost > 0 && Number.isFinite(pct)) {
                          setItemSalePriceUsd(Math.max(0, round2(draftUnitCost * (1 + pct / 100))).toFixed(2));
                        }
                      }}
                      className="erp-input py-0.5 px-1.5 text-right font-mono font-bold text-[11px] h-6"
                      placeholder="30"
                    />
                    <span className="text-[10px] font-bold text-[var(--erp-text-secondary)]">%</span>
                  </div>
                </div>
                <div className="col-span-1 md:col-span-1">
                  <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1">IVA *</label>
                  <select
                    value={itemIvaRate}
                    onChange={(e) => setItemIvaRate(e.target.value as 'general' | 'reduced' | 'exempt')}
                    className="erp-select font-bold text-xs py-2 cursor-pointer"
                  >
                    <option value="general">16%</option>
                    <option value="reduced">8%</option>
                    <option value="exempt">0%</option>
                  </select>
                </div>
                <div className="col-span-2 md:col-span-1">
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="erp-btn-primary w-full py-2 text-xs"
                  >
                    <Plus size={14} />
                    <span>Agregar</span>
                  </button>
                </div>
              </div>
              {draftUnitCost > 0 && (
                <div className="text-[11px] font-semibold text-[var(--erp-fir-text)]">
                  Costo calculado por unidad: <span className="font-mono font-bold">${draftUnitCost.toFixed(2)}</span>
                </div>
              )}
            </div>

            <div className="max-h-72 overflow-auto bg-[var(--erp-bg-surface)]">
              {items.length === 0 ? (
                <div className="p-8 text-center text-[var(--erp-text-muted)]">
                  <FileText size={30} className="mx-auto mb-2 opacity-60" />
                  <p className="text-xs">No hay ítems agregados. Puedes cargar una imagen/PDF arriba o agregarlos manualmente.</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse min-w-[1040px]">
                  <thead className="bg-[var(--erp-bg-surface-alt)] border-b border-[var(--erp-border)] sticky top-0 z-10">
                    <tr className="text-[11px] font-bold text-[var(--erp-text-secondary)]">
                      <th className="py-2.5 px-2.5 w-36">SKU / Cód. Barras</th>
                      <th className="py-2.5 px-2.5">Descripción (Editable)</th>
                      <th className="py-2.5 px-2 w-28">Presentación</th>
                      <th className="py-2.5 px-2 text-right w-20" title="Unidades por presentación">Und/Pres.</th>
                      <th className="py-2.5 px-2 text-right w-20">Cant.</th>
                      <th className="py-2.5 px-2 text-right w-24">Costo Fact. $</th>
                      <th className="py-2.5 px-2 text-right w-24">Costo Und. $</th>
                      <th className="py-2.5 px-2 text-right w-32">P. Venta Und. $ / %</th>
                      <th className="py-2.5 px-2 w-24">IVA</th>
                      <th className="py-2.5 px-2.5 text-right w-24">Subtotal $</th>
                      <th className="py-2.5 px-2 text-center w-12">Acc.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--erp-border)] text-sm">
                    {items.map((item) => {
                      const unitsPerPkg =
                        item.unitsPerPackage && item.unitsPerPackage > 0 ? item.unitsPerPackage : 1;
                      const unitCost = round2(
                        item.unitCostUsd !== undefined ? item.unitCostUsd : item.unitPriceUsd / unitsPerPkg
                      );
                      const salePrice = item.salePriceUsd ?? unitCost;
                      const lineTotal = item.quantity * item.unitPriceUsd;
                      const skuTrimmed = (item.sku || '').trim();
                      const matchedProd = skuTrimmed
                        ? state.products.find(
                            p => p.code.trim().toUpperCase() === skuTrimmed.toUpperCase()
                          )
                        : undefined;
                      const marginPctLabel =
                        unitCost > 0 ? round2(((salePrice - unitCost) / unitCost) * 100) : 0;

                      const displayedQty =
                        qtyDrafts[item.id] !== undefined ? qtyDrafts[item.id] : String(item.quantity);
                      const displayedUnitPrice =
                        unitPriceDrafts[item.id] !== undefined
                          ? unitPriceDrafts[item.id]
                          : item.unitPriceUsd.toFixed(2);
                      const displayedSalePrice =
                        salePriceDrafts[item.id] !== undefined
                          ? salePriceDrafts[item.id]
                          : salePrice.toFixed(2);
                      const displayedMarginPct =
                        marginDrafts[item.id] !== undefined
                          ? marginDrafts[item.id]
                          : String(marginPctLabel);

                      return (
                        <tr key={item.id} className="hover:bg-[var(--erp-bg-hover)]/40 align-top">
                          <td className="py-2 px-2.5">
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={item.sku || ''}
                                onChange={(e) => handleUpdateItem(item.id, { sku: e.target.value })}
                                className="erp-input py-1.5 px-2 font-mono font-bold text-[11px]"
                                placeholder="SKU / Barras"
                              />
                              <button
                                type="button"
                                onClick={() => handleRegenerateItemSku(item.id)}
                                className="p-1.5 rounded-md hover:bg-[var(--erp-fir-100)] text-[var(--erp-text-muted)] hover:text-[var(--erp-fir-text)] cursor-pointer shrink-0"
                                title="Asignar nuevo SKU único"
                              >
                                <RefreshCw size={12} />
                              </button>
                            </div>
                            {matchedProd && (
                              <span className="text-[10px] font-bold text-[var(--erp-fir-text)] block mt-0.5 truncate" title={matchedProd.name}>
                                En inventario (+{round2(item.quantity * unitsPerPkg)})
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2.5">
                            <input
                              type="text"
                              value={item.description}
                              onChange={(e) => handleUpdateItem(item.id, { description: e.target.value })}
                              className="erp-input py-1.5 px-2.5 text-xs font-medium"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <select
                              value={item.packageType || 'unidad'}
                              onChange={(e) => {
                                const pkg = e.target.value as PurchasePackageType;
                                const nextUnits =
                                  pkg === 'docena' && unitsPerPkg === 1 ? 12 : unitsPerPkg;
                                handleUpdateItem(item.id, {
                                  packageType: pkg,
                                  unitsPerPackage: nextUnits
                                });
                              }}
                              className="erp-select py-1.5 px-1.5 text-xs font-bold cursor-pointer"
                            >
                              {PACKAGE_TYPE_OPTIONS.map(opt => (
                                <option key={opt.value} value={opt.value}>{opt.label}</option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="number"
                              step="1"
                              min="1"
                              value={unitsPerPkg}
                              onChange={(e) =>
                                handleUpdateItem(item.id, {
                                  unitsPerPackage: Math.max(1, parseFloat(e.target.value) || 1)
                                })
                              }
                              className="erp-input py-1.5 px-2 text-right font-mono tabular-nums text-xs"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              inputMode="decimal"
                              value={displayedQty}
                              onChange={(e) => {
                                const raw = e.target.value.replace(',', '.');
                                if (!/^\d*\.?\d*$/.test(raw)) return;
                                setQtyDrafts(prev => ({ ...prev, [item.id]: raw }));
                                const parsed = parseFloat(raw);
                                if (Number.isFinite(parsed) && parsed > 0) {
                                  handleUpdateItem(item.id, { quantity: parsed });
                                }
                              }}
                              onBlur={() => {
                                setQtyDrafts(prev => {
                                  const copy = { ...prev };
                                  delete copy[item.id];
                                  return copy;
                                });
                                handleUpdateItem(item.id, { quantity: Math.max(0.01, round2(item.quantity)) });
                              }}
                              className="erp-input py-1.5 px-2 text-right font-mono tabular-nums text-xs"
                            />
                          </td>
                          <td className="py-2 px-2">
                            <input
                              type="text"
                              inputMode="decimal"
                              value={displayedUnitPrice}
                              onChange={(e) => {
                                const raw = e.target.value.replace(',', '.');
                                if (!/^\d*\.?\d*$/.test(raw)) return;
                                setUnitPriceDrafts(prev => ({ ...prev, [item.id]: raw }));
                                const parsed = raw === '' || raw === '.' ? 0 : parseFloat(raw);
                                if (Number.isFinite(parsed) && parsed >= 0) {
                                  handleUpdateItem(item.id, { unitPriceUsd: parsed });
                                }
                              }}
                              onBlur={() => {
                                setUnitPriceDrafts(prev => {
                                  const copy = { ...prev };
                                  delete copy[item.id];
                                  return copy;
                                });
                                handleUpdateItem(item.id, { unitPriceUsd: round2(item.unitPriceUsd) });
                              }}
                              className="erp-input py-1.5 px-2 text-right font-mono tabular-nums text-xs"
                            />
                          </td>
                          <td className="py-2 px-2 text-right">
                            <div className="py-1.5 px-2 rounded-lg bg-[var(--erp-fir-100)] border border-[var(--erp-fir-border)] font-mono font-extrabold tabular-nums text-xs text-[var(--erp-fir-text)]">
                              ${unitCost.toFixed(2)}
                            </div>
                          </td>
                          <td className="py-2 px-2">
                            <div className="relative">
                              <span className="absolute left-2 top-1.5 text-[11px] font-bold text-[var(--erp-text-muted)] pointer-events-none">$</span>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={displayedSalePrice}
                                onChange={(e) => {
                                  const raw = e.target.value.replace(',', '.');
                                  if (!/^\d*\.?\d*$/.test(raw)) return;
                                  setSalePriceDrafts(prev => ({ ...prev, [item.id]: raw }));
                                  setMarginDrafts(prev => {
                                    if (!(item.id in prev)) return prev;
                                    const copy = { ...prev };
                                    delete copy[item.id];
                                    return copy;
                                  });
                                  const parsed = raw === '' || raw === '.' ? 0 : parseFloat(raw);
                                  if (Number.isFinite(parsed) && parsed >= 0) {
                                    handleUpdateItem(item.id, { salePriceUsd: parsed });
                                  }
                                }}
                                onBlur={() => {
                                  setSalePriceDrafts(prev => {
                                    const copy = { ...prev };
                                    delete copy[item.id];
                                    return copy;
                                  });
                                  handleUpdateItem(item.id, { salePriceUsd: round2(item.salePriceUsd ?? unitCost) });
                                }}
                                className="erp-input py-1.5 pl-5 pr-2 text-right font-mono font-bold tabular-nums text-xs"
                                aria-label="Precio de venta por unidad en USD"
                              />
                            </div>
                            <div
                              className="mt-1 flex items-center gap-1"
                              title="Porcentaje de ganancia desde el costo por unidad"
                            >
                              <span className="text-[10px] font-bold text-[var(--erp-text-muted)] shrink-0">+</span>
                              <input
                                type="text"
                                inputMode="decimal"
                                disabled={unitCost <= 0}
                                value={displayedMarginPct}
                                onChange={(e) => {
                                  const raw = e.target.value.replace(',', '.');
                                  if (!/^-?\d*\.?\d*$/.test(raw)) return;
                                  setMarginDrafts(prev => ({ ...prev, [item.id]: raw }));
                                  setSalePriceDrafts(prev => {
                                    if (!(item.id in prev)) return prev;
                                    const copy = { ...prev };
                                    delete copy[item.id];
                                    return copy;
                                  });
                                  if (raw === '' || raw === '-' || raw === '.') return;
                                  const pct = parseFloat(raw);
                                  if (Number.isFinite(pct) && unitCost > 0) {
                                    const nextPrice = Math.max(0, round2(unitCost * (1 + pct / 100)));
                                    handleUpdateItem(item.id, { salePriceUsd: nextPrice });
                                  }
                                }}
                                onBlur={() => {
                                  setMarginDrafts(prev => {
                                    const copy = { ...prev };
                                    delete copy[item.id];
                                    return copy;
                                  });
                                }}
                                className={`erp-input py-0.5 px-1.5 text-right font-mono font-bold text-[11px] h-6 disabled:opacity-50 ${
                                  marginPctLabel >= 0
                                    ? 'text-[var(--erp-fir-text)]'
                                    : 'text-[var(--erp-tomato-600)]'
                                }`}
                                placeholder="0"
                                aria-label="Porcentaje desde costo por unidad"
                              />
                              <span className="text-[10px] font-bold text-[var(--erp-text-secondary)] shrink-0">%</span>
                            </div>
                          </td>
                          <td className="py-2 px-2">
                            <select
                              value={item.ivaRate}
                              onChange={(e) =>
                                handleUpdateItem(item.id, {
                                  ivaRate: e.target.value as 'general' | 'reduced' | 'exempt'
                                })
                              }
                              className="erp-select py-1.5 px-1.5 text-xs font-bold cursor-pointer"
                            >
                              <option value="general">16%</option>
                              <option value="reduced">8%</option>
                              <option value="exempt">Exento</option>
                            </select>
                          </td>
                          <td className="py-2 px-2.5 text-right font-bold font-mono tabular-nums text-xs text-[var(--erp-text-primary)] pt-3.5">
                            ${lineTotal.toFixed(2)}
                          </td>
                          <td className="py-2 px-2 text-center pt-2.5">
                            <button
                              type="button"
                              onClick={() => handleRemoveItem(item.id)}
                              className="p-1.5 hover:bg-[var(--erp-tomato-100)] text-[var(--erp-text-muted)] hover:text-[var(--erp-tomato-600)] rounded-lg transition-colors cursor-pointer"
                              title="Eliminar ítem"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className="erp-surface-alt p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--erp-fir-text)]">
                <Calculator size={14} />
                <span>Totales Calculados (Base Imponible en USD)</span>
              </div>
              {!initialPurchase && type !== 'nota_credito' && (
                <label
                  className={`inline-flex items-center gap-2 text-xs font-bold ${
                    duplicatePurchase
                      ? 'text-[var(--erp-tomato-600)] cursor-not-allowed'
                      : 'text-[var(--erp-text-primary)] cursor-pointer'
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={Boolean(duplicatePurchase)}
                    checked={syncToInventory && !duplicatePurchase}
                    onChange={(e) => setSyncToInventory(e.target.checked)}
                    className="w-4 h-4 accent-[var(--erp-fir-800)] rounded cursor-pointer disabled:opacity-50"
                  />
                  <Boxes
                    size={14}
                    className={duplicatePurchase ? 'text-[var(--erp-tomato-600)]' : 'text-[var(--erp-fir-text)]'}
                  />
                  <span>
                    {duplicatePurchase
                      ? 'Bloqueado: esta factura ya está cargada y no puede ingresar al inventario'
                      : `Ingresar al Inventario con su SKU, costo y precio unitario (${totalInventoryUnitsIncoming} unids/kg)`}
                  </span>
                </label>
              )}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Base General</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-text-primary)]">{formatMoney(totals.baseGeneral, 'USD')}</span>
              </div>
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Base Reducida</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-text-primary)]">{formatMoney(totals.baseReduced, 'USD')}</span>
              </div>
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Base Exenta</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-text-primary)]">{formatMoney(totals.baseExempt, 'USD')}</span>
              </div>
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Total IVA</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-fir-text)]">{formatMoney(totals.totalIva, 'USD')}</span>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--erp-border)] grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Total USD</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-text-primary)] text-base">{formatMoney(totals.totalAmountUsd, 'USD')}</span>
              </div>
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Total Bs.</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-fir-text)] text-base">{formatMoney(totals.totalAmountBs, 'BS')}</span>
              </div>
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Ret. IVA (75%)</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-fir-text)]">{formatMoney(totals.withholdingIva, 'USD')}</span>
              </div>
              <div className="bg-[var(--erp-bg-surface)] p-3 rounded-lg border border-[var(--erp-border)]">
                <span className="text-[var(--erp-text-muted)] block">Ret. ISLR</span>
                <span className="font-bold font-mono tabular-nums text-[var(--erp-tomato-600)]">{formatMoney(totals.withholdingIslr, 'USD')}</span>
              </div>
            </div>
          </div>

          {saveFeedback && (
            <div className="p-3 bg-[var(--erp-tomato-100)] border border-[var(--erp-tomato-border)] text-[var(--erp-tomato-700)] rounded-xl text-xs font-semibold flex items-center gap-2">
              <AlertCircle size={14} />
              <span>{saveFeedback}</span>
            </div>
          )}

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-[var(--erp-border)]">
            <button type="button" onClick={onClose} className="erp-btn-secondary">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={aiLoading || Boolean(duplicatePurchase)}
              className="erp-btn-primary"
              title={duplicatePurchase ? 'Esta factura ya fue registrada previamente' : undefined}
            >
              {duplicatePurchase
                ? 'Factura Duplicada (Bloqueada)'
                : initialPurchase
                  ? 'Actualizar Factura'
                  : 'Confirmar y Registrar Factura'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
