export const NISAB_SILVER_GRAMS = 612.36;
export const ZAKAT_RATE = 0.025;

export type GoldPurity = '24' | '22' | '18';

export type CurrencyCode = 'USD' | 'INR' | 'PKR' | 'GBP' | 'EUR' | 'AED';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  unitLabel: string;
  optionLabel: string;
  locale: string;
  spaceAfterSymbol: boolean;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: {
    code: 'USD',
    symbol: '$',
    unitLabel: '$',
    optionLabel: 'USD ($) — US Dollar',
    locale: 'en-US',
    spaceAfterSymbol: false,
  },
  INR: {
    code: 'INR',
    symbol: '₹',
    unitLabel: '₹',
    optionLabel: 'INR (₹) — Indian Rupee',
    locale: 'en-IN',
    spaceAfterSymbol: false,
  },
  PKR: {
    code: 'PKR',
    symbol: 'Rs',
    unitLabel: 'Rs',
    optionLabel: 'PKR (Rs) — Pakistani Rupee',
    locale: 'en-PK',
    spaceAfterSymbol: true,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    unitLabel: '£',
    optionLabel: 'GBP (£) — British Pound',
    locale: 'en-GB',
    spaceAfterSymbol: false,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    unitLabel: '€',
    optionLabel: 'EUR (€) — Euro',
    locale: 'en-IE',
    spaceAfterSymbol: false,
  },
  AED: {
    code: 'AED',
    symbol: 'AED',
    unitLabel: 'AED',
    optionLabel: 'AED — UAE Dirham',
    locale: 'en-AE',
    spaceAfterSymbol: true,
  },
};

export const CURRENCY_LIST: CurrencyConfig[] = [
  CURRENCIES.USD,
  CURRENCIES.INR,
  CURRENCIES.PKR,
  CURRENCIES.GBP,
  CURRENCIES.EUR,
  CURRENCIES.AED,
];

export interface ZakathFormState {
  goldPrice: string;
  goldPrice22k: string;
  goldPrice18k: string;
  silverPrice: string;
  cashBalance: string;
  goldGrams: string;
  goldPurity: GoldPurity;
  silverGrams: string;
  businessStock: string;
  receivables: string;
  debtsDue: string;
}

export interface ZakathSummary {
  goldValue: number;
  silverValue: number;
  totalAssets: number;
  totalDebts: number;
  netWealth: number;
  nisab: number;
  zakatDue: number;
  isAboveNisab: boolean;
  canCalculate: boolean;
  missingPriceFields: Array<'goldPrice' | 'goldPrice22k' | 'goldPrice18k' | 'silverPrice'>;
}

export const EXAMPLE_FIGURES_BY_CURRENCY: Record<
  CurrencyCode,
  Pick<
    ZakathFormState,
    'cashBalance' | 'goldGrams' | 'goldPurity' | 'silverGrams' | 'businessStock' | 'receivables' | 'debtsDue'
  > &
    Partial<Pick<ZakathFormState, 'goldPrice' | 'goldPrice22k' | 'goldPrice18k' | 'silverPrice'>>
> = {
  USD: {
    goldPrice: '114',
    goldPrice22k: '105',
    goldPrice18k: '86',
    silverPrice: '1.32',
    cashBalance: '12000',
    goldGrams: '32',
    goldPurity: '22',
    silverGrams: '200',
    businessStock: '5000',
    receivables: '1500',
    debtsDue: '2500',
  },
  INR: {
    // INR keeps live auto-populated rates untouched
    cashBalance: '450000',
    goldGrams: '32',
    goldPurity: '22',
    silverGrams: '200',
    businessStock: '125000',
    receivables: '36000',
    debtsDue: '100000',
  },
  PKR: {
    goldPrice: '32500',
    goldPrice22k: '29800',
    goldPrice18k: '24400',
    silverPrice: '380',
    cashBalance: '1500000',
    goldGrams: '32',
    goldPurity: '22',
    silverGrams: '200',
    businessStock: '450000',
    receivables: '120000',
    debtsDue: '300000',
  },
  GBP: {
    goldPrice: '90',
    goldPrice22k: '83',
    goldPrice18k: '68',
    silverPrice: '1.04',
    cashBalance: '10000',
    goldGrams: '32',
    goldPurity: '22',
    silverGrams: '200',
    businessStock: '4000',
    receivables: '1200',
    debtsDue: '2000',
  },
  EUR: {
    goldPrice: '106',
    goldPrice22k: '97',
    goldPrice18k: '80',
    silverPrice: '1.23',
    cashBalance: '11000',
    goldGrams: '32',
    goldPurity: '22',
    silverGrams: '200',
    businessStock: '4500',
    receivables: '1400',
    debtsDue: '2200',
  },
  AED: {
    goldPrice: '419',
    goldPrice22k: '384',
    goldPrice18k: '314',
    silverPrice: '4.85',
    cashBalance: '45000',
    goldGrams: '32',
    goldPurity: '22',
    silverGrams: '200',
    businessStock: '18000',
    receivables: '5500',
    debtsDue: '9000',
  },
};

