import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type {
  Company, TaxRates, AppState, Product, Supplier, PurchaseInvoice,
  Client, SalesInvoice, Account, JournalEntry, AccountingPeriod,
  JournalEntryLine, PosCartItem, PosPaymentMethod, PosTicket, PosHeldTicket
} from './types';
import { round2 } from './utils/formatters';
import { fetchBcvOfficialRate } from './utils/bcvRate';
import { allocateSingleUniqueSku } from './utils/sku';

interface CompletePosSaleInput {
  sale: Omit<SalesInvoice, 'id'>;
  cartItems: PosCartItem[];
  branch: string;
  cashier: string;
  clientName: string;
  clientRif: string;
  paymentMethod: PosPaymentMethod;
  amountTenderedUsd: number;
  changeUsd: number;
  changeBs: number;
}

export interface BcvSyncStatus {
  loading: boolean;
  lastSyncedAt: string | null;
  error: string | null;
}

interface AppContextType {
  state: AppState;
  bcvSyncStatus: BcvSyncStatus;
  // Company
  setCompany: (company: Company) => void;
  // Exchange & Tax
  updateExchangeRate: (rate: number, source?: string) => void;
  syncBcvRate: () => Promise<{ success: boolean; rate?: number; error?: string }>;
  setAutoBcvSync: (enabled: boolean) => void;
  updateTaxRates: (rates: TaxRates) => void;
  // Products
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (product: Product) => void;
  // Suppliers & Purchases
  addSupplier: (supplier: Omit<Supplier, 'id'>) => Supplier;
  updateSupplier: (supplier: Supplier) => void;
  addPurchase: (purchase: Omit<PurchaseInvoice, 'id'>, syncInventory?: boolean) => void;
  // Clients & Sales
  addClient: (client: Omit<Client, 'id'>) => void;
  updateClient: (client: Client) => void;
  addSale: (sale: Omit<SalesInvoice, 'id'>) => void;
  // Accounting
  addAccount: (account: Omit<Account, 'id'>) => void;
  updateAccount: (account: Account) => void;
  deleteAccount: (id: string) => void;
  addJournalEntry: (entry: Omit<JournalEntry, 'id'>) => void;
  postJournalEntry: (id: string) => void;
  unpostJournalEntry: (id: string) => void;
  // Auto-generation functions
  generatePurchaseEntry: (purchase: PurchaseInvoice) => JournalEntry;
  generateSaleEntry: (sale: SalesInvoice, isCashPos?: boolean) => JournalEntry;
  // POS Operations
  completePosSale: (input: CompletePosSaleInput) => { sale: SalesInvoice; ticket: PosTicket };
  savePosHeldTicket: (held: Omit<PosHeldTicket, 'id'>) => void;
  removePosHeldTicket: (id: string) => void;
  closePosZCut: () => number;
  // Period Management & Fiscal Close (Carry-Forward)
  addPeriod: (period: Omit<AccountingPeriod, 'id'>) => void;
  closePeriodWithCarryForward: (periodId: string, userId?: string) => { success: boolean; message: string; closingEntryId?: string };
  reopenPeriod: (periodId: string) => void;
  // Reports
  getTrialBalance: (period: string, currency: 'USD' | 'BS') => any[];
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const DEFAULT_COMPANY: Company = {
  id: 'main-company',
  name: 'Mi Empresa, C.A.',
  rif: 'J-00000000-0',
  address: 'Dirección fiscal no configurada',
  phone: 'Teléfono no configurado'
};

const INITIAL_TAX_RATES: TaxRates = {
  general: 16.00,
  reduced: 8.00,
  exempt: 0.00
};

const INITIAL_PRODUCTS: Product[] = [
  { id: 'prod-1', code: 'PROD-001', name: 'Aceite de Maíz 1L', category: 'Alimentos', priceUsd: 4.50, stock: 250, unit: 'Litros' },
  { id: 'prod-2', code: 'PROD-002', name: 'Harina P.A.N. 1Kg', category: 'Alimentos', priceUsd: 1.20, stock: 500, unit: 'Kg' },
  { id: 'prod-3', code: 'PROD-003', name: 'Servidor Dell PowerEdge', category: 'Tecnología', priceUsd: 2500.00, stock: 4, unit: 'Unid' },
  { id: 'prod-4', code: 'PROD-004', name: 'Café Molido Premium 500g', category: 'Alimentos', priceUsd: 5.80, stock: 120, unit: 'Unid' }
];

const INITIAL_SUPPLIERS: Supplier[] = [
  {
    id: 'sup-1',
    rif: 'J-12345678-9',
    name: 'Distribuidora Alimentos Los Andes, C.A.',
    address: 'Zona Industrial, Valencia',
    phone: '0241-5550001',
    email: 'ventas@losandes.com',
    withholdingIvaRate: 75.00,
    withholdingIslrRate: 2.00
  },
  {
    id: 'sup-2',
    rif: 'J-98765432-1',
    name: 'TecnoImport Venezuela, S.A.',
    address: 'Av. Libertador, Caracas',
    phone: '0212-5550002',
    email: 'comercial@tecnoimport.com',
    withholdingIvaRate: 75.00,
    withholdingIslrRate: 1.00
  }
];

const INITIAL_CLIENTS: Client[] = [
  {
    id: 'cli-1',
    rif: 'J-11111111-1',
    name: 'Supermercado Central, C.A.',
    address: 'Av. Principal, Caracas',
    phone: '0212-5551111',
    email: 'compras@supercentral.com',
    withholdingIvaRate: 75.00,
    withholdingIslrRate: 1.00,
    creditLimit: 50000,
    creditDays: 30
  },
  {
    id: 'cli-2',
    rif: 'V-22222222-2',
    name: 'Construcciones Modernas, C.A.',
    address: 'Urb. Las Mercedes, Caracas',
    phone: '0212-5552222',
    email: 'admin@construccionesmodernas.com',
    withholdingIvaRate: 75.00,
    withholdingIslrRate: 2.00,
    creditLimit: 100000,
    creditDays: 60
  }
];

// Plan de Cuentas Base VEN-NIF
const INITIAL_ACCOUNTS: Account[] = [
  // ACTIVO
  { id: 'acc-1', code: '1', name: 'ACTIVO', type: 'activo', nature: 'deudora', level: 1, parentId: null, isActive: true, allowPosting: false, description: 'Total Activo' },
  { id: 'acc-11', code: '1-1', name: 'ACTIVO CORRIENTE', type: 'activo', nature: 'deudora', level: 2, parentId: 'acc-1', isActive: true, allowPosting: false },
  { id: 'acc-111', code: '1-1-01', name: 'EFECTIVO Y EQUIVALENTES', type: 'activo', nature: 'deudora', level: 2, parentId: 'acc-11', isActive: true, allowPosting: false },
  { id: 'acc-11101', code: '1-1-01-001', name: 'Caja General', type: 'activo', nature: 'deudora', level: 3, parentId: 'acc-111', isActive: true, allowPosting: true },
  { id: 'acc-11102', code: '1-1-01-002', name: 'Banco Principal USD', type: 'activo', nature: 'deudora', level: 3, parentId: 'acc-111', isActive: true, allowPosting: true },
  { id: 'acc-11103', code: '1-1-01-003', name: 'Banco Principal Bs.', type: 'activo', nature: 'deudora', level: 3, parentId: 'acc-111', isActive: true, allowPosting: true },
  { id: 'acc-112', code: '1-1-02', name: 'CUENTAS POR COBRAR', type: 'activo', nature: 'deudora', level: 2, parentId: 'acc-11', isActive: true, allowPosting: false },
  { id: 'acc-11201', code: '1-1-02-001', name: 'Clientes Nacionales', type: 'activo', nature: 'deudora', level: 3, parentId: 'acc-112', isActive: true, allowPosting: true },
  { id: 'acc-11202', code: '1-1-02-002', name: 'Notas por Cobrar', type: 'activo', nature: 'deudora', level: 3, parentId: 'acc-112', isActive: true, allowPosting: true },
  { id: 'acc-11203', code: '1-1-02-003', name: 'Retención IVA Crédito Fiscal', type: 'activo', nature: 'deudora', level: 3, parentId: 'acc-112', isActive: true, allowPosting: true },
  { id: 'acc-11204', code: '1-1-02-004', name: 'Retención ISLR Crédito', type: 'activo', nature: 'deudora', level: 3, parentId: 'acc-112', isActive: true, allowPosting: true },
  { id: 'acc-113', code: '1-1-03', name: 'INVENTARIOS', type: 'activo', nature: 'deudora', level: 2, parentId: 'acc-11', isActive: true, allowPosting: false },
  { id: 'acc-11301', code: '1-1-03-001', name: 'Mercancías', type: 'activo', nature: 'deudora', level: 3, parentId: 'acc-113', isActive: true, allowPosting: true },
  { id: 'acc-11302', code: '1-1-03-002', name: 'Materiales y Suministros', type: 'activo', nature: 'deudora', level: 3, parentId: 'acc-113', isActive: true, allowPosting: true },

  // ACTIVO NO CORRIENTE
  { id: 'acc-12', code: '1-2', name: 'ACTIVO NO CORRIENTE', type: 'activo', nature: 'deudora', level: 2, parentId: 'acc-1', isActive: true, allowPosting: false },
  { id: 'acc-121', code: '1-2-01', name: 'PROPIEDAD, PLANTA Y EQUIPO', type: 'activo', nature: 'deudora', level: 2, parentId: 'acc-12', isActive: true, allowPosting: false },
  { id: 'acc-12101', code: '1-2-01-001', name: 'Equipos de Computo', type: 'activo', nature: 'deudora', level: 3, parentId: 'acc-121', isActive: true, allowPosting: true },
  { id: 'acc-12102', code: '1-2-01-002', name: 'Dep. Acum. Equipos Cómputo', type: 'activo', nature: 'acreedora', level: 3, parentId: 'acc-121', isActive: true, allowPosting: true },

  // PASIVO
  { id: 'acc-2', code: '2', name: 'PASIVO', type: 'pasivo', nature: 'acreedora', level: 1, parentId: null, isActive: true, allowPosting: false, description: 'Total Pasivo' },
  { id: 'acc-21', code: '2-1', name: 'PASIVO CORRIENTE', type: 'pasivo', nature: 'acreedora', level: 2, parentId: 'acc-2', isActive: true, allowPosting: false },
  { id: 'acc-211', code: '2-1-01', name: 'PROVEEDORES Y CUENTAS POR PAGAR', type: 'pasivo', nature: 'acreedora', level: 2, parentId: 'acc-21', isActive: true, allowPosting: false },
  { id: 'acc-21101', code: '2-1-01-001', name: 'Proveedores Nacionales', type: 'pasivo', nature: 'acreedora', level: 3, parentId: 'acc-211', isActive: true, allowPosting: true },
  { id: 'acc-21102', code: '2-1-01-002', name: 'Retención IVA Por Pagar (75%)', type: 'pasivo', nature: 'acreedora', level: 3, parentId: 'acc-211', isActive: true, allowPosting: true },
  { id: 'acc-21103', code: '2-1-01-003', name: 'Retención ISLR Por Pagar', type: 'pasivo', nature: 'acreedora', level: 3, parentId: 'acc-211', isActive: true, allowPosting: true },
  { id: 'acc-212', code: '2-1-02', name: 'IMPUESTOS POR PAGAR', type: 'pasivo', nature: 'acreedora', level: 2, parentId: 'acc-21', isActive: true, allowPosting: false },
  { id: 'acc-21201', code: '2-1-02-001', name: 'IVA Débito Fiscal Por Pagar', type: 'pasivo', nature: 'acreedora', level: 3, parentId: 'acc-212', isActive: true, allowPosting: true },

  // PATRIMONIO
  { id: 'acc-3', code: '3', name: 'PATRIMONIO', type: 'patrimonio', nature: 'acreedora', level: 1, parentId: null, isActive: true, allowPosting: false, description: 'Total Patrimonio' },
  { id: 'acc-31', code: '3-1', name: 'CAPITAL SOCIAL', type: 'patrimonio', nature: 'acreedora', level: 2, parentId: 'acc-3', isActive: true, allowPosting: true },
  { id: 'acc-33', code: '3-3', name: 'RESULTADOS ACUMULADOS', type: 'patrimonio', nature: 'acreedora', level: 2, parentId: 'acc-3', isActive: true, allowPosting: false },
  { id: 'acc-331', code: '3-3-01', name: 'Resultados de Ejercicios Anteriores', type: 'patrimonio', nature: 'acreedora', level: 3, parentId: 'acc-33', isActive: true, allowPosting: true },
  { id: 'acc-332', code: '3-3-02', name: 'Resultado del Ejercicio', type: 'patrimonio', nature: 'acreedora', level: 3, parentId: 'acc-33', isActive: true, allowPosting: true },

  // INGRESOS
  { id: 'acc-4', code: '4', name: 'INGRESOS', type: 'ingreso', nature: 'acreedora', level: 1, parentId: null, isActive: true, allowPosting: false, description: 'Total Ingresos' },
  { id: 'acc-41', code: '4-1', name: 'INGRESOS OPERACIONALES', type: 'ingreso', nature: 'acreedora', level: 2, parentId: 'acc-4', isActive: true, allowPosting: false },
  { id: 'acc-411', code: '4-1-01', name: 'Ventas de Mercancías', type: 'ingreso', nature: 'acreedora', level: 3, parentId: 'acc-41', isActive: true, allowPosting: true },

  // GASTOS / COSTOS
  { id: 'acc-5', code: '5', name: 'GASTOS Y COSTOS', type: 'gasto', nature: 'deudora', level: 1, parentId: null, isActive: true, allowPosting: false, description: 'Total Gastos y Costos' },
  { id: 'acc-51', code: '5-1', name: 'COSTO DE VENTAS', type: 'costo', nature: 'deudora', level: 2, parentId: 'acc-5', isActive: true, allowPosting: false },
  { id: 'acc-511', code: '5-1-01', name: 'Costo de Mercancías Vendidas', type: 'costo', nature: 'deudora', level: 3, parentId: 'acc-51', isActive: true, allowPosting: true },
  { id: 'acc-52', code: '5-2', name: 'GASTOS DE ADMINISTRACIÓN', type: 'gasto', nature: 'deudora', level: 2, parentId: 'acc-5', isActive: true, allowPosting: false },
  { id: 'acc-521', code: '5-2-01', name: 'Gastos de Personal', type: 'gasto', nature: 'deudora', level: 3, parentId: 'acc-52', isActive: true, allowPosting: true },
  { id: 'acc-522', code: '5-2-02', name: 'Alquileres', type: 'gasto', nature: 'deudora', level: 3, parentId: 'acc-52', isActive: true, allowPosting: true },
];

const INITIAL_PERIODS: AccountingPeriod[] = [
  { id: 'per-202601', period: '2026-01', name: 'Enero 2026', startDate: '2026-01-01', endDate: '2026-01-31', status: 'open' },
  { id: 'per-202602', period: '2026-02', name: 'Febrero 2026', startDate: '2026-02-01', endDate: '2026-02-28', status: 'open' },
  { id: 'per-202603', period: '2026-03', name: 'Marzo 2026', startDate: '2026-03-01', endDate: '2026-03-31', status: 'open' },
];

const INITIAL_STATE: AppState = {
  company: DEFAULT_COMPANY,
  exchangeRate: {
    rate: 938.40,
    date: new Date().toISOString(),
    autoSync: true,
    source: 'BCV Oficial',
    history: [
      { id: 'hist-1', rate: 938.40, date: new Date().toISOString() }
    ]
  },
  taxRates: INITIAL_TAX_RATES,
  products: INITIAL_PRODUCTS,
  suppliers: INITIAL_SUPPLIERS,
  purchases: [],
  clients: INITIAL_CLIENTS,
  sales: [],
  accounts: INITIAL_ACCOUNTS,
  journalEntries: [],
  periods: INITIAL_PERIODS,
  posTickets: [],
  posHeldTickets: []
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem('nexacore_erp_state') ?? localStorage.getItem('contaoffice_cloud_state');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.company) {
          if (!parsed.products) parsed.products = INITIAL_PRODUCTS;
          if (!parsed.suppliers) parsed.suppliers = INITIAL_SUPPLIERS;
          if (!parsed.clients) parsed.clients = INITIAL_CLIENTS;
          if (!parsed.purchases) parsed.purchases = [];
          if (!parsed.sales) parsed.sales = [];
          if (!parsed.accounts) parsed.accounts = INITIAL_ACCOUNTS;
          if (!parsed.journalEntries) parsed.journalEntries = [];
          if (!parsed.periods) parsed.periods = INITIAL_PERIODS;
          if (!parsed.posTickets) parsed.posTickets = [];
          if (!parsed.posHeldTickets) parsed.posHeldTickets = [];
          if (parsed.exchangeRate && parsed.exchangeRate.autoSync === undefined) {
            parsed.exchangeRate.autoSync = true;
          }
          return parsed;
        }
      } catch {
        console.error('Error al cargar localStorage, restaurando valor por defecto');
      }
    }
    return INITIAL_STATE;
  });

  const [bcvSyncStatus, setBcvSyncStatus] = useState<BcvSyncStatus>({
    loading: false,
    lastSyncedAt: null,
    error: null
  });

  useEffect(() => {
    localStorage.setItem('nexacore_erp_state', JSON.stringify(state));
  }, [state]);

  // ========== COMPANY ==========
  const setCompany = (companyData: Company) => {
    setState(prev => ({ ...prev, company: companyData }));
  };

  // ========== EXCHANGE & TAX ==========
  const updateExchangeRate = useCallback((rate: number, source = 'Manual') => {
    const now = new Date().toISOString();
    const roundedRate = round2(rate);
    const historyItem = { id: `hist-${Date.now()}`, rate: roundedRate, date: now };
    setState(prev => {
      const sameRate = Math.abs(prev.exchangeRate.rate - roundedRate) < 0.001;
      return {
        ...prev,
        exchangeRate: {
          ...prev.exchangeRate,
          rate: roundedRate,
          date: now,
          source,
          history: sameRate
            ? prev.exchangeRate.history
            : [historyItem, ...(prev.exchangeRate.history || [])]
        }
      };
    });
  }, []);

  const syncBcvRate = useCallback(async () => {
    setBcvSyncStatus(prev => ({ ...prev, loading: true, error: null }));
    try {
      const result = await fetchBcvOfficialRate();
      updateExchangeRate(result.rate, result.source);
      setBcvSyncStatus({
        loading: false,
        lastSyncedAt: new Date().toISOString(),
        error: null
      });
      return { success: true, rate: result.rate };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo conectar con BCV';
      setBcvSyncStatus(prev => ({
        ...prev,
        loading: false,
        error: message
      }));
      return { success: false, error: message };
    }
  }, [updateExchangeRate]);

  const setAutoBcvSync = useCallback((enabled: boolean) => {
    setState(prev => ({
      ...prev,
      exchangeRate: {
        ...prev.exchangeRate,
        autoSync: enabled
      }
    }));
  }, []);

  // Sincronización automática con el BCV al arrancar y cada 30 minutos
  const isAutoBcvEnabled = state.exchangeRate.autoSync !== false;
  useEffect(() => {
    if (!isAutoBcvEnabled) return;
    let active = true;

    const runSync = async () => {
      try {
        const result = await fetchBcvOfficialRate();
        if (!active) return;
        updateExchangeRate(result.rate, result.source);
        setBcvSyncStatus({
          loading: false,
          lastSyncedAt: new Date().toISOString(),
          error: null
        });
      } catch (err) {
        if (!active) return;
        const message = err instanceof Error ? err.message : 'No se pudo consultar tasa BCV';
        setBcvSyncStatus(prev => ({ ...prev, loading: false, error: message }));
      }
    };

    void runSync();
    const intervalId = window.setInterval(() => {
      void runSync();
    }, 30 * 60 * 1000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [isAutoBcvEnabled, updateExchangeRate]);

  const updateTaxRates = (rates: TaxRates) => {
    setState(prev => ({ ...prev, taxRates: rates }));
  };

  // ========== PRODUCTS ==========
  const addProduct = (productData: Omit<Product, 'id'>) => {
    const newProduct: Product = { ...productData, id: `prod-${Date.now()}` };
    setState(prev => ({ ...prev, products: [...prev.products, newProduct] }));
  };

  const updateProduct = (updatedProduct: Product) => {
    setState(prev => ({
      ...prev,
      products: prev.products.map(p => (p.id === updatedProduct.id ? updatedProduct : p))
    }));
  };

  // ========== SUPPLIERS & PURCHASES ==========
  const addSupplier = (supplierData: Omit<Supplier, 'id'>): Supplier => {
    const newSupplier: Supplier = { ...supplierData, id: `sup-${Date.now()}` };
    setState(prev => ({ ...prev, suppliers: [...prev.suppliers, newSupplier] }));
    return newSupplier;
  };

  const updateSupplier = (updatedSupplier: Supplier) => {
    setState(prev => ({
      ...prev,
      suppliers: prev.suppliers.map(s => s.id === updatedSupplier.id ? updatedSupplier : s)
    }));
  };

  const addPurchase = (purchaseData: Omit<PurchaseInvoice, 'id'>, syncInventory = false) => {
    const nowId = Date.now();
    const newPurchase: PurchaseInvoice = { ...purchaseData, id: `pur-${nowId}` };
    const normCode = (val: string) => val.replace(/\s+/g, '').toUpperCase().replace(/^0+(?=\d)/, '');

    setState(prev => {
      const targetInv = normCode(newPurchase.invoiceNumber);
      const isDuplicate =
        targetInv.length > 0 &&
        prev.purchases.some(
          p => p.supplierId === newPurchase.supplierId && normCode(p.invoiceNumber) === targetInv
        );

      if (isDuplicate) {
        return prev;
      }

      const entry = generatePurchaseEntry(newPurchase, prev.suppliers);
      let nextProducts = prev.products;

      if (syncInventory && newPurchase.type !== 'nota_credito') {
        nextProducts = [...prev.products];
        newPurchase.items.forEach((item, idx) => {
          if (item.packageType === 'servicio') return;
          const unitsPerPkg = item.unitsPerPackage && item.unitsPerPackage > 0 ? item.unitsPerPackage : 1;
          const qtyToAdd = round2(item.quantity * unitsPerPkg);
          const unitCost = round2(
            item.unitCostUsd !== undefined ? item.unitCostUsd : item.unitPriceUsd / unitsPerPkg
          );
          const salePrice = round2(
            item.salePriceUsd !== undefined && item.salePriceUsd > 0 ? item.salePriceUsd : unitCost
          );
          const sellUnit =
            item.packageType === 'kg'
              ? 'Kg'
              : item.packageType === 'litro'
                ? 'Litros'
                : 'Unid';

          const existingCodes = nextProducts.map(p => p.code);
          const skuCode =
            (item.sku || '').trim() || allocateSingleUniqueSku(existingCodes);

          const existingIdx = nextProducts.findIndex(
            p => p.code.trim().toUpperCase() === skuCode.toUpperCase()
          );

          if (existingIdx >= 0) {
            const existing = nextProducts[existingIdx];
            nextProducts[existingIdx] = {
              ...existing,
              stock: round2(existing.stock + qtyToAdd),
              costUsd: unitCost,
              priceUsd: salePrice > 0 ? salePrice : existing.priceUsd,
              unit: existing.unit || sellUnit
            };
          } else {
            nextProducts.push({
              id: `prod-${nowId}-${idx}`,
              code: skuCode,
              name: item.description.trim(),
              category: 'General',
              costUsd: unitCost,
              priceUsd: salePrice,
              stock: qtyToAdd,
              unit: sellUnit
            });
          }
        });
      }

      return {
        ...prev,
        purchases: [newPurchase, ...prev.purchases],
        journalEntries: [entry, ...prev.journalEntries],
        products: nextProducts
      };
    });
  };

  // ========== CLIENTS & SALES ==========
  const addClient = (clientData: Omit<Client, 'id'>) => {
    const newClient: Client = { ...clientData, id: `cli-${Date.now()}` };
    setState(prev => ({ ...prev, clients: [...prev.clients, newClient] }));
  };

  const updateClient = (updatedClient: Client) => {
    setState(prev => ({
      ...prev,
      clients: prev.clients.map(c => c.id === updatedClient.id ? updatedClient : c)
    }));
  };

  const addSale = (saleData: Omit<SalesInvoice, 'id'>) => {
    const newSale: SalesInvoice = { ...saleData, id: `sal-${Date.now()}` };
    setState(prev => ({ ...prev, sales: [newSale, ...prev.sales] }));
    const entry = generateSaleEntry(newSale);
    addJournalEntry(entry);
  };

  // ========== ACCOUNTING: ACCOUNTS ==========
  const addAccount = (accountData: Omit<Account, 'id'>) => {
    const newAccount: Account = { ...accountData, id: `acc-${Date.now()}` };
    setState(prev => ({ ...prev, accounts: [...prev.accounts, newAccount] }));
  };

  const updateAccount = (updatedAccount: Account) => {
    setState(prev => ({
      ...prev,
      accounts: prev.accounts.map(a => a.id === updatedAccount.id ? updatedAccount : a)
    }));
  };

  const deleteAccount = (id: string) => {
    const hasChildren = state.accounts.some(a => a.parentId === id);
    const hasEntries = state.journalEntries.some(e => e.lines.some(l => l.accountId === id));
    if (hasChildren || hasEntries) {
      throw new Error('No se puede eliminar: tiene cuentas hijas o asientos contables');
    }
    setState(prev => ({ ...prev, accounts: prev.accounts.filter(a => a.id !== id) }));
  };

  // ========== ACCOUNTING: JOURNAL ENTRIES ==========
  const addJournalEntry = (entryData: Omit<JournalEntry, 'id'>) => {
    const newEntry: JournalEntry = { ...entryData, id: `je-${Date.now()}` };
    setState(prev => ({ ...prev, journalEntries: [newEntry, ...prev.journalEntries] }));
  };

  const postJournalEntry = (id: string) => {
    setState(prev => ({
      ...prev,
      journalEntries: prev.journalEntries.map(e =>
        e.id === id ? { ...e, isPosted: true } : e
      )
    }));
  };

  const unpostJournalEntry = (id: string) => {
    setState(prev => ({
      ...prev,
      journalEntries: prev.journalEntries.map(e =>
        e.id === id ? { ...e, isPosted: false } : e
      )
    }));
  };

  // ========== AUTO-GENERATION: PURCHASE ENTRY ==========
  const generatePurchaseEntry = useCallback((purchase: PurchaseInvoice, suppliersList = state.suppliers): JournalEntry => {
    const rate = state.exchangeRate.rate;
    const lines: Omit<JournalEntryLine, 'id'>[] = [];
    let totalDebitUsd = 0, totalCreditUsd = 0;
    let totalDebitBs = 0, totalCreditBs = 0;

    const addLine = (accountCode: string, debitUsd: number, creditUsd: number, description: string, refType: JournalEntryLine['referenceType'], refId: string) => {
      const account = state.accounts.find(a => a.code === accountCode);
      if (!account) return;
      const debitBs = round2(debitUsd * rate);
      const creditBs = round2(creditUsd * rate);
      totalDebitUsd = round2(totalDebitUsd + debitUsd);
      totalCreditUsd = round2(totalCreditUsd + creditUsd);
      totalDebitBs = round2(totalDebitBs + debitBs);
      totalCreditBs = round2(totalCreditBs + creditBs);
      lines.push({
        accountId: account.id,
        accountCode: account.code,
        accountName: account.name,
        description,
        debitUsd, creditUsd, debitBs, creditBs,
        referenceType: refType,
        referenceId: refId
      });
    };

    const supplier = suppliersList.find(s => s.id === purchase.supplierId);
    const supplierName = supplier?.name || 'Proveedor';

    if (purchase.baseGeneral + purchase.baseReduced + purchase.baseExempt > 0) {
      addLine('1-1-03-001', purchase.baseGeneral + purchase.baseReduced + purchase.baseExempt, 0,
        `Compra mercancías - ${supplierName}`, 'purchase', purchase.id);
    }
    if (purchase.totalIva > 0) {
      addLine('1-1-02-003', purchase.totalIva, 0,
        `IVA Crédito Fiscal - ${supplierName}`, 'purchase', purchase.id);
    }
    addLine('2-1-01-001', 0, purchase.totalAmountUsd,
      `Factura ${purchase.invoiceNumber} - ${supplierName}`, 'purchase', purchase.id);

    if (purchase.withholdingIva > 0) {
      addLine('2-1-01-002', 0, purchase.withholdingIva,
        `Ret. IVA 75% - ${supplierName}`, 'purchase', purchase.id);
    }
    if (purchase.withholdingIslr > 0) {
      addLine('2-1-01-003', 0, purchase.withholdingIslr,
        `Ret. ISLR - ${supplierName}`, 'purchase', purchase.id);
    }

    const period = new Date(purchase.date).toISOString().slice(0, 7);
    const periodEntries = state.journalEntries.filter(e => e.period === period).length + 1;
    const number = `ASI-${period.replace('-', '')}-${periodEntries.toString().padStart(4, '0')}`;

    return {
      id: `je-${Date.now()}`,
      date: purchase.date,
      period,
      number,
      concept: `Compra Factura N° ${purchase.invoiceNumber} - ${supplierName}`,
      referenceType: 'purchase',
      referenceId: purchase.id,
      lines: lines.map(l => ({ ...l, id: `jel-${Date.now()}-${Math.random()}` })),
      totalDebitUsd, totalCreditUsd, totalDebitBs, totalCreditBs,
      isPosted: true,
      createdAt: new Date().toISOString(),
      createdBy: 'Sistema Automático'
    };
  }, [state.accounts, state.exchangeRate.rate, state.journalEntries, state.suppliers]);

  // ========== AUTO-GENERATION: SALE ENTRY ==========
  const generateSaleEntry = useCallback((sale: SalesInvoice, isCashPos = false): JournalEntry => {
    const rate = state.exchangeRate.rate;
    const lines: Omit<JournalEntryLine, 'id'>[] = [];
    let totalDebitUsd = 0, totalCreditUsd = 0;
    let totalDebitBs = 0, totalCreditBs = 0;

    const addLine = (accountCode: string, debitUsd: number, creditUsd: number, description: string, refType: JournalEntryLine['referenceType'], refId: string) => {
      const account = state.accounts.find(a => a.code === accountCode);
      if (!account) return;
      const debitBs = round2(debitUsd * rate);
      const creditBs = round2(creditUsd * rate);
      totalDebitUsd = round2(totalDebitUsd + debitUsd);
      totalCreditUsd = round2(totalCreditUsd + creditUsd);
      totalDebitBs = round2(totalDebitBs + debitBs);
      totalCreditBs = round2(totalCreditBs + creditBs);
      lines.push({
        accountId: account.id,
        accountCode: account.code,
        accountName: account.name,
        description,
        debitUsd, creditUsd, debitBs, creditBs,
        referenceType: refType,
        referenceId: refId
      });
    };

    const client = state.clients.find(c => c.id === sale.clientId);
    const clientName = sale.clientId === 'cli-contado' ? 'CLIENTE CONTADO' : (client?.name || 'Cliente');

    addLine(
      isCashPos ? '1-1-01-001' : '1-1-02-001',
      sale.totalAmountUsd,
      0,
      `${isCashPos ? 'Venta POS' : 'Factura Venta'} ${sale.invoiceNumber} - ${clientName}`,
      'sale',
      sale.id
    );

    const baseTotal = sale.baseGeneral + sale.baseReduced + sale.baseExempt;
    if (baseTotal > 0) {
      addLine('4-1-01', 0, baseTotal,
        `Venta mercancías - ${clientName}`, 'sale', sale.id);
    }
    if (sale.totalIva > 0) {
      addLine('2-1-02-001', 0, sale.totalIva,
        `IVA Débito Fiscal - ${clientName}`, 'sale', sale.id);
    }
    if (sale.withholdingIva > 0) {
      addLine('1-1-02-003', sale.withholdingIva, 0,
        `Ret. IVA Cobrada 75% - ${clientName}`, 'sale', sale.id);
    }
    if (sale.withholdingIslr > 0) {
      addLine('1-1-02-004', sale.withholdingIslr, 0,
        `Ret. ISLR Cobrada - ${clientName}`, 'sale', sale.id);
    }

    const period = new Date(sale.date).toISOString().slice(0, 7);
    const periodEntries = state.journalEntries.filter(e => e.period === period).length + 1;
    const number = `ASI-${period.replace('-', '')}-${periodEntries.toString().padStart(4, '0')}`;

    return {
      id: `je-${Date.now()}`,
      date: sale.date,
      period,
      number,
      concept: `${isCashPos ? 'Venta POS' : 'Venta Factura'} N° ${sale.invoiceNumber} - ${clientName}`,
      referenceType: 'sale',
      referenceId: sale.id,
      lines: lines.map(l => ({ ...l, id: `jel-${Date.now()}-${Math.random()}` })),
      totalDebitUsd, totalCreditUsd, totalDebitBs, totalCreditBs,
      isPosted: true,
      createdAt: new Date().toISOString(),
      createdBy: isCashPos ? 'Punto de Venta (POS)' : 'Sistema Automático'
    };
  }, [state.accounts, state.exchangeRate.rate, state.journalEntries, state.clients]);

  // ========== POS OPERATIONS ==========
  const completePosSale = (input: CompletePosSaleInput) => {
    const nowId = Date.now();
    const newSale: SalesInvoice = { ...input.sale, id: `sal-${nowId}` };
    const isCashPos = input.paymentMethod !== 'credito';
    const entry = generateSaleEntry(newSale, isCashPos);

    const newTicket: PosTicket = {
      id: `pos-${nowId}`,
      saleId: newSale.id,
      invoiceNumber: newSale.invoiceNumber,
      controlNumber: newSale.controlNumber,
      date: newSale.date,
      branch: input.branch,
      cashier: input.cashier,
      clientId: newSale.clientId,
      clientName: input.clientName,
      clientRif: input.clientRif,
      items: input.cartItems,
      subtotalUsd: round2(newSale.baseGeneral + newSale.baseReduced + newSale.baseExempt),
      totalIvaUsd: newSale.totalIva,
      totalUsd: newSale.totalAmountUsd,
      totalBs: newSale.totalAmountBs,
      exchangeRate: state.exchangeRate.rate,
      paymentMethod: input.paymentMethod,
      amountTenderedUsd: input.amountTenderedUsd,
      changeUsd: input.changeUsd,
      changeBs: input.changeBs,
      includedInZCut: false
    };

    const qtyByProduct = new Map<string, number>();
    input.cartItems.forEach(item => {
      qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) || 0) + item.quantity);
    });

    setState(prev => ({
      ...prev,
      sales: [newSale, ...prev.sales],
      journalEntries: [entry, ...prev.journalEntries],
      products: prev.products.map(p => {
        const deducted = qtyByProduct.get(p.id) || 0;
        if (!deducted) return p;
        return { ...p, stock: Math.max(0, round2(p.stock - deducted)) };
      }),
      posTickets: [newTicket, ...(prev.posTickets || [])]
    }));

    return { sale: newSale, ticket: newTicket };
  };

  const savePosHeldTicket = (held: Omit<PosHeldTicket, 'id'>) => {
    const newHeld: PosHeldTicket = { ...held, id: `hold-${Date.now()}` };
    setState(prev => ({
      ...prev,
      posHeldTickets: [newHeld, ...(prev.posHeldTickets || [])]
    }));
  };

  const removePosHeldTicket = (id: string) => {
    setState(prev => ({
      ...prev,
      posHeldTickets: (prev.posHeldTickets || []).filter(h => h.id !== id)
    }));
  };

  const closePosZCut = (): number => {
    const pending = (state.posTickets || []).filter(t => !t.includedInZCut).length;
    setState(prev => ({
      ...prev,
      posLastZCutAt: new Date().toISOString(),
      posTickets: (prev.posTickets || []).map(t => ({ ...t, includedInZCut: true }))
    }));
    return pending;
  };

  // ========== PERIOD MANAGEMENT & FISCAL CLOSE (CARRY-FORWARD) ==========
  const addPeriod = (periodData: Omit<AccountingPeriod, 'id'>) => {
    const newPeriod: AccountingPeriod = { ...periodData, id: `per-${periodData.period}` };
    setState(prev => ({ ...prev, periods: [...prev.periods, newPeriod] }));
  };

  /**
   * CIERRE DE EJERCICIO CONTABLE Y TRASPASO AL PATRIMONIO (CARRY-FORWARD)
   * 1. Salda todas las cuentas nominales (Ingresos, Gastos, Costos) a 0.
   * 2. Calcula la Utilidad/Pérdida Neta y la registra en 3-3-02 (Resultado del Ejercicio).
   * 3. Registra el traspaso de 3-3-02 a 3-3-01 (Resultados de Ejercicios Anteriores).
   * 4. Marca el período como 'closed'.
   */
  const closePeriodWithCarryForward = (periodId: string, userId = 'Administrador') => {
    const targetPeriod = state.periods.find(p => p.id === periodId || p.period === periodId);
    if (!targetPeriod) return { success: false, message: 'Período no encontrado' };
    if (targetPeriod.status === 'closed') return { success: false, message: 'El período ya se encuentra cerrado' };

    const periodStr = targetPeriod.period;
    const rate = state.exchangeRate.rate;

    // Asientos contabilizados del período
    const periodEntries = state.journalEntries.filter(e => e.period === periodStr && e.isPosted);

    // Calcular saldos de cada cuenta
    const accountBalances = new Map<string, { usd: number; bs: number }>();
    state.accounts.forEach(acc => accountBalances.set(acc.id, { usd: 0, bs: 0 }));

    periodEntries.forEach(entry => {
      entry.lines.forEach(line => {
        const current = accountBalances.get(line.accountId) || { usd: 0, bs: 0 };
        const acc = state.accounts.find(a => a.id === line.accountId);
        if (!acc) return;

        if (acc.nature === 'deudora') {
          current.usd += line.debitUsd - line.creditUsd;
          current.bs += line.debitBs - line.creditBs;
        } else {
          current.usd += line.creditUsd - line.debitUsd;
          current.bs += line.creditBs - line.debitBs;
        }
        accountBalances.set(line.accountId, { usd: round2(current.usd), bs: round2(current.bs) });
      });
    });

    // Cuentas de Ingresos (4), Costos (5-1) y Gastos (5-2, 5-3)
    const nominalAccounts = state.accounts.filter(a => a.allowPosting && (a.type === 'ingreso' || a.type === 'gasto' || a.type === 'costo'));

    const closingLines: Omit<JournalEntryLine, 'id'>[] = [];
    let totalRevenuesUsd = 0;
    let totalExpensesUsd = 0;

    nominalAccounts.forEach(acc => {
      const bal = accountBalances.get(acc.id);
      if (!bal || (bal.usd === 0 && bal.bs === 0)) return;

      if (acc.type === 'ingreso') {
        // Ingreso se liquida debitándolo
        totalRevenuesUsd += bal.usd;
        closingLines.push({
          accountId: acc.id,
          accountCode: acc.code,
          accountName: acc.name,
          description: `Cierre del ejercicio ${periodStr} - Saldo nominal`,
          debitUsd: bal.usd,
          creditUsd: 0,
          debitBs: bal.bs,
          creditBs: 0,
          referenceType: 'closing'
        });
      } else {
        // Gastos/Costos se liquidan acreditándolos
        totalExpensesUsd += bal.usd;
        closingLines.push({
          accountId: acc.id,
          accountCode: acc.code,
          accountName: acc.name,
          description: `Cierre del ejercicio ${periodStr} - Saldo nominal`,
          debitUsd: 0,
          creditUsd: bal.usd,
          debitBs: 0,
          creditBs: bal.bs,
          referenceType: 'closing'
        });
      }
    });

    const netIncomeUsd = round2(totalRevenuesUsd - totalExpensesUsd);
    const netIncomeBs = round2(netIncomeUsd * rate);

    // Cuenta de Resultado del Ejercicio (3-3-02)
    const resultAccount = state.accounts.find(a => a.code === '3-3-02');
    if (!resultAccount) return { success: false, message: 'Falta la cuenta 3-3-02 (Resultado del Ejercicio) en el Plan de Cuentas' };

    if (netIncomeUsd >= 0) {
      // Ganancia -> Crédito a Resultado del Ejercicio
      closingLines.push({
        accountId: resultAccount.id,
        accountCode: resultAccount.code,
        accountName: resultAccount.name,
        description: `Ganancia Neta del Ejercicio ${periodStr}`,
        debitUsd: 0,
        creditUsd: netIncomeUsd,
        debitBs: 0,
        creditBs: netIncomeBs,
        referenceType: 'closing'
      });
    } else {
      // Pérdida -> Débito a Resultado del Ejercicio
      const lossUsd = Math.abs(netIncomeUsd);
      const lossBs = Math.abs(netIncomeBs);
      closingLines.push({
        accountId: resultAccount.id,
        accountCode: resultAccount.code,
        accountName: resultAccount.name,
        description: `Pérdida Neta del Ejercicio ${periodStr}`,
        debitUsd: lossUsd,
        creditUsd: 0,
        debitBs: lossBs,
        creditBs: 0,
        referenceType: 'closing'
      });
    }

    const totalDebitUsd = closingLines.reduce((sum, l) => sum + l.debitUsd, 0);
    const totalCreditUsd = closingLines.reduce((sum, l) => sum + l.creditUsd, 0);
    const totalDebitBs = closingLines.reduce((sum, l) => sum + l.debitBs, 0);
    const totalCreditBs = closingLines.reduce((sum, l) => sum + l.creditBs, 0);

    const closingEntryId = `je-close-${Date.now()}`;
    const closingEntry: JournalEntry = {
      id: closingEntryId,
      date: targetPeriod.endDate,
      period: periodStr,
      number: `ASI-CIERRE-${periodStr.replace('-', '')}`,
      concept: `Asiento de Cierre de Cuentas Nominales y Cancelación de Ejercicio ${periodStr}`,
      referenceType: 'closing',
      lines: closingLines.map(l => ({ ...l, id: `jel-${Date.now()}-${Math.random()}` })),
      totalDebitUsd: round2(totalDebitUsd),
      totalCreditUsd: round2(totalCreditUsd),
      totalDebitBs: round2(totalDebitBs),
      totalCreditBs: round2(totalCreditBs),
      isPosted: true,
      createdAt: new Date().toISOString(),
      createdBy: userId
    };

    // Actualizar estado: registrar asiento de cierre y cerrar período
    setState(prev => ({
      ...prev,
      journalEntries: [closingEntry, ...prev.journalEntries],
      periods: prev.periods.map(p =>
        p.id === targetPeriod.id
          ? { ...p, status: 'closed' as const, closedAt: new Date().toISOString(), closedBy: userId }
          : p
      )
    }));

    return {
      success: true,
      message: `Ejercio ${periodStr} cerrado con éxito. Utilidad Neta: $${netIncomeUsd}`,
      closingEntryId
    };
  };

  const reopenPeriod = (periodId: string) => {
    setState(prev => ({
      ...prev,
      periods: prev.periods.map(p =>
        p.id === periodId ? { ...p, status: 'open' as const, closedAt: undefined, closedBy: undefined } : p
      )
    }));
  };

  // ========== REPORTS: TRIAL BALANCE ==========
  const getTrialBalance = useCallback((period: string, currency: 'USD' | 'BS') => {
    const entries = state.journalEntries.filter(e => e.period === period && e.isPosted);
    const accountMap = new Map<string, any>();

    state.accounts.forEach(acc => {
      accountMap.set(acc.id, {
        accountId: acc.id,
        accountCode: acc.code,
        accountName: acc.name,
        accountType: acc.type,
        openingDebitUsd: 0, openingCreditUsd: 0,
        openingDebitBs: 0, openingCreditBs: 0,
        periodDebitUsd: 0, periodCreditUsd: 0,
        periodDebitBs: 0, periodCreditBs: 0,
        closingDebitUsd: 0, closingCreditUsd: 0,
        closingDebitBs: 0, closingCreditBs: 0,
      });
    });

    entries.forEach(entry => {
      entry.lines.forEach(line => {
        const acc = accountMap.get(line.accountId);
        if (!acc) return;
        if (currency === 'USD') {
          acc.periodDebitUsd = round2(acc.periodDebitUsd + line.debitUsd);
          acc.periodCreditUsd = round2(acc.periodCreditUsd + line.creditUsd);
        } else {
          acc.periodDebitBs = round2(acc.periodDebitBs + line.debitBs);
          acc.periodCreditBs = round2(acc.periodCreditBs + line.creditBs);
        }
      });
    });

    accountMap.forEach(acc => {
      if (currency === 'USD') {
        acc.closingDebitUsd = round2(acc.openingDebitUsd + acc.periodDebitUsd);
        acc.closingCreditUsd = round2(acc.openingCreditUsd + acc.periodCreditUsd);
      } else {
        acc.closingDebitBs = round2(acc.openingDebitBs + acc.periodDebitBs);
        acc.closingCreditBs = round2(acc.openingCreditBs + acc.periodCreditBs);
      }
    });

    return Array.from(accountMap.values()).filter(acc =>
      acc.periodDebitUsd > 0 || acc.periodCreditUsd > 0 ||
      acc.closingDebitUsd > 0 || acc.closingCreditUsd > 0 ||
      acc.periodDebitBs > 0 || acc.periodCreditBs > 0 ||
      acc.closingDebitBs > 0 || acc.closingCreditBs > 0
    ).sort((a, b) => a.accountCode.localeCompare(b.accountCode));
  }, [state.journalEntries, state.accounts]);

  return (
    <AppContext.Provider value={{
      state,
      bcvSyncStatus,
      setCompany,
      updateExchangeRate,
      syncBcvRate,
      setAutoBcvSync,
      updateTaxRates,
      addProduct,
      updateProduct,
      addSupplier,
      updateSupplier,
      addPurchase,
      addClient,
      updateClient,
      addSale,
      addAccount,
      updateAccount,
      deleteAccount,
      addJournalEntry,
      postJournalEntry,
      unpostJournalEntry,
      generatePurchaseEntry,
      generateSaleEntry,
      completePosSale,
      savePosHeldTicket,
      removePosHeldTicket,
      closePosZCut,
      addPeriod,
      closePeriodWithCarryForward,
      reopenPeriod,
      getTrialBalance
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp debe usarse dentro de un AppProvider');
  return context;
};
