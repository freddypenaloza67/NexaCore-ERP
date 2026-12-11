export interface Company {
  id: string;
  name: string;
  rif: string;
  address: string;
  phone: string;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  costUsd?: number;
  priceUsd: number;
  stock: number;
  unit: string;
}

export interface Supplier {
  id: string;
  rif: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  withholdingIvaRate: number;
  withholdingIslrRate: number;
}

export interface Client {
  id: string;
  rif: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  withholdingIvaRate: number;
  withholdingIslrRate: number;
  creditLimit: number;
  creditDays: number;
}

export type PurchasePackageType =
  | 'unidad'
  | 'kg'
  | 'display'
  | 'caja'
  | 'bulto'
  | 'paquete'
  | 'litro'
  | 'docena'
  | 'servicio';

export interface PurchaseItem {
  id: string;
  sku?: string;
  description: string;
  packageType?: PurchasePackageType;
  unitsPerPackage?: number;
  quantity: number;
  unitPriceUsd: number;
  unitCostUsd?: number;
  salePriceUsd?: number;
  ivaRate: 'general' | 'reduced' | 'exempt';
}

export interface PurchaseInvoice {
  id: string;
  supplierId: string;
  date: string;
  controlNumber: string;
  invoiceNumber: string;
  type: 'compra' | 'nota_debito' | 'nota_credito';
  items: PurchaseItem[];
  baseGeneral: number;
  baseReduced: number;
  baseExempt: number;
  ivaGeneral: number;
  ivaReduced: number;
  totalIva: number;
  totalAmountUsd: number;
  totalAmountBs: number;
  withholdingIva: number;
  withholdingIslr: number;
}

export interface SalesItem {
  id: string;
  description: string;
  quantity: number;
  unitPriceUsd: number;
  ivaRate: 'general' | 'reduced' | 'exempt';
}

export interface SalesInvoice {
  id: string;
  clientId: string;
  date: string;
  controlNumber: string;
  invoiceNumber: string;
  type: 'venta' | 'nota_debito' | 'nota_credito';
  items: SalesItem[];
  baseGeneral: number;
  baseReduced: number;
  baseExempt: number;
  ivaGeneral: number;
  ivaReduced: number;
  totalIva: number;
  totalAmountUsd: number;
  totalAmountBs: number;
  withholdingIva: number;
  withholdingIslr: number;
}

// ==================== CONTABILIDAD ====================

export type AccountType = 'activo' | 'pasivo' | 'patrimonio' | 'ingreso' | 'gasto' | 'costo';
export type AccountNature = 'deudora' | 'acreedora';

export interface Account {
  id: string;
  code: string;           // Ej: 1-1-01-001 (Activo - Corriente - Efectivo - Caja)
  name: string;
  type: AccountType;
  nature: AccountNature;
  level: number;          // 1=Mayor, 2=Submayor, 3=Cuenta de movimiento, 4=Auxiliar
  parentId: string | null;
  isActive: boolean;
  allowPosting: boolean;  // Solo true en nivel 3-4 (cuentas de movimiento)
  description?: string;
}

export interface JournalEntryLine {
  id: string;
  accountId: string;
  accountCode?: string;   // Para display rápido
  accountName?: string;   // Para display rápido
  description?: string;   // Descripción específica de la línea
  debitUsd: number;       // Debe en USD
  creditUsd: number;      // Haber en USD
  debitBs: number;        // Debe en Bs (calculado con tasa del día)
  creditBs: number;       // Haber en Bs (calculado con tasa del día)
  // Para conciliación / auxiliar
  referenceType?: 'purchase' | 'sale' | 'inventory' | 'manual' | 'adjustment' | 'closing';
  referenceId?: string;   // ID del documento origen
}

export interface JournalEntry {
  id: string;
  date: string;           // ISO string
  period: string;         // YYYY-MM
  number: string;         // Correlativo del período: ASI-202601-0001
  concept: string;        // Concepto general del asiento
  referenceType: 'purchase' | 'sale' | 'inventory' | 'manual' | 'adjustment' | 'closing' | 'opening';
  referenceId?: string;   // ID documento origen (compra, venta, etc.)
  lines: JournalEntryLine[];
  totalDebitUsd: number;
  totalCreditUsd: number;
  totalDebitBs: number;
  totalCreditBs: number;
  isPosted: boolean;      // Contabilizado (afecta saldos)
  createdAt: string;
  createdBy: string;      // Usuario
}

export interface AccountingPeriod {
  id: string;
  period: string;         // YYYY-MM
  name: string;           // "Enero 2026"
  startDate: string;
  endDate: string;
  status: 'open' | 'closed' | 'closing';
  closedAt?: string;
  closedBy?: string;
}

export interface TrialBalanceRow {
  accountId: string;
  accountCode: string;
  accountName: string;
  accountType: AccountType;
  openingDebitUsd: number;
  openingCreditUsd: number;
  openingDebitBs: number;
  openingCreditBs: number;
  periodDebitUsd: number;
  periodCreditUsd: number;
  periodDebitBs: number;
  periodCreditBs: number;
  closingDebitUsd: number;
  closingCreditUsd: number;
  closingDebitBs: number;
  closingCreditBs: number;
}

export interface RateHistoryItem {
  id: string;
  rate: number;
  date: string;
}

export interface TaxRates {
  general: number;
  reduced: number;
  exempt: number;
}

export interface ExchangeRate {
  rate: number;
  date: string;
  history: RateHistoryItem[];
  autoSync?: boolean;
  source?: string;
}

export type PosPaymentMethod =
  | 'efectivo_bs'
  | 'efectivo_usd'
  | 'pago_movil'
  | 'punto_venta'
  | 'zelle'
  | 'credito';

export interface PosCartItem {
  id: string;
  productId: string;
  code: string;
  description: string;
  quantity: number;
  unitPriceUsd: number;
  ivaRate: 'general' | 'reduced' | 'exempt';
}

export interface PosTicket {
  id: string;
  saleId: string;
  invoiceNumber: string;
  controlNumber: string;
  date: string;
  branch: string;
  cashier: string;
  clientId: string;
  clientName: string;
  clientRif: string;
  items: PosCartItem[];
  subtotalUsd: number;
  totalIvaUsd: number;
  totalUsd: number;
  totalBs: number;
  exchangeRate: number;
  paymentMethod: PosPaymentMethod;
  amountTenderedUsd: number;
  changeUsd: number;
  changeBs: number;
  includedInZCut: boolean;
}

export interface PosHeldTicket {
  id: string;
  createdAt: string;
  clientId: string;
  clientName: string;
  branch: string;
  items: PosCartItem[];
}

export interface AppState {
  company: Company | null;
  exchangeRate: ExchangeRate;
  taxRates: TaxRates;
  products: Product[];
  suppliers: Supplier[];
  purchases: PurchaseInvoice[];
  clients: Client[];
  sales: SalesInvoice[];
  // Contabilidad
  accounts: Account[];
  journalEntries: JournalEntry[];
  periods: AccountingPeriod[];
  // Punto de Venta (POS)
  posTickets?: PosTicket[];
  posHeldTickets?: PosHeldTicket[];
  posLastZCutAt?: string;
}