export const DEFAULT_FORM_STATE: ZakathFormState = {
  goldPrice: '',
  goldPrice22k: '',
  goldPrice18k: '',
  silverPrice: '',
  cashBalance: '',
  goldGrams: '',
  goldPurity: '22',
  silverGrams: '',
  businessStock: '',
  receivables: '',
  debtsDue: '',
};

export function parsePositiveNumber(value: string): number {
  const num = parseFloat(value);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

export function getMissingPriceFields(
  form: ZakathFormState,
): Array<'goldPrice' | 'goldPrice22k' | 'goldPrice18k' | 'silverPrice'> {
  const missing: Array<'goldPrice' | 'goldPrice22k' | 'goldPrice18k' | 'silverPrice'> = [];
  if (parsePositiveNumber(form.goldPrice) <= 0) missing.push('goldPrice');
  if (parsePositiveNumber(form.goldPrice22k) <= 0) missing.push('goldPrice22k');
  if (parsePositiveNumber(form.goldPrice18k) <= 0) missing.push('goldPrice18k');
  if (parsePositiveNumber(form.silverPrice) <= 0) missing.push('silverPrice');
  return missing;
}

export function getSelectedGoldRate(form: ZakathFormState): number {
  if (form.goldPurity === '24') {
    return parsePositiveNumber(form.goldPrice);
  }
  if (form.goldPurity === '22') {
    const rate22 = parsePositiveNumber(form.goldPrice22k);
    return rate22 > 0 ? rate22 : parsePositiveNumber(form.goldPrice) * (22 / 24);
  }
  const rate18 = parsePositiveNumber(form.goldPrice18k);
  return rate18 > 0 ? rate18 : parsePositiveNumber(form.goldPrice) * (18 / 24);
}

export function hasEditableAssetsOrDebts(form: ZakathFormState): boolean {
  return (
    parsePositiveNumber(form.cashBalance) > 0 ||
    parsePositiveNumber(form.goldGrams) > 0 ||
    parsePositiveNumber(form.silverGrams) > 0 ||
    parsePositiveNumber(form.businessStock) > 0 ||
    parsePositiveNumber(form.receivables) > 0 ||
    parsePositiveNumber(form.debtsDue) > 0
  );
}

export function calculateZakat(
  form: ZakathFormState,
  currency: CurrencyCode = 'INR',
): ZakathSummary {
  const missingPriceFields = getMissingPriceFields(form);
  const canCalculate = currency === 'INR' || missingPriceFields.length === 0;

  if (!canCalculate) {
    return {
      goldValue: 0,
      silverValue: 0,
      totalAssets: 0,
      totalDebts: 0,
      netWealth: 0,
      nisab: 0,
      zakatDue: 0,
      isAboveNisab: false,
      canCalculate: false,
      missingPriceFields,
    };
  }

  const selectedGoldRate = getSelectedGoldRate(form);
  const silverRate = parsePositiveNumber(form.silverPrice);

  const goldValue = parsePositiveNumber(form.goldGrams) * selectedGoldRate;
  const silverValue = parsePositiveNumber(form.silverGrams) * silverRate;

  const totalAssets =
    parsePositiveNumber(form.cashBalance) +
    goldValue +
    silverValue +
    parsePositiveNumber(form.businessStock) +
    parsePositiveNumber(form.receivables);

  const totalDebts = parsePositiveNumber(form.debtsDue);
  const netWealth = Math.max(0, totalAssets - totalDebts);
  const nisab = NISAB_SILVER_GRAMS * silverRate;
  const isAboveNisab = nisab > 0 && netWealth >= nisab;
  const zakatDue = isAboveNisab ? netWealth * ZAKAT_RATE : 0;

  return {
    goldValue,
    silverValue,
    totalAssets,
    totalDebts,
    netWealth,
    nisab,
    zakatDue,
    isAboveNisab,
    canCalculate: true,
    missingPriceFields,
  };
}

export function formatCurrency(value: number, currency: CurrencyCode = 'INR'): string {
  const config = CURRENCIES[currency] ?? CURRENCIES.INR;
  const rounded = Math.round(Math.max(0, value));
  const formattedNumber = rounded.toLocaleString(config.locale);
  return config.spaceAfterSymbol
    ? `${config.symbol} ${formattedNumber}`
    : `${config.symbol}${formattedNumber}`;
}

export function formatINR(value: number): string {
  return formatCurrency(value, 'INR');
}

export function applyCurrencySymbol(label: string, currency: CurrencyCode): string {
  const symbol = (CURRENCIES[currency] ?? CURRENCIES.INR).symbol;
  if (currency === 'INR') return label;
  return label.replace(/₹/g, symbol);
}
