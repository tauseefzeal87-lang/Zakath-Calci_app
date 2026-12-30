import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { CalculatorView, type PriceFetchStatus } from './components/CalculatorView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FeedbackView } from './components/FeedbackView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuestionsView } from './components/QuestionsView';
import { UtilityBar } from './components/UtilityBar';
import { TRANSLATIONS, type LanguageCode } from './data/translations';
import {
  fetchLiveMetalRates,
  loadCachedRates,
  saveCachedRates,
  type LiveMetalRates,
} from './lib/metalPrices';
import {
  calculateZakat,
  DEFAULT_FORM_STATE,
  EXAMPLE_FIGURES_BY_CURRENCY,
  type CurrencyCode,
  type ZakathFormState,
} from './lib/zakat';

type ActiveTab = 'calculator' | 'questions' | 'feedback';
const TAB_ORDER: readonly ActiveTab[] = ['calculator', 'questions', 'feedback'];

const STORAGE_KEYS = {
  language: 'zakath_calculator_lang_v1',
  darkMode: 'zakath_calculator_dark_mode_v1',
} as const;

function loadStoredLanguage(): LanguageCode {
  try {
    const stored = localStorage.getItem(STORAGE_KEYS.language);
    if (stored && stored in TRANSLATIONS) {
      return stored as LanguageCode;
    }
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function loadStoredBoolean(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('calculator');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [form, setForm] = useState<ZakathFormState>(DEFAULT_FORM_STATE);
  const [language, setLanguage] = useState<LanguageCode>(loadStoredLanguage);
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    loadStoredBoolean(STORAGE_KEYS.darkMode),
  );
  const [priceStatus, setPriceStatus] = useState<PriceFetchStatus>('loading');

  const latestInrRatesRef = useRef<LiveMetalRates | null>(null);
  const currencyRef = useRef<CurrencyCode>(currency);
  currencyRef.current = currency;

  const t = TRANSLATIONS[language] ?? TRANSLATIONS.en;

  const summary = useMemo(() => calculateZakat(form, currency), [form, currency]);

  const applyRatesToForm = useCallback((rates: LiveMetalRates) => {
    setForm((prev) => ({
      ...prev,
      goldPrice: String(rates.gold24kPerGram),
      goldPrice22k: String(rates.gold22kPerGram),
      goldPrice18k: String(rates.gold18kPerGram),
      silverPrice: String(rates.silverPerGram),
    }));
  }, []);

  const loadPrices = useCallback(
    async (forceRefresh = false) => {
      setPriceStatus('loading');
      try {
        const liveRates = await fetchLiveMetalRates(forceRefresh);
        latestInrRatesRef.current = liveRates;
        saveCachedRates(liveRates);
        if (currencyRef.current === 'INR') {
          applyRatesToForm(liveRates);
        }
        setPriceStatus('live');
      } catch {
        const cached = loadCachedRates();
        if (cached) {
          latestInrRatesRef.current = cached;
          if (currencyRef.current === 'INR') {
            applyRatesToForm(cached);
          }
          setPriceStatus('cached');
        } else {
          setPriceStatus('error');
        }
      }
    },
    [applyRatesToForm],
  );

  useEffect(() => {
    void loadPrices();
  }, [loadPrices]);

  useEffect(() => {
    document.documentElement.setAttribute('lang', t.code);
    document.documentElement.setAttribute('dir', t.dir);
    try {
      localStorage.setItem(STORAGE_KEYS.language, language);
    } catch {
      // ignore storage errors
    }
  }, [language, t.code, t.dir]);

  useEffect(() => {
    document.documentElement.classList.remove('larger-text');
    try {
      localStorage.removeItem('zakath_calculator_larger_text_v1');
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(STORAGE_KEYS.darkMode, String(darkMode));
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.removeItem('zakath_calculator_form_v1');
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleCurrencyChange = (nextCurrency: CurrencyCode) => {
    setCurrency(nextCurrency);
    if (nextCurrency === 'INR') {
      if (latestInrRatesRef.current) {
        applyRatesToForm(latestInrRatesRef.current);
      } else {
        setForm((prev) => ({
          ...prev,
          goldPrice: '',
          goldPrice22k: '',
          goldPrice18k: '',
          silverPrice: '',
        }));
        void loadPrices();
      }
    } else {
      // Clear price fields so user must enter local rates for the chosen currency
      setForm((prev) => ({
        ...prev,
        goldPrice: '',
        goldPrice22k: '',
        goldPrice18k: '',
        silverPrice: '',
      }));
    }
  };

  const handleFieldChange = <K extends keyof ZakathFormState>(
    field: K,
    value: ZakathFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFillExample = () => {
    const example = EXAMPLE_FIGURES_BY_CURRENCY[currency] ?? EXAMPLE_FIGURES_BY_CURRENCY.INR;
    setForm((prev) => ({
      ...prev,
      ...example,
      // Always preserve live API-populated rates when INR is selected
      ...(currency === 'INR' && latestInrRatesRef.current
        ? {
            goldPrice: String(latestInrRatesRef.current.gold24kPerGram),
            goldPrice22k: String(latestInrRatesRef.current.gold22kPerGram),
            goldPrice18k: String(latestInrRatesRef.current.gold18kPerGram),
            silverPrice: String(latestInrRatesRef.current.silverPerGram),
          }
        : {}),
    }));
  };

  const handleClearAll = () => {
    setForm((prev) => ({
      ...prev,
      ...(currency !== 'INR'
        ? {
            goldPrice: '',
            goldPrice22k: '',
            goldPrice18k: '',
            silverPrice: '',
          }
        : {}),
      cashBalance: '',
      goldGrams: '',
      silverGrams: '',
      businessStock: '',
      receivables: '',
      debtsDue: '',
    }));
  };

  const handleTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const currentIdx = TAB_ORDER.indexOf(activeTab);
      const step = e.key === 'ArrowRight' ? 1 : -1;
      const nextIdx = (currentIdx + step + TAB_ORDER.length) % TAB_ORDER.length;
      const nextTab = TAB_ORDER[nextIdx];
      setActiveTab(nextTab);
      document.getElementById(`tab-${nextTab}`)?.focus();
    }
  };

  return (
    <ErrorBoundary>
    <div className="min-h-screen w-full bg-surface dark:bg-dark-surface text-on-surface dark:text-dark-on-surface py-gutter-md px-gutter-md sm:py-gutter-lg sm:px-gutter-lg transition-colors duration-state-change">
      <div className="max-w-[992px] mx-auto flex flex-col gap-gutter-md sm:gap-gutter-lg">
        {/* 1. Top Utility Bar (Language left, Dark mode icon right) */}
        <UtilityBar
          t={t}
          language={language}
          onLanguageChange={setLanguage}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((v) => !v)}
        />

        {/* 2. Page Header & Full-Width Pill Tab Bar */}
        <header className="flex flex-col gap-gutter-md">
          <div className="flex items-start justify-between gap-gutter-sm">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <h1 className="font-headline text-headline-lg text-primary dark:text-dark-primary text-balance">
                {t.pageTitle}
              </h1>
              <p className="text-body-md text-on-surface-muted dark:text-dark-on-surface-muted text-pretty">
                {t.pageSubtitle}
              </p>
            </div>
            <PWAInstallButton />
          </div>

          <div className="w-full">
            <div
              role="tablist"
              aria-label="Zakath Calculator views"
              onKeyDown={handleTabKeyDown}
              className="grid grid-cols-3 gap-gutter-xs sm:gap-gutter-sm w-full"
            >
              <button
                role="tab"
                id="tab-calculator"
                type="button"
                aria-selected={activeTab === 'calculator'}
                aria-controls="panel-calculator"
                tabIndex={activeTab === 'calculator' ? 0 : -1}
                onClick={() => setActiveTab('calculator')}
                className={`w-full min-h-[40px] sm:min-h-[44px] px-2 sm:px-gutter-lg py-gutter-xs sm:py-gutter-sm rounded-pill font-label text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-outline-focus dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface dark:focus-visible:ring-offset-dark-surface transition-colors duration-state-change cursor-pointer ${
                  activeTab === 'calculator'
                    ? 'bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary hover:bg-primary-hover dark:hover:bg-dark-primary-hover'
                    : 'bg-surface-card dark:bg-dark-surface-card text-on-surface dark:text-dark-on-surface border border-outline dark:border-dark-outline hover:bg-primary-container dark:hover:bg-dark-primary-container'
                }`}
              >
                <span className="text-[13px] sm:text-label-lg whitespace-nowrap">
                  {t.tabCalculator}
                </span>
              </button>

              <button
                role="tab"
                id="tab-questions"
                type="button"
                aria-selected={activeTab === 'questions'}
                aria-controls="panel-questions"
                tabIndex={activeTab === 'questions' ? 0 : -1}
                onClick={() => setActiveTab('questions')}
                className={`w-full min-h-[40px] sm:min-h-[44px] px-2 sm:px-gutter-lg py-gutter-xs sm:py-gutter-sm rounded-pill font-label text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-outline-focus dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface dark:focus-visible:ring-offset-dark-surface transition-colors duration-state-change cursor-pointer ${
                  activeTab === 'questions'
                    ? 'bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary hover:bg-primary-hover dark:hover:bg-dark-primary-hover'
                    : 'bg-surface-card dark:bg-dark-surface-card text-on-surface dark:text-dark-on-surface border border-outline dark:border-dark-outline hover:bg-primary-container dark:hover:bg-dark-primary-container'
                }`}
              >
                <span className="text-[13px] sm:text-label-lg whitespace-nowrap">
                  {t.tabQuestions}
                </span>
              </button>

              <button
                role="tab"
                id="tab-feedback"
                type="button"
                aria-selected={activeTab === 'feedback'}
                aria-controls="panel-feedback"
                tabIndex={activeTab === 'feedback' ? 0 : -1}
                onClick={() => setActiveTab('feedback')}
                className={`w-full min-h-[40px] sm:min-h-[44px] px-2 sm:px-gutter-lg py-gutter-xs sm:py-gutter-sm rounded-pill font-label text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-outline-focus dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface dark:focus-visible:ring-offset-dark-surface transition-colors duration-state-change cursor-pointer ${
                  activeTab === 'feedback'
                    ? 'bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary hover:bg-primary-hover dark:hover:bg-dark-primary-hover'
                    : 'bg-surface-card dark:bg-dark-surface-card text-on-surface dark:text-dark-on-surface border border-outline dark:border-dark-outline hover:bg-primary-container dark:hover:bg-dark-primary-container'
                }`}
              >
                <span className="text-[13px] sm:text-label-lg whitespace-nowrap">
                  {t.tabFeedback}
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* 3. Main Content Area */}
        <main>
          {activeTab === 'calculator' ? (
            <CalculatorView
              t={t}
              currency={currency}
              onCurrencyChange={handleCurrencyChange}
              form={form}
              summary={summary}
              priceStatus={priceStatus}
              onRefreshPrices={() => void loadPrices(true)}
              onChange={handleFieldChange}
              onFillExample={handleFillExample}
              onClearAll={handleClearAll}
            />
          ) : activeTab === 'questions' ? (
            <QuestionsView t={t} />
          ) : (
            <FeedbackView t={t} language={language} />
          )}
        </main>
      </div>
      <OfflineIndicator />
    </div>
    </ErrorBoundary>
  );
}
