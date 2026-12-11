import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Search,
  Plus,
  Trash2,
  ShieldCheck,
  RotateCcw,
  Clock,
  Calculator,
  Users,
  Tag,
  Receipt,
  Printer,
  CheckCircle2,
  AlertCircle,
  X,
  PauseCircle,
  Play,
  Minus,
  BarChart3,
  CreditCard,
  Banknote,
  Smartphone,
  UserPlus
} from 'lucide-react';
import { useApp } from '../AppContext';
import type { Client, PosCartItem, PosPaymentMethod, PosTicket, Product, SalesInvoice } from '../types';
import { formatMoney, round2 } from '../utils/formatters';
import { ClientModal } from '../components/ClientModal';

const CONTADO_CLIENT: Client = {
  id: 'cli-contado',
  rif: 'V-00000000',
  name: 'CLIENTE CONTADO',
  address: 'MOSTRADOR / TIENDA LOCAL',
  phone: '-',
  email: '-',
  withholdingIvaRate: 0,
  withholdingIslrRate: 0,
  creditLimit: 0,
  creditDays: 0
};

const PAYMENT_METHODS: { id: PosPaymentMethod; label: string; currency: 'BS' | 'USD' }[] = [
  { id: 'efectivo_bs', label: 'Efectivo Bs.', currency: 'BS' },
  { id: 'efectivo_usd', label: 'Efectivo USD', currency: 'USD' },
  { id: 'pago_movil', label: 'Pago Móvil', currency: 'BS' },
  { id: 'punto_venta', label: 'Punto de Venta', currency: 'BS' },
  { id: 'zelle', label: 'Zelle', currency: 'USD' },
  { id: 'credito', label: 'Crédito Cliente', currency: 'USD' }
];

