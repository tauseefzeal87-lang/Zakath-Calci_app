import { RefreshCw } from 'lucide-react';
import type { Translation } from '../data/translations';
import {
  applyCurrencySymbol,
  CURRENCIES,
  CURRENCY_LIST,
  formatCurrency,
  hasEditableAssetsOrDebts,
  type CurrencyCode,
  type GoldPurity,
  type ZakathFormState,
  type ZakathSummary,
} from '../lib/zakat';

export type PriceFetchStatus = 'loading' | 'live' | 'cached' | 'error';

interface CalculatorViewProps {
  t: Translation;
  currency: CurrencyCode;
  onCurrencyChange: (code: CurrencyCode) => void;
  form: ZakathFormState;
  summary: ZakathSummary;
  priceStatus: PriceFetchStatus;
  onRefreshPrices: () => void;
  onChange: <K extends keyof ZakathFormState>(field: K, value: ZakathFormState[K]) => void;
  onFillExample: () => void;
  onClearAll: () => void;
}

const inputWrapperBaseClass =
  'flex items-center gap-1.5 sm:gap-2 w-full min-h-[44px] rounded-input border border-outline dark:border-dark-outline bg-surface-card dark:bg-dark-surface-subtle ps-gutter-sm sm:ps-gutter-md pe-1.5 focus-within:border-outline-focus dark:focus-within:border-dark-primary focus-within:ring-2 focus-within:ring-outline-focus/20 dark:focus-within:ring-dark-primary/25 transition-colors duration-state-change';

const inputWrapperErrorClass =
  'flex items-center gap-1.5 sm:gap-2 w-full min-h-[44px] rounded-input border border-error dark:border-dark-error bg-surface-card dark:bg-dark-surface-subtle ps-gutter-sm sm:ps-gutter-md pe-1.5 focus-within:border-error dark:focus-within:border-dark-error focus-within:ring-2 focus-within:ring-error/20 dark:focus-within:ring-dark-error/25 transition-colors duration-state-change';

const disabledInputWrapperClass =
  'flex items-center gap-1.5 sm:gap-2 w-full min-h-[44px] rounded-input border border-outline dark:border-dark-outline bg-surface/70 dark:bg-dark-surface/60 px-gutter-sm sm:px-gutter-md cursor-not-allowed select-none opacity-90';

const bareInputClass =
  'w-full min-w-0 flex-1 bg-transparent text-on-surface dark:text-dark-on-surface text-body-md tabular-nums py-gutter-sm focus:outline-none disabled:cursor-not-allowed';

const cardBaseClass =
  'bg-surface-card dark:bg-dark-surface-card border border-outline dark:border-dark-outline rounded-card p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md';

function stepNumericValue(current: string, delta: number, step: number): string {
  const parsed = parseFloat(current);
  const base = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  const decimals = step.toString().includes('.')
    ? step.toString().split('.')[1].length
    : 0;
  const next = Math.max(0, base + delta * step);
  const rounded = decimals > 0 ? Number(next.toFixed(decimals)) : Math.round(next);
  return String(rounded);
}

