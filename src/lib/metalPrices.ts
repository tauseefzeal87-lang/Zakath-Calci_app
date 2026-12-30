export interface LiveMetalRates {
  gold24kPerGram: number;
  gold22kPerGram: number;
  gold18kPerGram: number;
  silverPerGram: number;
  updatedAt: string;
  source: string;
  isRetailBenchmark?: boolean;
}

const RATES_CACHE_KEY = 'zakath_calculator_india_rates_v2';

export async function fetchLiveMetalRates(forceRefresh = false): Promise<LiveMetalRates> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 12000);
  try {
    const url = forceRefresh ? '/api/india-rates?refresh=1' : '/api/india-rates';
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from ${url}`);
    }
    const data = (await response.json()) as Partial<LiveMetalRates>;
    if (
      typeof data.gold24kPerGram !== 'number' ||
      typeof data.gold22kPerGram !== 'number' ||
      typeof data.gold18kPerGram !== 'number' ||
      typeof data.silverPerGram !== 'number' ||
      data.gold24kPerGram <= 0 ||
      data.silverPerGram <= 0
    ) {
      throw new Error('Invalid metal rates response');
    }
    return {
      gold24kPerGram: data.gold24kPerGram,
      gold22kPerGram: data.gold22kPerGram,
      gold18kPerGram: data.gold18kPerGram,
      silverPerGram: data.silverPerGram,
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
      source:
        typeof data.source === 'string'
          ? data.source
          : 'Goodreturns India (matches Malabar pan-India rate)',
      isRetailBenchmark: Boolean(data.isRetailBenchmark),
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function saveCachedRates(rates: LiveMetalRates): void {
  try {
    localStorage.setItem(RATES_CACHE_KEY, JSON.stringify(rates));
  } catch {
    // ignore storage errors
  }
}

export function loadCachedRates(): LiveMetalRates | null {
  try {
    const raw = localStorage.getItem(RATES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LiveMetalRates>;
    if (
      typeof parsed.gold24kPerGram === 'number' &&
      typeof parsed.gold22kPerGram === 'number' &&
      typeof parsed.gold18kPerGram === 'number' &&
      typeof parsed.silverPerGram === 'number' &&
      parsed.gold24kPerGram > 0 &&
      parsed.silverPerGram > 0
    ) {
      return {
        gold24kPerGram: parsed.gold24kPerGram,
        gold22kPerGram: parsed.gold22kPerGram,
        gold18kPerGram: parsed.gold18kPerGram,
        silverPerGram: parsed.silverPerGram,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
        source:
          typeof parsed.source === 'string'
            ? parsed.source
            : 'Goodreturns India (matches Malabar pan-India rate)',
        isRetailBenchmark: Boolean(parsed.isRetailBenchmark),
      };
    }
    return null;
  } catch {
    return null;
  }
}