export const POS: React.FC = () => {
  const {
    state,
    addClient,
    completePosSale,
    savePosHeldTicket,
    removePosHeldTicket,
    closePosZCut
  } = useApp();

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Estado principal del ticket activo
  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [selectedLineId, setSelectedLineId] = useState<string | null>(null);
  const [selectedClient, setSelectedClient] = useState<Client>(CONTADO_CLIENT);
  const storeName = state.company?.name || 'Tienda Principal';
  const [searchQuery, setSearchQuery] = useState('');
  const [clientQuery, setClientQuery] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  // Modales operativos
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('Todas');

  const [creditModalOpen, setCreditModalOpen] = useState(false);
  const [qtyModalOpen, setQtyModalOpen] = useState(false);
  const [qtyDraft, setQtyDraft] = useState('1');

  const [holdModalOpen, setHoldModalOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PosPaymentMethod>('efectivo_bs');
  const [tenderedInput, setTenderedInput] = useState('');

  const [clientDirOpen, setClientDirOpen] = useState(false);
  const [clientDirSearch, setClientDirSearch] = useState('');
  const [newClientModalOpen, setNewClientModalOpen] = useState(false);

  const [corteModalType, setCorteModalType] = useState<'X' | 'Z' | null>(null);
  const [habladoresOpen, setHabladoresOpen] = useState(false);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(() =>
    state.products.slice(0, 4).map(p => p.id)
  );
  const [lastTicketOpen, setLastTicketOpen] = useState(false);
  const [confirmVoidOpen, setConfirmVoidOpen] = useState(false);

  // Reloj en vivo
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Auto-ocultar notificaciones después de 4 segundos
  useEffect(() => {
    if (!feedback) return;
    const t = window.setTimeout(() => setFeedback(null), 4000);
    return () => window.clearTimeout(t);
  }, [feedback]);

  const rate = state.exchangeRate.rate || 1;

  // Próximo número de factura correlativo de 8 dígitos
  const nextInvoiceNum = useMemo(() => {
    const seq = state.sales.length + 1;
    return String(seq).padStart(8, '0');
  }, [state.sales.length]);

  const nextControlNum = useMemo(() => {
    const seq = state.sales.length + 1;
    return `00-${String(seq).padStart(8, '0')}`;
  }, [state.sales.length]);

  // Cálculos del carrito actual
  const totals = useMemo(() => {
    let baseGeneral = 0;
    let baseReduced = 0;
    let baseExempt = 0;
    let ivaGeneral = 0;
    let ivaReduced = 0;
    let totalUnits = 0;

    cart.forEach(item => {
      const lineUsd = round2(item.quantity * item.unitPriceUsd);
      totalUnits += item.quantity;
      if (item.ivaRate === 'general') {
        baseGeneral = round2(baseGeneral + lineUsd);
        ivaGeneral = round2(ivaGeneral + lineUsd * (state.taxRates.general / 100));
      } else if (item.ivaRate === 'reduced') {
        baseReduced = round2(baseReduced + lineUsd);
        ivaReduced = round2(ivaReduced + lineUsd * (state.taxRates.reduced / 100));
      } else {
        baseExempt = round2(baseExempt + lineUsd);
      }
    });

    const subtotalUsd = round2(baseGeneral + baseReduced + baseExempt);
    const totalIvaUsd = round2(ivaGeneral + ivaReduced);
    const totalUsd = round2(subtotalUsd + totalIvaUsd);

    const subtotalBs = round2(subtotalUsd * rate);
    const totalIvaBs = round2(totalIvaUsd * rate);
    const totalBs = round2(totalUsd * rate);

    const withholdingIva =
      selectedClient.id === 'cli-contado'
        ? 0
        : round2(totalIvaUsd * (selectedClient.withholdingIvaRate / 100));
    const withholdingIslr =
      selectedClient.id === 'cli-contado'
        ? 0
        : round2(subtotalUsd * (selectedClient.withholdingIslrRate / 100));

    return {
      baseGeneral,
      baseReduced,
      baseExempt,
      ivaGeneral,
      ivaReduced,
      subtotalUsd,
      totalIvaUsd,
      totalUsd,
      subtotalBs,
      totalIvaBs,
      totalBs,
      totalUnits: round2(totalUnits),
      withholdingIva,
      withholdingIslr
    };
  }, [cart, rate, selectedClient, state.taxRates]);

  // Coincidencias instantáneas de productos mientras el usuario escribe
  const quickMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return state.products
      .filter(
        p =>
          p.code.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [searchQuery, state.products]);

  const addProductToCart = useCallback((product: Product, qty = 1) => {
    if (product.stock <= 0) {
      setFeedback({ type: 'error', message: `Sin existencia disponible para "${product.name}".` });
      return;
    }

    setCart(prev => {
      const existing = prev.find(i => i.productId === product.id);
      if (existing) {
        const nextQty = round2(existing.quantity + qty);
        if (nextQty > product.stock) {
          setFeedback({
            type: 'error',
            message: `Stock máximo alcanzado para "${product.name}" (${product.stock} ${product.unit}).`
          });
          return prev;
        }
        setSelectedLineId(existing.id);
        return prev.map(i => (i.id === existing.id ? { ...i, quantity: nextQty } : i));
      }

      if (qty > product.stock) {
        setFeedback({
          type: 'error',
          message: `Solo hay ${product.stock} ${product.unit} disponibles de "${product.name}".`
        });
        return prev;
      }

      const newLine: PosCartItem = {
        id: `pos-line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId: product.id,
        code: product.code,
        description: product.name,
        quantity: qty,
        unitPriceUsd: product.priceUsd,
        ivaRate: 'general'
      };
      setSelectedLineId(newLine.id);
      return [...prev, newLine];
    });
    setSearchQuery('');
    searchInputRef.current?.focus();
  }, []);

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      setCatalogOpen(true);
      return;
    }
    const exact = state.products.find(p => p.code.toLowerCase() === q);
    if (exact) {
      addProductToCart(exact, 1);
      return;
    }
    if (quickMatches.length > 0) {
      addProductToCart(quickMatches[0], 1);
      return;
    }
    setFeedback({ type: 'error', message: `No se encontró ningún producto para "${searchQuery}".` });
  };

  const updateLineQuantity = (lineId: string, nextQty: number) => {
    const line = cart.find(i => i.id === lineId);
    if (!line) return;
    if (nextQty <= 0) {
      setCart(prev => prev.filter(i => i.id !== lineId));
      if (selectedLineId === lineId) setSelectedLineId(null);
      return;
    }
    const prod = state.products.find(p => p.id === line.productId);
    if (prod && nextQty > prod.stock) {
      setFeedback({
        type: 'error',
        message: `Stock disponible de "${prod.name}": ${prod.stock} ${prod.unit}.`
      });
      return;
    }
    setCart(prev => prev.map(i => (i.id === lineId ? { ...i, quantity: round2(nextQty) } : i)));
  };

  const cycleLineIva = (lineId: string) => {
    const order: ('general' | 'reduced' | 'exempt')[] = ['general', 'reduced', 'exempt'];
    setCart(prev =>
      prev.map(item => {
        if (item.id !== lineId) return item;
        const nextIdx = (order.indexOf(item.ivaRate) + 1) % order.length;
        return { ...item, ivaRate: order[nextIdx] };
      })
    );
  };

  const handleRefundMinusOne = useCallback(() => {
    if (cart.length === 0) {
      setFeedback({ type: 'info', message: 'El ticket está vacío, no hay ítems para descontar.' });
      return;
    }
    const targetId = selectedLineId && cart.some(i => i.id === selectedLineId)
      ? selectedLineId
      : cart[cart.length - 1].id;
    const target = cart.find(i => i.id === targetId);
    if (!target) return;

    if (target.quantity <= 1) {
      setCart(prev => prev.filter(i => i.id !== targetId));
      setSelectedLineId(null);
      setFeedback({ type: 'info', message: `Se retiró "${target.description}" del ticket.` });
    } else {
      setCart(prev =>
        prev.map(i => (i.id === targetId ? { ...i, quantity: round2(i.quantity - 1) } : i))
      );
    }
  }, [cart, selectedLineId]);

  const handleOpenQtyModal = useCallback(() => {
    if (cart.length === 0) {
      setFeedback({ type: 'info', message: 'Agrega al menos un producto para ajustar cantidad.' });
      return;
    }
    const targetId = selectedLineId && cart.some(i => i.id === selectedLineId)
      ? selectedLineId
      : cart[cart.length - 1].id;
    const target = cart.find(i => i.id === targetId);
    if (!target) return;
    setSelectedLineId(target.id);
    setQtyDraft(String(target.quantity));
    setQtyModalOpen(true);
  }, [cart, selectedLineId]);

  const handleOpenCheckout = useCallback(() => {
    if (cart.length === 0) {
      setFeedback({ type: 'error', message: 'Agrega productos al ticket antes de cobrar [F8].' });
      return;
    }
    setPaymentMethod('efectivo_bs');
    setTenderedInput(String(totals.totalBs.toFixed(2)));
    setCheckoutOpen(true);
  }, [cart.length, totals.totalBs]);

  // Búsqueda rápida de cliente por Cédula/RIF o Nombre
  const handleQuickClientLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const q = clientQuery.trim().toLowerCase();
    if (!q) {
      setSelectedClient(CONTADO_CLIENT);
      return;
    }
    if (q === 'v-00000000' || q === 'contado') {
      setSelectedClient(CONTADO_CLIENT);
      setClientQuery('');
      return;
    }
    const found = state.clients.find(
      c => c.rif.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
    );
    if (found) {
      setSelectedClient(found);
      setClientQuery('');
      setFeedback({ type: 'success', message: `Cliente seleccionado: ${found.name}` });
    } else {
      setFeedback({ type: 'error', message: `Cliente "${clientQuery}" no encontrado. Usa [F12] para crearlo.` });
    }
  };

  // Put ticket on hold / manage held tickets
  const handleHoldCurrentTicket = () => {
    if (cart.length === 0) {
      setHoldModalOpen(true);
      return;
    }
    savePosHeldTicket({
      createdAt: new Date().toISOString(),
      clientId: selectedClient.id,
      clientName: selectedClient.name,
      branch: storeName,
      items: cart
    });
    setCart([]);
    setSelectedLineId(null);
    setSelectedClient(CONTADO_CLIENT);
    setFeedback({ type: 'info', message: 'Ticket puesto en espera correctamente.' });
  };

  const handleResumeHeldTicket = (heldId: string) => {
    const held = (state.posHeldTickets || []).find(h => h.id === heldId);
    if (!held) return;
    if (cart.length > 0) {
      savePosHeldTicket({
        createdAt: new Date().toISOString(),
        clientId: selectedClient.id,
        clientName: selectedClient.name,
        branch: storeName,
        items: cart
      });
    }
    setCart(held.items);
    const client =
      held.clientId === 'cli-contado'
        ? CONTADO_CLIENT
        : state.clients.find(c => c.id === held.clientId) || CONTADO_CLIENT;
    setSelectedClient(client);
    removePosHeldTicket(heldId);
    setHoldModalOpen(false);
    setFeedback({ type: 'success', message: 'Ticket en espera recuperado.' });
  };

  // Atajos de teclado F2-F12 y Escape
  const anyModalOpen =
    catalogOpen ||
    creditModalOpen ||
    qtyModalOpen ||
    holdModalOpen ||
    checkoutOpen ||
    clientDirOpen ||
    newClientModalOpen ||
    corteModalType !== null ||
    habladoresOpen ||
    lastTicketOpen ||
    confirmVoidOpen;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && anyModalOpen) {
        e.preventDefault();
        setCatalogOpen(false);
        setCreditModalOpen(false);
        setQtyModalOpen(false);
        setHoldModalOpen(false);
        setCheckoutOpen(false);
        setClientDirOpen(false);
        setNewClientModalOpen(false);
        setCorteModalType(null);
        setHabladoresOpen(false);
        setLastTicketOpen(false);
        setConfirmVoidOpen(false);
        return;
      }
      if (anyModalOpen) return;

      if (e.key === 'F2') {
        e.preventDefault();
        setCatalogOpen(true);
      } else if (e.key === 'F3') {
        e.preventDefault();
        setCreditModalOpen(true);
      } else if (e.key === 'F4') {
        e.preventDefault();
        handleOpenQtyModal();
      } else if (e.key === 'F6') {
        e.preventDefault();
        handleRefundMinusOne();
      } else if (e.key === 'F7') {
        e.preventDefault();
        setHoldModalOpen(true);
      } else if (e.key === 'F8') {
        e.preventDefault();
        handleOpenCheckout();
      } else if (e.key === 'F12') {
        e.preventDefault();
        setClientDirOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [anyModalOpen, handleOpenQtyModal, handleRefundMinusOne, handleOpenCheckout]);

  // Cálculos de pago y vuelto en el modal Cobrar
  const activeMethodMeta = PAYMENT_METHODS.find(m => m.id === paymentMethod) || PAYMENT_METHODS[0];
  const parsedTendered = parseFloat(tenderedInput) || 0;
  const tenderedUsd =
    paymentMethod === 'credito'
      ? 0
      : activeMethodMeta.currency === 'BS'
      ? round2(parsedTendered / rate)
      : round2(parsedTendered);
  const tenderedBs =
    paymentMethod === 'credito'
      ? 0
      : activeMethodMeta.currency === 'BS'
      ? round2(parsedTendered)
      : round2(parsedTendered * rate);
  const changeUsd = paymentMethod === 'credito' ? 0 : Math.max(0, round2(tenderedUsd - totals.totalUsd));
  const changeBs = paymentMethod === 'credito' ? 0 : Math.max(0, round2(tenderedBs - totals.totalBs));
  const creditExceeded =
    paymentMethod === 'credito' &&
    (selectedClient.id === 'cli-contado' || totals.totalUsd > selectedClient.creditLimit);

  const handleFinalizeSale = () => {
    if (cart.length === 0) return;
    if (paymentMethod === 'credito') {
      if (selectedClient.id === 'cli-contado') {
        setFeedback({ type: 'error', message: 'Selecciona un cliente registrado para vender a crédito.' });
        return;
      }
      if (totals.totalUsd > selectedClient.creditLimit) {
        setFeedback({
          type: 'error',
          message: `El monto (${formatMoney(totals.totalUsd, 'USD')}) supera el límite de crédito del cliente.`
        });
        return;
      }
    } else if (tenderedUsd + 0.01 < totals.totalUsd) {
      setFeedback({ type: 'error', message: 'El monto recibido es menor al total a pagar.' });
      return;
    }

    const salePayload: Omit<SalesInvoice, 'id'> = {
      clientId: selectedClient.id,
      date: new Date().toISOString(),
      controlNumber: nextControlNum,
      invoiceNumber: nextInvoiceNum,
      type: 'venta',
      items: cart.map(c => ({
        id: c.id,
        description: `${c.code} - ${c.description}`,
        quantity: c.quantity,
        unitPriceUsd: c.unitPriceUsd,
        ivaRate: c.ivaRate
      })),
      baseGeneral: totals.baseGeneral,
      baseReduced: totals.baseReduced,
      baseExempt: totals.baseExempt,
      ivaGeneral: totals.ivaGeneral,
      ivaReduced: totals.ivaReduced,
      totalIva: totals.totalIvaUsd,
      totalAmountUsd: totals.totalUsd,
      totalAmountBs: totals.totalBs,
      withholdingIva: totals.withholdingIva,
      withholdingIslr: totals.withholdingIslr
    };

    completePosSale({
      sale: salePayload,
      cartItems: cart,
      branch: storeName,
      cashier: 'Administrador',
      clientName: selectedClient.name,
      clientRif: selectedClient.rif,
      paymentMethod,
      amountTenderedUsd: tenderedUsd,
      changeUsd,
      changeBs
    });

    setCart([]);
    setSelectedLineId(null);
    setSelectedClient(CONTADO_CLIENT);
    setCheckoutOpen(false);
    setLastTicketOpen(true);
    setFeedback({
      type: 'success',
      message: `Factura ${nextInvoiceNum} emitida, inventario descontado y asiento contable generado.`
    });
  };

  // Datos para Corte X / Corte Z
  const pendingTickets = useMemo(
    () => (state.posTickets || []).filter(t => !t.includedInZCut),
    [state.posTickets]
  );

  const corteSummary = useMemo(() => {
    const list = pendingTickets;
    const totalUsd = round2(list.reduce((s, t) => s + t.totalUsd, 0));
    const totalBs = round2(list.reduce((s, t) => s + t.totalBs, 0));
    const totalIvaUsd = round2(list.reduce((s, t) => s + t.totalIvaUsd, 0));
    const byMethod = PAYMENT_METHODS.map(m => ({
      ...m,
      count: list.filter(t => t.paymentMethod === m.id).length,
      usd: round2(list.filter(t => t.paymentMethod === m.id).reduce((s, t) => s + t.totalUsd, 0)),
      bs: round2(list.filter(t => t.paymentMethod === m.id).reduce((s, t) => s + t.totalBs, 0))
    })).filter(m => m.count > 0);
    return { count: list.length, totalUsd, totalBs, totalIvaUsd, byMethod };
  }, [pendingTickets]);

  // Último ticket disponible (POS o fallback a última venta)
  const latestTicket: PosTicket | null = useMemo(() => {
    if (state.posTickets && state.posTickets.length > 0) {
      return state.posTickets[0];
    }
    if (state.sales.length > 0) {
      const s = state.sales[0];
      const cl = state.clients.find(c => c.id === s.clientId);
      return {
        id: s.id,
        saleId: s.id,
        invoiceNumber: s.invoiceNumber,
        controlNumber: s.controlNumber,
        date: s.date,
        branch: storeName,
        cashier: 'Administrador',
        clientId: s.clientId,
        clientName: s.clientId === 'cli-contado' ? 'CLIENTE CONTADO' : (cl?.name || 'Cliente'),
        clientRif: s.clientId === 'cli-contado' ? 'V-00000000' : (cl?.rif || '-'),
        items: s.items.map(i => ({
          id: i.id,
          productId: i.id,
          code: 'ITEM',
          description: i.description,
          quantity: i.quantity,
          unitPriceUsd: i.unitPriceUsd,
          ivaRate: i.ivaRate
        })),
        subtotalUsd: round2(s.baseGeneral + s.baseReduced + s.baseExempt),
        totalIvaUsd: s.totalIva,
        totalUsd: s.totalAmountUsd,
        totalBs: s.totalAmountBs,
        exchangeRate: rate,
        paymentMethod: 'efectivo_bs',
        amountTenderedUsd: s.totalAmountUsd,
        changeUsd: 0,
        changeBs: 0,
        includedInZCut: false
      };
    }
    return null;
  }, [state.posTickets, state.sales, state.clients, storeName, rate]);

  const categories = useMemo(
    () => ['Todas', ...Array.from(new Set(state.products.map(p => p.category)))],
    [state.products]
  );

  const catalogProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return state.products.filter(p => {
      const matchCat = catalogCategory === 'Todas' || p.category === catalogCategory;
      const matchText =
        !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
      return matchCat && matchText;
    });
  }, [state.products, catalogSearch, catalogCategory]);

  const heldCount = (state.posHeldTickets || []).length;

  return (
    <div className="flex flex-col gap-2.5 lg:h-full min-h-0">
      {/* Aviso de feedback operativo */}
      {feedback && (
        <div
          className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-between gap-3 shrink-0 ${
            feedback.type === 'error'
              ? 'bg-[var(--erp-tomato-100)] border-[var(--erp-tomato-border)] text-[var(--erp-tomato-700)]'
              : feedback.type === 'success'
              ? 'bg-[var(--erp-fir-100)] border-[var(--erp-fir-border)] text-[var(--erp-fir-text)]'
              : 'bg-[var(--erp-bg-surface-alt)] border-[var(--erp-border-strong)] text-[var(--erp-text-primary)]'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'error' ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
            aria-label="Cerrar aviso"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Grilla principal POS: Izquierda Carrito + Teclas | Derecha Total, Cliente, Factura y Cortes */}
      <div className="flex-1 flex flex-col lg:flex-row gap-2.5 min-h-0">
        {/* COLUMNA IZQUIERDA (Principal) */}
        <div className="flex-1 flex flex-col gap-2.5 min-w-0 min-h-0">
          {/* Barra de escaneo / búsqueda rápida */}
          <form onSubmit={handleSearchSubmit} className="erp-card p-2.5 relative shrink-0">
            <div className="flex items-center gap-2">
              <div className="px-2.5 py-2 rounded-xl bg-[var(--erp-fir-100)] border border-[var(--erp-fir-border)] text-[var(--erp-fir-text)] font-mono font-extrabold text-xs shrink-0 whitespace-nowrap">
                LN {String(cart.length + 1).padStart(2, '0')}
              </div>

              <div className="relative flex-1 min-w-0">
                <Search
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--erp-text-muted)]"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Escanea código de barras o escribe el nombre del artículo (ej: cafe)..."
                  className="erp-input pl-10 text-sm font-medium"
                  autoFocus
                />

                {/* Autocompletado en vivo */}
                {quickMatches.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-[var(--erp-bg-surface)] border border-[var(--erp-border-strong)] rounded-xl shadow-lg z-30 overflow-hidden divide-y divide-[var(--erp-border)]">
                    {quickMatches.map(prod => (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => addProductToCart(prod, 1)}
                        className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--erp-bg-hover)] transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[var(--erp-fir-text)]">
                              {prod.code}
                            </span>
                            <span className="text-sm font-bold text-[var(--erp-text-primary)] truncate">
                              {prod.name}
                            </span>
                          </div>
                          <span className="text-[11px] text-[var(--erp-text-muted)]">
                            {prod.category} · Stock: {prod.stock} {prod.unit}
                          </span>
                        </div>
                        <div className="text-right shrink-0 font-mono tabular-nums">
                          <div className="text-xs font-extrabold text-[var(--erp-tomato-600)]">
                            {formatMoney(prod.priceUsd * rate, 'BS')}
                          </div>
                          <div className="text-[11px] text-[var(--erp-fir-text)] font-bold">
                            {formatMoney(prod.priceUsd, 'USD')}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button type="submit" className="erp-btn-primary py-2.5 px-4 shrink-0">
                <Plus size={16} />
                <span>Enter</span>
              </button>
            </div>
          </form>

          {/* Tabla de ítems del ticket */}
          <div className="erp-card flex-1 flex flex-col overflow-hidden min-h-[180px]">
            <div className="overflow-auto flex-1 flex flex-col">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-10">
                  <tr className="bg-[var(--erp-tomato-700)] text-[#FFFDF8] text-[11px] font-extrabold tracking-wider">
                    <th className="py-2.5 px-3.5 w-12">LN</th>
                    <th className="py-2.5 px-3.5">CÓDIGO</th>
                    <th className="py-2.5 px-3.5">DESCRIPCIÓN</th>
                    <th className="py-2.5 px-3.5 text-center">CANT.</th>
                    <th className="py-2.5 px-3.5 text-right">PRECIO</th>
                    <th className="py-2.5 px-3.5 text-right">TOTAL</th>
                    <th className="py-2.5 px-3.5 text-center">IVA</th>
                    <th className="py-2.5 px-3.5 text-center">ACCIONES</th>
                  </tr>
                </thead>
                {cart.length > 0 && (
                  <tbody className="divide-y divide-[var(--erp-border)] text-sm">
                    {cart.map((item, idx) => {
                      const isSelected = selectedLineId === item.id;
                      const lineUsd = round2(item.quantity * item.unitPriceUsd);
                      const lineBs = round2(lineUsd * rate);
                      const ivaText =
                        item.ivaRate === 'general'
                          ? `${state.taxRates.general}%`
                          : item.ivaRate === 'reduced'
                          ? `${state.taxRates.reduced}%`
                          : 'Exento';
                      return (
                        <tr
                          key={item.id}
                          onClick={() => setSelectedLineId(item.id)}
                          className={`transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[var(--erp-fir-100)]/65'
                              : 'hover:bg-[var(--erp-bg-hover)]/45'
                          }`}
                        >
                          <td className="py-3 px-4 font-mono tabular-nums text-xs font-bold text-[var(--erp-text-muted)]">
                            {String(idx + 1).padStart(2, '0')}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs font-bold text-[var(--erp-fir-text)]">
                            {item.code}
                          </td>
                          <td className="py-3 px-4 font-semibold text-[var(--erp-text-primary)]">
                            {item.description}
                          </td>
                          <td
                            className="py-3 px-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1 bg-[var(--erp-bg-surface-alt)] border border-[var(--erp-border)] rounded-lg px-1 py-0.5">
                              <button
                                type="button"
                                onClick={() => updateLineQuantity(item.id, item.quantity - 1)}
                                className="w-6 h-6 rounded flex items-center justify-center hover:bg-[var(--erp-bg-hover)] text-[var(--erp-text-primary)] cursor-pointer"
                                aria-label="Disminuir cantidad"
                              >
                                <Minus size={12} />
                              </button>
                              <span className="w-10 text-center font-mono tabular-nums text-xs font-bold">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateLineQuantity(item.id, item.quantity + 1)}
                                className="w-6 h-6 rounded flex items-center justify-center hover:bg-[var(--erp-bg-hover)] text-[var(--erp-text-primary)] cursor-pointer"
                                aria-label="Aumentar cantidad"
                              >
                                <Plus size={12} />
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">
                            <div className="font-bold text-[var(--erp-text-primary)]">
                              {formatMoney(item.unitPriceUsd * rate, 'BS')}
                            </div>
                            <div className="text-[11px] text-[var(--erp-text-muted)]">
                              {formatMoney(item.unitPriceUsd, 'USD')}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            <div className="font-extrabold text-[var(--erp-fir-text)]">
                              {formatMoney(lineBs, 'BS')}
                            </div>
                            <div className="text-[11px] text-[var(--erp-text-muted)]">
                              {formatMoney(lineUsd, 'USD')}
                            </div>
                          </td>
                          <td
                            className="py-3 px-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => cycleLineIva(item.id)}
                              title="Clic para cambiar tasa de IVA"
                              className={`text-xs font-bold px-2 py-1 rounded-lg border cursor-pointer ${
                                item.ivaRate === 'general'
                                  ? 'bg-[var(--erp-fir-100)] border-[var(--erp-fir-border)] text-[var(--erp-fir-text)]'
                                  : item.ivaRate === 'reduced'
                                  ? 'bg-[var(--erp-bg-surface-alt)] border-[var(--erp-border-strong)] text-[var(--erp-text-primary)]'
                                  : 'bg-[var(--erp-tomato-100)] border-[var(--erp-tomato-border)] text-[var(--erp-tomato-600)]'
                              }`}
                            >
                              {ivaText}
                            </button>
                          </td>
                          <td
                            className="py-3 px-4 text-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => updateLineQuantity(item.id, 0)}
                              className="p-1.5 rounded-lg text-[var(--erp-text-muted)] hover:text-[var(--erp-tomato-600)] hover:bg-[var(--erp-tomato-100)] transition-colors cursor-pointer"
                              title="Quitar línea"
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                )}
              </table>

              {/* Estado vacío centrado igual al boceto */}
              {cart.length === 0 && (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                  <div className="flex items-center gap-1 mb-3 text-[var(--erp-text-muted)] opacity-50" aria-hidden="true">
                    <span className="w-1 h-7 bg-current rounded-full" />
                    <span className="w-0.5 h-7 bg-current rounded-full" />
                    <span className="w-1.5 h-7 bg-current rounded-full" />
                    <span className="w-0.5 h-7 bg-current rounded-full" />
                    <span className="w-1 h-7 bg-current rounded-full" />
                    <span className="w-0.5 h-7 bg-current rounded-full" />
                  </div>
                  <h2 className="text-sm font-extrabold tracking-widest text-[var(--erp-text-secondary)]">
                    PUNTO DE VENTA LISTO
                  </h2>
                  <p className="text-xs text-[var(--erp-text-muted)] mt-1.5 max-w-md">
                    Escanea productos con el lector o escribe el nombre arriba. Pulsa [F2 Buscar] para ver todo el catálogo.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Barra inferior de teclas rápidas (F2 - F12) */}
          <div className="grid grid-cols-4 lg:grid-cols-8 gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCatalogOpen(true)}
              className="erp-card py-2 px-1.5 flex flex-col items-center justify-center gap-0.5 hover:bg-[var(--erp-bg-hover)] transition-colors cursor-pointer"
            >
              <Search size={16} className="text-[var(--erp-fir-text)]" />
              <span className="text-[11px] xl:text-xs font-bold text-[var(--erp-text-primary)] whitespace-nowrap">F2 Buscar</span>
              <span className="text-[10px] text-[var(--erp-text-muted)]">Catálogo</span>
            </button>

            <button
              type="button"
              onClick={() => setCreditModalOpen(true)}
              className="erp-card py-2 px-1.5 flex flex-col items-center justify-center gap-0.5 hover:bg-[var(--erp-bg-hover)] transition-colors cursor-pointer"
            >
              <ShieldCheck size={16} className="text-[var(--erp-fir-text)]" />
              <span className="text-[11px] xl:text-xs font-bold text-[var(--erp-text-primary)] whitespace-nowrap">F3 Límite</span>
              <span className="text-[10px] text-[var(--erp-text-muted)]">Crédito</span>
            </button>

            <button
              type="button"
              onClick={handleOpenQtyModal}
              className="erp-card py-2 px-1.5 flex flex-col items-center justify-center gap-0.5 hover:bg-[var(--erp-bg-hover)] transition-colors cursor-pointer"
            >
              <Plus size={16} className="text-[var(--erp-fir-text)]" />
              <span className="text-[11px] xl:text-xs font-bold text-[var(--erp-text-primary)] whitespace-nowrap">F4 Cantidad</span>
              <span className="text-[10px] text-[var(--erp-text-muted)]">Multiplicar</span>
            </button>

            <button
              type="button"
              onClick={handleRefundMinusOne}
              className="erp-card py-2 px-1.5 flex flex-col items-center justify-center gap-0.5 hover:bg-[var(--erp-bg-hover)] transition-colors cursor-pointer"
            >
              <RotateCcw size={16} className="text-[var(--erp-tomato-600)]" />
              <span className="text-[11px] xl:text-xs font-bold text-[var(--erp-text-primary)] whitespace-nowrap">F6 Reintegro</span>
              <span className="text-[10px] text-[var(--erp-text-muted)]">-1 Item</span>
            </button>

            <button
              type="button"
              onClick={handleHoldCurrentTicket}
              className="erp-card py-2 px-1.5 flex flex-col items-center justify-center gap-0.5 hover:bg-[var(--erp-bg-hover)] transition-colors cursor-pointer relative"
            >
              <Clock size={16} className="text-[var(--erp-fir-text)]" />
              <span className="text-[11px] xl:text-xs font-bold text-[var(--erp-text-primary)] whitespace-nowrap">
                F7 Espera {heldCount > 0 ? `(${heldCount})` : ''}
              </span>
              <span className="text-[10px] text-[var(--erp-text-muted)]">
                {cart.length > 0 ? 'Pausar' : 'Recuperar'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleOpenCheckout}
              className={`rounded-2xl border py-2 px-1.5 flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                cart.length > 0
                  ? 'bg-[var(--erp-fir-800)] border-[var(--erp-fir-700)] text-[var(--erp-fir-on-dark)] hover:bg-[var(--erp-fir-700)]'
                  : 'erp-card hover:bg-[var(--erp-bg-hover)] text-[var(--erp-text-primary)]'
              }`}
            >
              <Calculator
                size={16}
                className={cart.length > 0 ? 'text-[var(--erp-fir-on-dark)]' : 'text-[var(--erp-fir-text)]'}
              />
              <span className="text-[11px] xl:text-xs font-extrabold whitespace-nowrap">F8 Totalizar</span>
              <span
                className={`text-[10px] ${
                  cart.length > 0 ? 'text-[#B7D8C5]' : 'text-[var(--erp-text-muted)]'
                }`}
              >
                Cobrar
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (cart.length > 0) setConfirmVoidOpen(true);
              }}
              disabled={cart.length === 0}
              className="erp-card py-2 px-1.5 flex flex-col items-center justify-center gap-0.5 hover:bg-[var(--erp-tomato-100)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Trash2 size={16} className="text-[var(--erp-tomato-600)]" />
              <span className="text-[11px] xl:text-xs font-bold text-[var(--erp-tomato-600)] whitespace-nowrap">Anular</span>
              <span className="text-[10px] text-[var(--erp-text-muted)]">Limpiar</span>
            </button>

            <button
              type="button"
              onClick={() => setClientDirOpen(true)}
              className="erp-card py-2 px-1.5 flex flex-col items-center justify-center gap-0.5 hover:bg-[var(--erp-bg-hover)] transition-colors cursor-pointer"
            >
              <Users size={16} className="text-[var(--erp-fir-text)]" />
              <span className="text-[11px] xl:text-xs font-bold text-[var(--erp-text-primary)] whitespace-nowrap">F12 Clientes</span>
              <span className="text-[10px] text-[var(--erp-text-muted)]">Directorio</span>
            </button>
          </div>
        </div>

        {/* COLUMNA DERECHA (Panel de Totales, Cliente, Factura y Cortes) */}
        <aside className="w-full lg:w-[325px] xl:w-[355px] shrink-0 flex flex-col gap-2.5 justify-between min-h-0 lg:overflow-y-auto">
          {/* Card 1: TOTAL A PAGAR */}
          <div className="erp-card p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-[var(--erp-text-secondary)]">
              <span>TOTAL A PAGAR (BS.)</span>
              <span className="font-mono tabular-nums text-[var(--erp-text-muted)]">
                {totals.totalUnits} ítem(s)
              </span>
            </div>

            <div className="text-right space-y-0.5">
              <div className="text-3xl xl:text-[2.15rem] leading-tight font-extrabold font-mono tabular-nums text-[var(--erp-tomato-600)] tracking-tight">
                {formatMoney(totals.totalBs, 'BS')}
              </div>
              <div className="text-base font-extrabold font-mono tabular-nums text-[var(--erp-fir-text)]">
                {formatMoney(totals.totalUsd, 'USD')}
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--erp-border)] space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[var(--erp-text-secondary)]">Subtotal:</span>
                <span className="font-mono tabular-nums font-bold text-[var(--erp-text-primary)]">
                  {formatMoney(totals.subtotalBs, 'BS')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--erp-text-secondary)]">IVA ({state.taxRates.general}%):</span>
                <span className="font-mono tabular-nums font-bold text-[var(--erp-text-primary)]">
                  {formatMoney(totals.totalIvaBs, 'BS')}
                </span>
              </div>
              {totals.withholdingIva > 0 && (
                <div className="flex items-center justify-between text-[var(--erp-tomato-600)]">
                  <span>Ret. IVA ({selectedClient.withholdingIvaRate}%):</span>
                  <span className="font-mono tabular-nums font-bold">
                    {formatMoney(totals.withholdingIva * rate, 'BS')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: CLIENTE */}
          <div className="erp-card p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--erp-text-secondary)]">
                <Users size={13} className="text-[var(--erp-fir-text)]" />
                <span>CLIENTE</span>
              </div>
              <div className="flex items-center gap-2">
                {selectedClient.id !== 'cli-contado' && (
                  <button
                    type="button"
                    onClick={() => setSelectedClient(CONTADO_CLIENT)}
                    className="text-[11px] font-bold text-[var(--erp-tomato-600)] hover:underline cursor-pointer"
                  >
                    Contado
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setClientDirOpen(true)}
                  className="px-2 py-0.5 rounded-lg bg-[var(--erp-bg-surface-alt)] border border-[var(--erp-border)] text-[11px] font-bold text-[var(--erp-text-primary)] hover:bg-[var(--erp-bg-hover)] cursor-pointer"
                >
                  [F12]
                </button>
              </div>
            </div>

            <div className="space-y-0.5">
              <div className="font-mono text-[11px] font-bold text-[var(--erp-fir-text)]">
                {selectedClient.rif}
              </div>
              <div className="text-xs font-extrabold text-[var(--erp-text-primary)] truncate">
                {selectedClient.name}
              </div>
              <div className="text-[11px] text-[var(--erp-text-muted)] truncate">
                {selectedClient.address}
              </div>
            </div>

            <form onSubmit={handleQuickClientLookup} className="flex items-center gap-2">
              <input
                type="text"
                value={clientQuery}
                onChange={(e) => setClientQuery(e.target.value)}
                placeholder="Cédula/RIF + Enter"
                className="erp-input text-xs py-1.5"
              />
              <button type="submit" className="erp-btn-secondary py-1.5 px-3 shrink-0">
                Buscar
              </button>
            </form>
          </div>

          {/* Card 3: FACTURA Nº Y FECHA / HORA */}
          <div className="erp-card p-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div className="erp-surface-alt p-2">
                <span className="block text-[10px] font-bold text-[var(--erp-text-muted)]">
                  FACTURA Nº
                </span>
                <span className="block font-mono tabular-nums text-xs font-extrabold text-[var(--erp-text-primary)] mt-0.5">
                  {nextInvoiceNum}
                </span>
              </div>
              <div className="erp-surface-alt p-2 text-right">
                <span className="block text-[10px] font-bold text-[var(--erp-text-muted)]">
                  FECHA / HORA
                </span>
                <span className="block font-mono tabular-nums text-[11px] font-bold text-[var(--erp-text-primary)] mt-0.5">
                  {now.toLocaleDateString('es-VE')} · {now.toLocaleTimeString('es-VE')}
                </span>
              </div>
            </div>
          </div>

          {/* Card 4: Operaciones de Caja (Corte X, Corte Z, Habladores, Último Ticket) */}
          <div className="erp-card p-3 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCorteModalType('X')}
                className="erp-btn-secondary py-2 justify-center"
              >
                <BarChart3 size={14} className="text-[var(--erp-fir-text)]" />
                <span>Corte X</span>
              </button>
              <button
                type="button"
                onClick={() => setCorteModalType('Z')}
                className="erp-btn-accent py-2 justify-center"
              >
                <BarChart3 size={14} />
                <span>Corte Z</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setHabladoresOpen(true)}
              className="w-full py-2 px-3 rounded-xl border border-[var(--erp-border-strong)] bg-[var(--erp-bg-surface-alt)] hover:bg-[var(--erp-bg-hover)] text-[var(--erp-text-primary)] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Tag size={14} className="text-[var(--erp-tomato-600)]" />
              <span>Habladores / Anaquel</span>
            </button>

            <button
              type="button"
              onClick={() => setLastTicketOpen(true)}
              className="w-full py-2 px-3 rounded-xl border border-[var(--erp-fir-border)] bg-[var(--erp-fir-100)] hover:bg-[var(--erp-fir-800)] text-[var(--erp-fir-text)] hover:text-[var(--erp-fir-on-dark)] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Receipt size={14} />
              <span>Último Ticket</span>
            </button>
          </div>
        </aside>
      </div>

      {/* ==================== MODAL: CATÁLOGO DE PRODUCTOS (F2) ==================== */}
      {catalogOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="erp-modal w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="erp-modal-header px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Search size={18} className="text-[var(--erp-tomato-500)]" />
                <h2 className="font-bold text-base">Catálogo de Productos [F2]</h2>
              </div>
              <button
                type="button"
                onClick={() => setCatalogOpen(false)}
                className="text-white/75 hover:text-white p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search size={15} className="absolute left-3.5 top-3 text-[var(--erp-text-muted)]" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Buscar por código o nombre..."
                    className="erp-input pl-10 text-xs"
                    autoFocus
                  />
                </div>
                <select
                  value={catalogCategory}
                  onChange={(e) => setCatalogCategory(e.target.value)}
                  className="erp-select sm:w-48 text-xs font-bold cursor-pointer"
                >
                  {categories.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {catalogProducts.map(prod => (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => {
                      addProductToCart(prod, 1);
                      setCatalogOpen(false);
                    }}
                    className="erp-surface-alt p-3.5 text-left hover:border-[var(--erp-fir-800)] hover:bg-[var(--erp-bg-hover)] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold text-[var(--erp-fir-text)]">
                        {prod.code} · {prod.category}
                      </div>
                      <div className="text-sm font-bold text-[var(--erp-text-primary)] truncate mt-0.5">
                        {prod.name}
                      </div>
                      <div
                        className={`text-xs mt-1 font-semibold ${
                          prod.stock > 0 ? 'text-[var(--erp-text-secondary)]' : 'text-[var(--erp-tomato-600)]'
                        }`}
                      >
                        Stock: {prod.stock} {prod.unit}
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <div className="text-sm font-extrabold text-[var(--erp-tomato-600)]">
                        {formatMoney(prod.priceUsd * rate, 'BS')}
                      </div>
                      <div className="text-xs font-bold text-[var(--erp-fir-text)]">
                        {formatMoney(prod.priceUsd, 'USD')}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {catalogProducts.length === 0 && (
                <p className="text-center text-xs text-[var(--erp-text-muted)] py-8">
                  No hay productos que coincidan con tu búsqueda.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: LÍMITE DE CRÉDITO (F3) ==================== */}
      {creditModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="erp-modal w-full max-w-md overflow-hidden">
            <div className="erp-modal-header px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-[var(--erp-tomato-500)]" />
                <h2 className="font-bold text-sm">Límite y Condición de Crédito [F3]</h2>
              </div>
              <button
                type="button"
                onClick={() => setCreditModalOpen(false)}
                className="text-white/75 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm">
              <div className="erp-surface-alt p-4 space-y-2">
                <div className="text-xs font-bold text-[var(--erp-text-muted)]">Cliente activo</div>
                <div className="font-extrabold text-[var(--erp-text-primary)]">{selectedClient.name}</div>
                <div className="font-mono text-xs text-[var(--erp-fir-text)]">{selectedClient.rif}</div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="erp-surface-alt p-3">
                  <span className="text-[var(--erp-text-muted)] block">Límite aprobado</span>
                  <span className="font-mono tabular-nums font-extrabold text-base text-[var(--erp-fir-text)]">
                    {formatMoney(selectedClient.creditLimit, 'USD')}
                  </span>
                </div>
                <div className="erp-surface-alt p-3">
                  <span className="text-[var(--erp-text-muted)] block">Plazo de crédito</span>
                  <span className="font-mono tabular-nums font-extrabold text-base text-[var(--erp-text-primary)]">
                    {selectedClient.creditDays} días
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCreditModalOpen(false);
                    setClientDirOpen(true);
                  }}
                  className="erp-btn-secondary"
                >
                  Cambiar Cliente [F12]
                </button>
                <button type="button" onClick={() => setCreditModalOpen(false)} className="erp-btn-primary">
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: MULTIPLICAR CANTIDAD (F4) ==================== */}
      {qtyModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="erp-modal w-full max-w-sm overflow-hidden">
            <div className="erp-modal-header px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plus size={18} className="text-[var(--erp-tomato-500)]" />
                <h2 className="font-bold text-sm">Ajustar Cantidad [F4]</h2>
              </div>
              <button
                type="button"
                onClick={() => setQtyModalOpen(false)}
                className="text-white/75 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (selectedLineId) {
                  const val = parseFloat(qtyDraft);
                  if (!isNaN(val) && val > 0) {
                    updateLineQuantity(selectedLineId, val);
                  }
                }
                setQtyModalOpen(false);
              }}
              className="p-5 space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                  Nueva cantidad para la línea seleccionada
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={qtyDraft}
                  onChange={(e) => setQtyDraft(e.target.value)}
                  className="erp-input font-mono text-lg font-extrabold text-right"
                  autoFocus
                />
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 5, 10].map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setQtyDraft(String(n))}
                    className="erp-btn-secondary py-2 justify-center font-mono"
                  >
                    ×{n}
                  </button>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setQtyModalOpen(false)} className="erp-btn-secondary">
                  Cancelar
                </button>
                <button type="submit" className="erp-btn-primary">
                  Aplicar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: TICKETS EN ESPERA (F7) ==================== */}
      {holdModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="erp-modal w-full max-w-lg overflow-hidden">
            <div className="erp-modal-header px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PauseCircle size={18} className="text-[var(--erp-tomato-500)]" />
                <h2 className="font-bold text-sm">Tickets en Espera [F7]</h2>
              </div>
              <button
                type="button"
                onClick={() => setHoldModalOpen(false)}
                className="text-white/75 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-3 max-h-[65vh] overflow-y-auto">
              {(state.posHeldTickets || []).length === 0 ? (
                <p className="text-center text-xs text-[var(--erp-text-muted)] py-8">
                  No hay tickets pausados en espera.
                </p>
              ) : (
                (state.posHeldTickets || []).map(held => {
                  const heldTotalUsd = held.items.reduce(
                    (s, i) => s + i.quantity * i.unitPriceUsd,
                    0
                  );
                  return (
                    <div
                      key={held.id}
                      className="erp-surface-alt p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[var(--erp-text-primary)] truncate">
                          {held.clientName}
                        </div>
                        <div className="text-xs text-[var(--erp-text-muted)]">
                          {held.items.length} línea(s) · {new Date(held.createdAt).toLocaleTimeString('es-VE')}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono tabular-nums text-xs font-extrabold text-[var(--erp-fir-text)]">
                          {formatMoney(heldTotalUsd * rate, 'BS')}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleResumeHeldTicket(held.id)}
                          className="erp-btn-primary py-1.5 px-3"
                        >
                          <Play size={12} />
                          <span>Retomar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removePosHeldTicket(held.id)}
                          className="p-1.5 rounded-lg text-[var(--erp-tomato-600)] hover:bg-[var(--erp-tomato-100)] cursor-pointer"
                          title="Descartar"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: TOTALIZAR / COBRAR (F8) ==================== */}
      {checkoutOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="erp-modal w-full max-w-xl overflow-hidden">
            <div className="erp-modal-header px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Calculator size={18} className="text-[var(--erp-tomato-500)]" />
                <h2 className="font-bold text-base">Totalizar y Cobrar Factura {nextInvoiceNum}</h2>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="text-white/75 hover:text-white p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Total a cobrar */}
              <div className="erp-surface-alt p-4 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-[var(--erp-text-secondary)] block">
                    Total a Cobrar ({selectedClient.name})
                  </span>
                  <span className="text-2xl font-extrabold font-mono tabular-nums text-[var(--erp-tomato-600)]">
                    {formatMoney(totals.totalBs, 'BS')}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-[var(--erp-text-muted)] block">
                    Equivalente USD
                  </span>
                  <span className="text-xl font-extrabold font-mono tabular-nums text-[var(--erp-fir-text)]">
                    {formatMoney(totals.totalUsd, 'USD')}
                  </span>
                </div>
              </div>

              {/* Métodos de pago */}
              <div>
                <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-2">
                  Forma de Pago
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PAYMENT_METHODS.map(m => {
                    const active = paymentMethod === m.id;
                    const Icon =
                      m.id === 'pago_movil'
                        ? Smartphone
                        : m.id === 'punto_venta' || m.id === 'credito'
                        ? CreditCard
                        : Banknote;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(m.id);
                          setTenderedInput(
                            m.id === 'credito'
                              ? '0'
                              : m.currency === 'BS'
                              ? totals.totalBs.toFixed(2)
                              : totals.totalUsd.toFixed(2)
                          );
                        }}
                        className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors ${
                          active
                            ? 'bg-[var(--erp-fir-800)] border-[var(--erp-fir-700)] text-[var(--erp-fir-on-dark)]'
                            : 'bg-[var(--erp-bg-surface)] border-[var(--erp-border)] text-[var(--erp-text-primary)] hover:bg-[var(--erp-bg-hover)]'
                        }`}
                      >
                        <Icon size={14} />
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {paymentMethod !== 'credito' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[var(--erp-text-secondary)] mb-1.5">
                      Monto Recibido ({activeMethodMeta.currency === 'BS' ? 'Bs.' : 'USD'})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={tenderedInput}
                      onChange={(e) => setTenderedInput(e.target.value)}
                      className="erp-input font-mono text-lg font-extrabold text-right"
                      autoFocus
                    />
                  </div>
                  <div className="erp-surface-alt p-3 flex flex-col justify-center text-right">
                    <span className="text-xs font-bold text-[var(--erp-text-secondary)]">Vuelto</span>
                    <span className="text-lg font-extrabold font-mono tabular-nums text-[var(--erp-fir-text)]">
                      {formatMoney(changeBs, 'BS')}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-[var(--erp-text-muted)]">
                      {formatMoney(changeUsd, 'USD')}
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  className={`p-3.5 rounded-xl border text-xs font-semibold ${
                    creditExceeded
                      ? 'bg-[var(--erp-tomato-100)] border-[var(--erp-tomato-border)] text-[var(--erp-tomato-700)]'
                      : 'bg-[var(--erp-fir-100)] border-[var(--erp-fir-border)] text-[var(--erp-fir-text)]'
                  }`}
                >
                  {selectedClient.id === 'cli-contado'
                    ? 'Debes seleccionar un cliente registrado [F12] para facturar a crédito.'
                    : creditExceeded
                    ? `El total (${formatMoney(totals.totalUsd, 'USD')}) supera el límite disponible (${formatMoney(selectedClient.creditLimit, 'USD')}).`
                    : `Venta a crédito a ${selectedClient.creditDays} días. Se cargará a Cuentas por Cobrar.`}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-[var(--erp-border)]">
                <button type="button" onClick={() => setCheckoutOpen(false)} className="erp-btn-secondary">
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleFinalizeSale}
                  disabled={creditExceeded}
                  className="erp-btn-primary px-6"
                >
                  <CheckCircle2 size={15} />
                  <span>Emitir Factura y Cobrar</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: DIRECTORIO DE CLIENTES (F12) ==================== */}
      {clientDirOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="erp-modal w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="erp-modal-header px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Users size={18} className="text-[var(--erp-tomato-500)]" />
                <h2 className="font-bold text-base">Directorio de Clientes [F12]</h2>
              </div>
              <button
                type="button"
                onClick={() => setClientDirOpen(false)}
                className="text-white/75 hover:text-white p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search size={15} className="absolute left-3.5 top-3 text-[var(--erp-text-muted)]" />
                  <input
                    type="text"
                    value={clientDirSearch}
                    onChange={(e) => setClientDirSearch(e.target.value)}
                    placeholder="Buscar cliente por RIF o nombre..."
                    className="erp-input pl-10 text-xs"
                    autoFocus
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setNewClientModalOpen(true)}
                  className="erp-btn-primary shrink-0"
                >
                  <UserPlus size={14} />
                  <span>Nuevo Cliente</span>
                </button>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedClient(CONTADO_CLIENT);
                    setClientDirOpen(false);
                  }}
                  className="w-full erp-surface-alt p-3.5 text-left hover:border-[var(--erp-fir-800)] flex items-center justify-between cursor-pointer"
                >
                  <div>
                    <div className="font-mono text-xs font-bold text-[var(--erp-fir-text)]">
                      {CONTADO_CLIENT.rif}
                    </div>
                    <div className="font-extrabold text-sm text-[var(--erp-text-primary)]">
                      {CONTADO_CLIENT.name}
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[var(--erp-text-secondary)]">Mostrador</span>
                </button>

                {state.clients
                  .filter(
                    c =>
                      c.name.toLowerCase().includes(clientDirSearch.toLowerCase()) ||
                      c.rif.toLowerCase().includes(clientDirSearch.toLowerCase())
                  )
                  .map(c => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedClient(c);
                        setClientDirOpen(false);
                      }}
                      className="w-full erp-surface-alt p-3.5 text-left hover:border-[var(--erp-fir-800)] flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-bold text-[var(--erp-fir-text)]">
                          {c.rif}
                        </div>
                        <div className="font-bold text-sm text-[var(--erp-text-primary)] truncate">
                          {c.name}
                        </div>
                        <div className="text-[11px] text-[var(--erp-text-muted)] truncate">
                          {c.address}
                        </div>
                      </div>
                      <div className="text-right shrink-0 text-xs font-mono tabular-nums">
                        <div className="font-bold text-[var(--erp-text-primary)]">
                          Lím: {formatMoney(c.creditLimit, 'USD')}
                        </div>
                        <div className="text-[11px] text-[var(--erp-text-muted)]">
                          Ret IVA {c.withholdingIvaRate}%
                        </div>
                      </div>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CONFIRMAR ANULAR ==================== */}
      {confirmVoidOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="erp-modal w-full max-w-sm overflow-hidden">
            <div className="erp-modal-header px-5 py-3.5 flex items-center justify-between">
              <h2 className="font-bold text-sm">Anular Ticket en Curso</h2>
              <button
                type="button"
                onClick={() => setConfirmVoidOpen(false)}
                className="text-white/75 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-[var(--erp-text-secondary)]">
                ¿Deseas limpiar los {cart.length} ítem(s) del ticket actual? Esta acción no afecta facturas ya emitidas.
              </p>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setConfirmVoidOpen(false)} className="erp-btn-secondary">
                  Volver
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCart([]);
                    setSelectedLineId(null);
                    setSelectedClient(CONTADO_CLIENT);
                    setConfirmVoidOpen(false);
                    setFeedback({ type: 'info', message: 'Ticket anulado y caja lista para nueva venta.' });
                  }}
                  className="erp-btn-accent"
                >
                  Sí, Limpiar Ticket
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CORTE X / CORTE Z ==================== */}
      {corteModalType && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="erp-modal w-full max-w-md overflow-hidden">
            <div className="erp-modal-header px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 size={18} className="text-[var(--erp-tomato-500)]" />
                <h2 className="font-bold text-base">
                  Reporte Fiscal Corte {corteModalType}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCorteModalType(null)}
                className="text-white/75 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="erp-surface-alt p-4 space-y-2">
                <div className="font-extrabold text-sm text-[var(--erp-text-primary)]">
                  {state.company?.name}
                </div>
                <div className="text-[var(--erp-text-secondary)]">
                  {now.toLocaleString('es-VE')}
                </div>
                {state.posLastZCutAt && (
                  <div className="text-[11px] text-[var(--erp-text-muted)]">
                    Último Corte Z: {new Date(state.posLastZCutAt).toLocaleString('es-VE')}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="erp-surface-alt p-3">
                  <span className="text-[var(--erp-text-muted)] block">Tickets del Turno</span>
                  <span className="text-lg font-extrabold font-mono tabular-nums text-[var(--erp-text-primary)]">
                    {corteSummary.count}
                  </span>
                </div>
                <div className="erp-surface-alt p-3 text-right">
                  <span className="text-[var(--erp-text-muted)] block">Total Ventas Bs.</span>
                  <span className="text-lg font-extrabold font-mono tabular-nums text-[var(--erp-tomato-600)]">
                    {formatMoney(corteSummary.totalBs, 'BS')}
                  </span>
                </div>
              </div>

              <div className="border border-[var(--erp-border)] rounded-xl p-3 space-y-2">
                <div className="font-bold text-[var(--erp-text-secondary)]">Desglose por Forma de Pago</div>
                {corteSummary.byMethod.length === 0 ? (
                  <p className="text-[var(--erp-text-muted)]">Sin ventas registradas desde el último Corte Z.</p>
                ) : (
                  corteSummary.byMethod.map(m => (
                    <div key={m.id} className="flex items-center justify-between font-mono tabular-nums">
                      <span className="font-sans text-[var(--erp-text-primary)]">
                        {m.label} ({m.count})
                      </span>
                      <span className="font-bold text-[var(--erp-fir-text)]">
                        {formatMoney(m.bs, 'BS')} ({formatMoney(m.usd, 'USD')})
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => window.print()} className="erp-btn-secondary">
                  <Printer size={14} />
                  <span>Imprimir</span>
                </button>
                {corteModalType === 'Z' ? (
                  <button
                    type="button"
                    onClick={() => {
                      const closed = closePosZCut();
                      setCorteModalType(null);
                      setFeedback({
                        type: 'success',
                        message: `Corte Z ejecutado. Se cerraron ${closed} ticket(s) del turno.`
                      });
                    }}
                    className="erp-btn-accent"
                  >
                    Ejecutar Cierre Z
                  </button>
                ) : (
                  <button type="button" onClick={() => setCorteModalType(null)} className="erp-btn-primary">
                    Cerrar
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: HABLADORES / ANAQUEL ==================== */}
      {habladoresOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="erp-modal w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="erp-modal-header px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag size={18} className="text-[var(--erp-tomato-500)]" />
                <h2 className="font-bold text-base">Habladores de Precio / Anaquel</h2>
              </div>
              <button
                type="button"
                onClick={() => setHabladoresOpen(false)}
                className="text-white/75 hover:text-white p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              <div className="flex flex-wrap gap-2">
                {state.products.map(p => {
                  const selected = selectedTagIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        setSelectedTagIds(prev =>
                          prev.includes(p.id) ? prev.filter(id => id !== p.id) : [...prev, p.id]
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                        selected
                          ? 'bg-[var(--erp-fir-800)] border-[var(--erp-fir-700)] text-[var(--erp-fir-on-dark)]'
                          : 'bg-[var(--erp-bg-surface-alt)] border-[var(--erp-border)] text-[var(--erp-text-primary)]'
                      }`}
                    >
                      {p.code} · {p.name}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {state.products
                  .filter(p => selectedTagIds.includes(p.id))
                  .map(p => (
                    <div
                      key={p.id}
                      className="border-2 border-dashed border-[var(--erp-border-strong)] rounded-xl p-4 bg-[var(--erp-bg-surface)] space-y-2"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-[var(--erp-text-muted)]">
                        <span>{p.code}</span>
                        <span>REF {formatMoney(p.priceUsd, 'USD')}</span>
                      </div>
                      <div className="text-sm font-extrabold text-[var(--erp-text-primary)]">
                        {p.name}
                      </div>
                      <div className="text-2xl font-extrabold font-mono tabular-nums text-[var(--erp-tomato-600)]">
                        {formatMoney(p.priceUsd * rate, 'BS')}
                      </div>
                      <div className="text-[11px] text-[var(--erp-text-secondary)]">
                        Precio sujeto a tasa BCV ({formatMoney(rate, 'BS')}/USD) · IVA no incluido
                      </div>
                    </div>
                  ))}
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-[var(--erp-border)] flex justify-end gap-2">
              <button type="button" onClick={() => setHabladoresOpen(false)} className="erp-btn-secondary">
                Cerrar
              </button>
              <button type="button" onClick={() => window.print()} className="erp-btn-primary">
                <Printer size={14} />
                <span>Imprimir Habladores</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: ÚLTIMO TICKET ==================== */}
      {lastTicketOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="erp-modal w-full max-w-md overflow-hidden">
            <div className="erp-modal-header px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt size={18} className="text-[var(--erp-tomato-500)]" />
                <h2 className="font-bold text-sm">Comprobante de Venta (Último Ticket)</h2>
              </div>
              <button
                type="button"
                onClick={() => setLastTicketOpen(false)}
                className="text-white/75 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {!latestTicket ? (
                <p className="text-center text-xs text-[var(--erp-text-muted)] py-8">
                  Aún no se han emitido tickets de venta en el sistema.
                </p>
              ) : (
                <div className="erp-surface-alt p-4 font-mono text-xs space-y-3">
                  <div className="text-center space-y-0.5 border-b border-dashed border-[var(--erp-border-strong)] pb-3">
                    <div className="font-extrabold text-sm text-[var(--erp-text-primary)]">
                      {state.company?.name}
                    </div>
                    <div className="text-[var(--erp-text-secondary)]">RIF: {state.company?.rif}</div>
                    <div className="text-[var(--erp-text-muted)]">{latestTicket.branch}</div>
                  </div>

                  <div className="space-y-0.5 text-[11px]">
                    <div>FACTURA Nº: {latestTicket.invoiceNumber}</div>
                    <div>CONTROL Nº: {latestTicket.controlNumber}</div>
                    <div>FECHA: {new Date(latestTicket.date).toLocaleString('es-VE')}</div>
                    <div>CLIENTE: {latestTicket.clientName} ({latestTicket.clientRif})</div>
                  </div>

                  <div className="border-t border-b border-dashed border-[var(--erp-border-strong)] py-2 space-y-1.5">
                    {latestTicket.items.map(it => (
                      <div key={it.id} className="flex justify-between gap-2">
                        <span className="truncate">
                          {it.quantity}× {it.description}
                        </span>
                        <span className="tabular-nums shrink-0 font-bold">
                          {formatMoney(it.quantity * it.unitPriceUsd * latestTicket.exchangeRate, 'BS')}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1 tabular-nums">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>{formatMoney(latestTicket.subtotalUsd * latestTicket.exchangeRate, 'BS')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>IVA:</span>
                      <span>{formatMoney(latestTicket.totalIvaUsd * latestTicket.exchangeRate, 'BS')}</span>
                    </div>
                    <div className="flex justify-between text-sm font-extrabold text-[var(--erp-tomato-600)] pt-1">
                      <span>TOTAL:</span>
                      <span>{formatMoney(latestTicket.totalBs, 'BS')}</span>
                    </div>
                    <div className="flex justify-between text-[var(--erp-fir-text)] font-bold">
                      <span>REF USD:</span>
                      <span>{formatMoney(latestTicket.totalUsd, 'USD')}</span>
                    </div>
                    {latestTicket.changeBs > 0 && (
                      <div className="flex justify-between text-[var(--erp-text-secondary)]">
                        <span>Vuelto:</span>
                        <span>{formatMoney(latestTicket.changeBs, 'BS')}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setLastTicketOpen(false)} className="erp-btn-secondary">
                  Cerrar
                </button>
                {latestTicket && (
                  <button type="button" onClick={() => window.print()} className="erp-btn-primary">
                    <Printer size={14} />
                    <span>Imprimir</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal rápido para registrar cliente nuevo desde POS */}
      <ClientModal
        isOpen={newClientModalOpen}
        onClose={() => setNewClientModalOpen(false)}
        onSave={(data) => {
          if (!('id' in data)) {
            addClient(data);
            setNewClientModalOpen(false);
            setFeedback({
              type: 'success',
              message: `Cliente "${data.name}" registrado. Selecciónalo en el directorio.`
            });
          }
        }}
      />
    </div>
  );
};