function StepperButtons({
  onIncrement,
  onDecrement,
  label,
}: {
  onIncrement: () => void;
  onDecrement: () => void;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center shrink-0 w-[22px] gap-[2px] py-1">
      <button
        type="button"
        onClick={onIncrement}
        aria-label={`Increase ${label}`}
        tabIndex={-1}
        className="group flex items-center justify-center w-[22px] h-[16px] rounded-[4px] bg-surface/80 dark:bg-dark-surface/70 hover:bg-primary-container dark:hover:bg-dark-primary-container active:scale-95 transition-colors duration-state-change cursor-pointer"
      >
        <svg
          width="10"
          height="7"
          viewBox="0 0 12 8"
          aria-hidden="true"
          className="block"
        >
          <path
            d="M6 1.5L10.5 6.5H1.5L6 1.5Z"
            strokeLinejoin="round"
            strokeWidth="1.8"
            className="fill-[#7D7D7D] stroke-[#7D7D7D] dark:fill-dark-on-surface-muted dark:stroke-dark-on-surface-muted group-hover:fill-primary group-hover:stroke-primary dark:group-hover:fill-dark-primary dark:group-hover:stroke-dark-primary transition-colors duration-state-change"
          />
        </svg>
      </button>
      <button
        type="button"
        onClick={onDecrement}
        aria-label={`Decrease ${label}`}
        tabIndex={-1}
        className="group flex items-center justify-center w-[22px] h-[16px] rounded-[4px] bg-surface/80 dark:bg-dark-surface/70 hover:bg-primary-container dark:hover:bg-dark-primary-container active:scale-95 transition-colors duration-state-change cursor-pointer"
      >
        <svg
          width="10"
          height="7"
          viewBox="0 0 12 8"
          aria-hidden="true"
          className="block"
        >
          <path
            d="M6 6.5L1.5 1.5H10.5L6 6.5Z"
            strokeLinejoin="round"
            strokeWidth="1.8"
            className="fill-[#7D7D7D] stroke-[#7D7D7D] dark:fill-dark-on-surface-muted dark:stroke-dark-on-surface-muted group-hover:fill-primary group-hover:stroke-primary dark:group-hover:fill-dark-primary dark:group-hover:stroke-dark-primary transition-colors duration-state-change"
          />
        </svg>
      </button>
    </div>
  );
}

function SummaryCard({
  t,
  currency,
  summary,
  compact = false,
}: {
  t: Translation;
  currency: CurrencyCode;
  summary: ZakathSummary;
  compact?: boolean;
}) {
  const showValue = (value: number) =>
    summary.canCalculate ? formatCurrency(value, currency) : '—';

  return (
    <article
      className={`bg-surface-card dark:bg-dark-surface-card border border-outline dark:border-dark-outline rounded-card flex flex-col gap-gutter-md ${
        compact ? 'p-gutter-md' : 'p-gutter-lg'
      }`}
    >
      {/* Highlight Box — stays Warm Saffron Gold #FFC53D with #2A1D00 in both light & dark modes */}
      <div className="bg-highlight text-on-highlight rounded-highlight p-gutter-md flex flex-col gap-gutter-xs">
        <span className="text-label-sm text-on-highlight">{t.summaryDueLabel}</span>
        <div
          className={`font-display text-on-highlight tabular-nums ${
            compact
              ? 'text-display-lg-mobile'
              : 'text-display-lg-mobile lg:text-display-lg'
          }`}
          aria-live="polite"
        >
          {showValue(summary.zakatDue)}
        </div>
        {!summary.canCalculate && (
          <p className="text-body-sm text-on-highlight/90 pt-0.5">
            {t.pricesRequiredSummary}
          </p>
        )}
      </div>

      {/* Breakdown Table */}
      <dl className="flex flex-col divide-y divide-outline dark:divide-dark-outline">
        <div
          className={`flex items-center justify-between gap-gutter-sm ${
            compact ? 'py-gutter-xs' : 'py-gutter-sm'
          }`}
        >
          <dt
            className={`${
              compact ? 'text-body-sm' : 'text-body-md'
            } text-on-surface-muted dark:text-dark-on-surface-muted`}
          >
            {t.rowTotalAssets}
          </dt>
          <dd
            className={`${
              compact ? 'text-label-sm' : 'text-label-lg'
            } text-on-surface dark:text-dark-on-surface tabular-nums text-end`}
          >
            {showValue(summary.totalAssets)}
          </dd>
        </div>

        <div
          className={`flex items-center justify-between gap-gutter-sm ${
            compact ? 'py-gutter-xs' : 'py-gutter-sm'
          }`}
        >
          <dt
            className={`${
              compact ? 'text-body-sm' : 'text-body-md'
            } text-on-surface-muted dark:text-dark-on-surface-muted`}
          >
            {t.rowDebts}
          </dt>
          <dd
            className={`${
              compact ? 'text-label-sm' : 'text-label-lg'
            } text-on-surface dark:text-dark-on-surface tabular-nums text-end`}
          >
            {showValue(summary.totalDebts)}
          </dd>
        </div>

        <div
          className={`flex items-center justify-between gap-gutter-sm ${
            compact ? 'py-gutter-xs' : 'py-gutter-sm'
          }`}
        >
          <dt
            className={`${
              compact ? 'text-body-sm' : 'text-body-md'
            } text-on-surface-muted dark:text-dark-on-surface-muted`}
          >
            {t.rowNetWealth}
          </dt>
          <dd
            className={`${
              compact ? 'text-label-sm' : 'text-label-lg'
            } text-on-surface dark:text-dark-primary tabular-nums text-end`}
          >
            {showValue(summary.netWealth)}
          </dd>
        </div>

        <div
          className={`flex items-center justify-between gap-gutter-sm ${
            compact ? 'py-gutter-xs' : 'py-gutter-sm'
          }`}
        >
          <dt
            className={`${
              compact ? 'text-body-sm' : 'text-body-md'
            } text-on-surface-muted dark:text-dark-on-surface-muted`}
          >
            {compact ? t.rowNisabMobile : t.rowNisab}
          </dt>
          <dd
            className={`${
              compact ? 'text-label-sm' : 'text-label-lg'
            } text-on-surface dark:text-dark-on-surface tabular-nums text-end`}
          >
            {showValue(summary.nisab)}
          </dd>
        </div>
      </dl>

      {!compact && (
        <footer className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-outline dark:border-dark-outline">
          <p className="text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted">
            {t.noteNisab}
          </p>
          <p className="text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted">
            Visit the link{' '}
            <a
              href="https://www.youtube.com/watch?v=w7fdX01hmE4"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary dark:text-dark-primary underline underline-offset-2 hover:text-primary-hover dark:hover:text-dark-primary-hover break-all"
            >
              https://www.youtube.com/watch?v=w7fdX01hmE4
            </a>{' '}
            for more details.
          </p>
        </footer>
      )}
    </article>
  );
}

export function CalculatorView({
  t,
  currency,
  onCurrencyChange,
  form,
  summary,
  priceStatus,
  onRefreshPrices,
  onChange,
  onFillExample,
  onClearAll,
}: CalculatorViewProps) {
  const isINR = currency === 'INR';
  const isFetching = isINR && priceStatus === 'loading';
  const currencyConfig = CURRENCIES[currency] ?? CURRENCIES.INR;
  const currencyUnit = currencyConfig.unitLabel;
  const priceUnitSuffix = `${currencyUnit} / g`;

  const hasEnteredAssets = hasEditableAssetsOrDebts(form);
  const showValidationErrors = !isINR && !summary.canCalculate && hasEnteredAssets;
  const isFieldMissing = (field: 'goldPrice' | 'goldPrice22k' | 'goldPrice18k' | 'silverPrice') =>
    showValidationErrors && summary.missingPriceFields.includes(field);

  const labelWithCurrency = (text: string) => applyCurrencySymbol(text, currency);

  const getPriceWrapperClass = (
    field: 'goldPrice' | 'goldPrice22k' | 'goldPrice18k' | 'silverPrice',
  ) => {
    if (isINR) return disabledInputWrapperClass;
    return isFieldMissing(field) ? inputWrapperErrorClass : inputWrapperBaseClass;
  };

  return (
    <div
      role="tabpanel"
      id="panel-calculator"
      aria-labelledby="tab-calculator"
      className="grid grid-cols-1 lg:grid-cols-[62fr_38fr] gap-gutter-md lg:gap-gutter-lg items-start"
    >
      {/* Mobile-first Summary Card at Top (matches Zakath_Calculator__Mobile_.html) */}
      <aside className="block lg:hidden" aria-label="Zakath summary">
        <SummaryCard t={t} currency={currency} summary={summary} compact />
      </aside>

      {/* LEFT COLUMN: 3 Stacked Cards */}
      <div className="flex flex-col gap-gutter-md lg:gap-gutter-lg">
        {/* Card 1: Today's prices (locked live rates for INR, editable mandatory for other currencies) */}
        <article className={cardBaseClass}>
          <header className="flex flex-col gap-gutter-xs">
            <div className="flex items-start justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-primary dark:text-dark-primary">
                {t.pricesTitle}
              </h2>
              {isINR && (
                <button
                  type="button"
                  onClick={onRefreshPrices}
                  disabled={isFetching}
                  className="inline-flex items-center gap-gutter-xs text-label-sm text-primary dark:text-dark-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-outline-focus dark:focus-visible:ring-dark-primary rounded-input px-1.5 py-0.5 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 shrink-0 ${isFetching ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{t.pricesRefresh}</span>
                </button>
              )}
            </div>
            <p className="hidden sm:block text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted">
              {isINR ? t.pricesDesc : t.manualRatesHint}
            </p>
            <p className="block sm:hidden text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted">
              {isINR
                ? t.pricesDescMobile
                : t.manualRatesHint}
            </p>

            {isINR && priceStatus === 'error' && (
              <p className="text-body-sm text-error dark:text-dark-error" aria-live="polite">
                {t.pricesLiveError}
              </p>
            )}
          </header>

          {/* Currency Dropdown */}
          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="currency-select"
              className="text-label-lg text-on-surface dark:text-dark-on-surface"
            >
              {t.currencyLabel}
            </label>
            <select
              id="currency-select"
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
              className="w-full min-h-[44px] rounded-input border border-outline dark:border-dark-outline bg-surface-card dark:bg-dark-surface-subtle text-on-surface dark:text-dark-on-surface text-body-md px-gutter-md py-gutter-sm focus:border-outline-focus dark:focus:border-dark-primary focus:ring-2 focus:ring-outline-focus/20 dark:focus:ring-dark-primary/25 focus:outline-none transition-colors duration-state-change cursor-pointer"
            >
              {CURRENCY_LIST.map((curr) => (
                <option key={curr.code} value={curr.code}>
                  {curr.optionLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-gutter-sm sm:gap-gutter-md">
            {/* Gold price per gram (24K) */}
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="gold-price"
                className="text-label-sm sm:text-label-lg text-on-surface dark:text-dark-on-surface"
              >
                <span className="hidden sm:inline">{labelWithCurrency(t.labelGoldPrice)}</span>
                <span className="sm:hidden">{t.labelGoldPriceMobile}</span>
                {!isINR && (
                  <span className="text-error dark:text-dark-error ms-0.5" aria-hidden="true">
                    *
                  </span>
                )}
              </label>
              <span
                id="hint-gold-price"
                className="hidden sm:block text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted"
              >
                {t.hintGoldPrice}
              </span>
              <div className={`${getPriceWrapperClass('goldPrice')} mt-auto`}>
                <input
                  id="gold-price"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={form.goldPrice}
                  placeholder={isINR ? (isFetching ? '…' : '—') : '0'}
                  disabled={isINR}
                  readOnly={isINR}
                  required={!isINR}
                  aria-required={!isINR}
                  aria-invalid={isFieldMissing('goldPrice')}
                  onChange={(e) => onChange('goldPrice', e.target.value)}
                  aria-describedby="hint-gold-price"
                  className={bareInputClass}
                />
                <span className="pointer-events-none shrink-0 text-label-sm text-on-surface-muted dark:text-dark-on-surface-muted select-none whitespace-nowrap">
                  {priceUnitSuffix}
                </span>
                {!isINR && (
                  <StepperButtons
                    label={t.labelGoldPriceMobile}
                    onIncrement={() => onChange('goldPrice', stepNumericValue(form.goldPrice, 1, 1))}
                    onDecrement={() => onChange('goldPrice', stepNumericValue(form.goldPrice, -1, 1))}
                  />
                )}
              </div>
            </div>

            {/* Gold price per gram (22K) */}
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="gold-price-22k"
                className="text-label-sm sm:text-label-lg text-on-surface dark:text-dark-on-surface"
              >
                <span className="hidden sm:inline">{labelWithCurrency(t.labelGoldPrice22k)}</span>
                <span className="sm:hidden">{t.labelGoldPrice22kMobile}</span>
                {!isINR && (
                  <span className="text-error dark:text-dark-error ms-0.5" aria-hidden="true">
                    *
                  </span>
                )}
              </label>
              <span
                id="hint-gold-price-22k"
                className="hidden sm:block text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted"
              >
                {t.hintGoldPrice22k}
              </span>
              <div className={`${getPriceWrapperClass('goldPrice22k')} mt-auto`}>
                <input
                  id="gold-price-22k"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={form.goldPrice22k}
                  placeholder={isINR ? (isFetching ? '…' : '—') : '0'}
                  disabled={isINR}
                  readOnly={isINR}
                  required={!isINR}
                  aria-required={!isINR}
                  aria-invalid={isFieldMissing('goldPrice22k')}
                  onChange={(e) => onChange('goldPrice22k', e.target.value)}
                  aria-describedby="hint-gold-price-22k"
                  className={bareInputClass}
                />
                <span className="pointer-events-none shrink-0 text-label-sm text-on-surface-muted dark:text-dark-on-surface-muted select-none whitespace-nowrap">
                  {priceUnitSuffix}
                </span>
                {!isINR && (
                  <StepperButtons
                    label={t.labelGoldPrice22kMobile}
                    onIncrement={() => onChange('goldPrice22k', stepNumericValue(form.goldPrice22k, 1, 1))}
                    onDecrement={() => onChange('goldPrice22k', stepNumericValue(form.goldPrice22k, -1, 1))}
                  />
                )}
              </div>
            </div>

            {/* Gold price per gram (18K) */}
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="gold-price-18k"
                className="text-label-sm sm:text-label-lg text-on-surface dark:text-dark-on-surface"
              >
                <span className="hidden sm:inline">{labelWithCurrency(t.labelGoldPrice18k)}</span>
                <span className="sm:hidden">{t.labelGoldPrice18kMobile}</span>
                {!isINR && (
                  <span className="text-error dark:text-dark-error ms-0.5" aria-hidden="true">
                    *
                  </span>
                )}
              </label>
              <span
                id="hint-gold-price-18k"
                className="hidden sm:block text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted"
              >
                {t.hintGoldPrice18k}
              </span>
              <div className={`${getPriceWrapperClass('goldPrice18k')} mt-auto`}>
                <input
                  id="gold-price-18k"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={form.goldPrice18k}
                  placeholder={isINR ? (isFetching ? '…' : '—') : '0'}
                  disabled={isINR}
                  readOnly={isINR}
                  required={!isINR}
                  aria-required={!isINR}
                  aria-invalid={isFieldMissing('goldPrice18k')}
                  onChange={(e) => onChange('goldPrice18k', e.target.value)}
                  aria-describedby="hint-gold-price-18k"
                  className={bareInputClass}
                />
                <span className="pointer-events-none shrink-0 text-label-sm text-on-surface-muted dark:text-dark-on-surface-muted select-none whitespace-nowrap">
                  {priceUnitSuffix}
                </span>
                {!isINR && (
                  <StepperButtons
                    label={t.labelGoldPrice18kMobile}
                    onIncrement={() => onChange('goldPrice18k', stepNumericValue(form.goldPrice18k, 1, 1))}
                    onDecrement={() => onChange('goldPrice18k', stepNumericValue(form.goldPrice18k, -1, 1))}
                  />
                )}
              </div>
            </div>

            {/* Silver price per gram */}
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="silver-price"
                className="text-label-sm sm:text-label-lg text-on-surface dark:text-dark-on-surface"
              >
                <span className="hidden sm:inline">{labelWithCurrency(t.labelSilverPrice)}</span>
                <span className="sm:hidden">{t.labelSilverPriceMobile}</span>
                {!isINR && (
                  <span className="text-error dark:text-dark-error ms-0.5" aria-hidden="true">
                    *
                  </span>
                )}
              </label>
              <span
                id="hint-silver-price"
                className="hidden sm:block text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted"
              >
                {t.hintSilverPrice}
              </span>
              <div className={`${getPriceWrapperClass('silverPrice')} mt-auto`}>
                <input
                  id="silver-price"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={form.silverPrice}
                  placeholder={isINR ? (isFetching ? '…' : '—') : '0'}
                  disabled={isINR}
                  readOnly={isINR}
                  required={!isINR}
                  aria-required={!isINR}
                  aria-invalid={isFieldMissing('silverPrice')}
                  onChange={(e) => onChange('silverPrice', e.target.value)}
                  aria-describedby="hint-silver-price"
                  className={bareInputClass}
                />
                <span className="pointer-events-none shrink-0 text-label-sm text-on-surface-muted dark:text-dark-on-surface-muted select-none whitespace-nowrap">
                  {priceUnitSuffix}
                </span>
                {!isINR && (
                  <StepperButtons
                    label={t.labelSilverPriceMobile}
                    onIncrement={() => onChange('silverPrice', stepNumericValue(form.silverPrice, 1, 1))}
                    onDecrement={() => onChange('silverPrice', stepNumericValue(form.silverPrice, -1, 1))}
                  />
                )}
              </div>
            </div>
          </div>

          {!isINR && !summary.canCalculate && (
            <p
              className={`text-body-sm ${
                showValidationErrors
                  ? 'text-error dark:text-dark-error font-semibold'
                  : 'text-on-surface-muted dark:text-dark-on-surface-muted'
              }`}
              role={showValidationErrors ? 'alert' : undefined}
              aria-live="polite"
            >
              {t.pricesRequiredMessage}
            </p>
          )}
        </article>

        {/* Card 2: What you own */}
        <article className={cardBaseClass}>
          <header className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-primary dark:text-dark-primary">
              {t.ownTitle}
            </h2>
            <p className="hidden sm:block text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted">
              {t.ownDesc}
            </p>
            <p className="block sm:hidden text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted">
              {t.ownDescMobile}
            </p>
          </header>

          <div className="flex flex-col gap-gutter-md">
            {/* Cash and bank balance */}
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="cash-balance"
                className="text-label-lg text-on-surface dark:text-dark-on-surface"
              >
                {labelWithCurrency(t.labelCash)}
              </label>
              <span
                id="hint-cash"
                className="text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted"
              >
                <span className="hidden sm:inline">{t.hintCash}</span>
                <span className="sm:hidden">{t.hintCashMobile}</span>
              </span>
              <div className={inputWrapperBaseClass}>
                <input
                  id="cash-balance"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  value={form.cashBalance}
                  onChange={(e) => onChange('cashBalance', e.target.value)}
                  aria-describedby="hint-cash"
                  className={bareInputClass}
                />
                <span className="pointer-events-none shrink-0 text-label-sm text-on-surface-muted dark:text-dark-on-surface-muted select-none whitespace-nowrap">
                  {currencyUnit}
                </span>
                <StepperButtons
                  label={labelWithCurrency(t.labelCash)}
                  onIncrement={() => onChange('cashBalance', stepNumericValue(form.cashBalance, 1, 1))}
                  onDecrement={() => onChange('cashBalance', stepNumericValue(form.cashBalance, -1, 1))}
                />
              </div>
            </div>

            {/* Gold (grams) paired with Gold purity */}
            <div className="grid grid-cols-[1fr_110px] sm:grid-cols-[1fr_176px] gap-gutter-sm sm:gap-gutter-md items-end sm:items-start">
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="gold-grams"
                  className="text-label-lg text-on-surface dark:text-dark-on-surface"
                >
                  {t.labelGoldGrams}
                </label>
                <span
                  id="hint-gold-grams"
                  className="text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted"
                >
                  <span className="hidden sm:inline">{t.hintGoldGrams}</span>
                  <span className="sm:hidden">{t.hintGoldGramsMobile}</span>
                </span>
                <div className={inputWrapperBaseClass}>
                  <input
                    id="gold-grams"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.1"
                    value={form.goldGrams}
                    onChange={(e) => onChange('goldGrams', e.target.value)}
                    aria-describedby="hint-gold-grams"
                    className={bareInputClass}
                  />
                  <span className="pointer-events-none shrink-0 text-label-sm text-on-surface-muted dark:text-dark-on-surface-muted select-none whitespace-nowrap">
                    g
                  </span>
                  <StepperButtons
                    label={t.labelGoldGrams}
                    onIncrement={() => onChange('goldGrams', stepNumericValue(form.goldGrams, 1, 0.1))}
                    onDecrement={() => onChange('goldGrams', stepNumericValue(form.goldGrams, -1, 0.1))}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="gold-purity"
                  className="text-label-lg text-on-surface dark:text-dark-on-surface"
                >
                  <span className="hidden sm:inline">{t.labelGoldPurity}</span>
                  <span className="sm:hidden">{t.labelGoldPurityMobile}</span>
                </label>
                <span
                  id="hint-gold-purity"
                  className="hidden sm:block text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted"
                >
                  {t.hintGoldPurity}
                </span>
                <select
                  id="gold-purity"
                  value={form.goldPurity}
                  onChange={(e) => onChange('goldPurity', e.target.value as GoldPurity)}
                  aria-describedby="hint-gold-purity"
                  className="w-full min-h-[44px] rounded-input border border-outline dark:border-dark-outline bg-surface-card dark:bg-dark-surface-subtle text-on-surface dark:text-dark-on-surface text-body-md px-gutter-sm sm:px-gutter-md py-gutter-sm focus:border-outline-focus dark:focus:border-dark-primary focus:ring-2 focus:ring-outline-focus/20 dark:focus:ring-dark-primary/25 focus:outline-none transition-colors duration-state-change cursor-pointer"
                >
                  <option value="24">24K</option>
                  <option value="22">22K</option>
                  <option value="18">18K</option>
                </select>
              </div>
            </div>

            {/* Silver (grams) */}
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="silver-grams"
                className="text-label-lg text-on-surface dark:text-dark-on-surface"
              >
                {t.labelSilverGrams}
              </label>
              <span
                id="hint-silver-grams"
                className="text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted"
              >
                <span className="hidden sm:inline">{t.hintSilverGrams}</span>
                <span className="sm:hidden">{t.hintSilverGramsMobile}</span>
              </span>
              <div className={inputWrapperBaseClass}>
                <input
                  id="silver-grams"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.1"
                  value={form.silverGrams}
                  onChange={(e) => onChange('silverGrams', e.target.value)}
                  aria-describedby="hint-silver-grams"
                  className={bareInputClass}
                />
                <span className="pointer-events-none shrink-0 text-label-sm text-on-surface-muted dark:text-dark-on-surface-muted select-none whitespace-nowrap">
                  g
                </span>
                <StepperButtons
                  label={t.labelSilverGrams}
                  onIncrement={() => onChange('silverGrams', stepNumericValue(form.silverGrams, 1, 0.1))}
                  onDecrement={() => onChange('silverGrams', stepNumericValue(form.silverGrams, -1, 0.1))}
                />
              </div>
            </div>

            {/* Business stock / resale plots */}
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="business-stock"
                className="text-label-lg text-on-surface dark:text-dark-on-surface"
              >
                {labelWithCurrency(t.labelBusinessStock)}
              </label>
              <span
                id="hint-business-stock"
                className="text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted"
              >
                <span className="hidden sm:inline">{t.hintBusinessStock}</span>
                <span className="sm:hidden">{t.hintBusinessStockMobile}</span>
              </span>
              <div className={inputWrapperBaseClass}>
                <input
                  id="business-stock"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  value={form.businessStock}
                  onChange={(e) => onChange('businessStock', e.target.value)}
                  aria-describedby="hint-business-stock"
                  className={bareInputClass}
                />
                <span className="pointer-events-none shrink-0 text-label-sm text-on-surface-muted dark:text-dark-on-surface-muted select-none whitespace-nowrap">
                  {currencyUnit}
                </span>
                <StepperButtons
                  label={labelWithCurrency(t.labelBusinessStock)}
                  onIncrement={() => onChange('businessStock', stepNumericValue(form.businessStock, 1, 1))}
                  onDecrement={() => onChange('businessStock', stepNumericValue(form.businessStock, -1, 1))}
                />
              </div>
            </div>

            {/* Money others owe you */}
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="receivables"
                className="text-label-lg text-on-surface dark:text-dark-on-surface"
              >
                {labelWithCurrency(t.labelReceivables)}
              </label>
              <span
                id="hint-receivables"
                className="text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted"
              >
                <span className="hidden sm:inline">{t.hintReceivables}</span>
                <span className="sm:hidden">{t.hintReceivablesMobile}</span>
              </span>
              <div className={inputWrapperBaseClass}>
                <input
                  id="receivables"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  value={form.receivables}
                  onChange={(e) => onChange('receivables', e.target.value)}
                  aria-describedby="hint-receivables"
                  className={bareInputClass}
                />
                <span className="pointer-events-none shrink-0 text-label-sm text-on-surface-muted dark:text-dark-on-surface-muted select-none whitespace-nowrap">
                  {currencyUnit}
                </span>
                <StepperButtons
                  label={labelWithCurrency(t.labelReceivables)}
                  onIncrement={() => onChange('receivables', stepNumericValue(form.receivables, 1, 1))}
                  onDecrement={() => onChange('receivables', stepNumericValue(form.receivables, -1, 1))}
                />
              </div>
            </div>
          </div>
        </article>

        {/* Card 3: What you owe */}
        <article className={cardBaseClass}>
          <header className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-primary dark:text-dark-primary">
              {t.oweTitle}
            </h2>
            <p className="hidden sm:block text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted">
              {t.oweDesc}
            </p>
            <p className="block sm:hidden text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted">
              {t.oweDescMobile}
            </p>
          </header>

          <div className="flex flex-col gap-gutter-xs">
            <label
              htmlFor="debts-due"
              className="text-label-lg text-on-surface dark:text-dark-on-surface"
            >
              {labelWithCurrency(t.labelDebts)}
            </label>
            <span
              id="hint-debts"
              className="hidden sm:block text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted"
            >
              {t.hintDebts}
            </span>
            <div className={inputWrapperBaseClass}>
              <input
                id="debts-due"
                type="number"
                inputMode="decimal"
                min="0"
                value={form.debtsDue}
                onChange={(e) => onChange('debtsDue', e.target.value)}
                aria-describedby="hint-debts"
                className={bareInputClass}
              />
              <span className="pointer-events-none shrink-0 text-label-sm text-on-surface-muted dark:text-dark-on-surface-muted select-none whitespace-nowrap">
                {currencyUnit}
              </span>
              <StepperButtons
                label={labelWithCurrency(t.labelDebts)}
                onIncrement={() => onChange('debtsDue', stepNumericValue(form.debtsDue, 1, 1))}
                onDecrement={() => onChange('debtsDue', stepNumericValue(form.debtsDue, -1, 1))}
              />
            </div>
          </div>

          <footer className="pt-gutter-xs flex flex-nowrap items-center justify-between gap-gutter-sm">
            <button
              id="fill-example-btn"
              type="button"
              onClick={onFillExample}
              className="inline-flex items-center justify-center gap-gutter-sm px-3.5 sm:px-gutter-md py-gutter-sm min-h-[40px] rounded-input bg-primary-container dark:bg-dark-primary-container text-primary dark:text-dark-primary border border-primary/25 dark:border-dark-primary/30 font-label hover:bg-primary hover:text-on-primary dark:hover:bg-dark-primary dark:hover:text-dark-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-outline-focus dark:focus-visible:ring-dark-primary transition-colors duration-state-change ease-state-change cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="text-label-sm sm:text-label-lg">{t.fillExample}</span>
            </button>

            <button
              id="clear-all-btn"
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center justify-center gap-gutter-sm px-3.5 sm:px-gutter-md py-gutter-sm min-h-[40px] rounded-input bg-surface-card dark:bg-dark-surface-subtle text-on-surface dark:text-dark-on-surface border border-outline dark:border-dark-outline font-label hover:bg-primary-container dark:hover:bg-dark-primary-container hover:border-primary dark:hover:border-dark-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-outline-focus dark:focus-visible:ring-dark-primary transition-colors duration-state-change ease-state-change cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="text-label-sm sm:text-label-lg">{t.clearAll}</span>
            </button>
          </footer>
        </article>

        {/* Mobile Footer Notes */}
        <footer className="flex lg:hidden px-gutter-xs pb-gutter-md flex-col gap-gutter-xs">
          <p className="text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted">
            {t.noteNisab}
          </p>
          <p className="text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted">
            Visit the link{' '}
            <a
              href="https://www.youtube.com/watch?v=w7fdX01hmE4"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary dark:text-dark-primary underline underline-offset-2 hover:text-primary-hover dark:hover:text-dark-primary-hover break-all"
            >
              https://www.youtube.com/watch?v=w7fdX01hmE4
            </a>{' '}
            for more details.
          </p>
        </footer>
      </div>

      {/* RIGHT COLUMN: Sticky Desktop Summary Card */}
      <aside className="hidden lg:block lg:sticky lg:top-gutter-lg" aria-label="Zakath summary">
        <SummaryCard t={t} currency={currency} summary={summary} />
      </aside>
    </div>
  );
}
