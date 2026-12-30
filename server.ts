import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const CACHE_TTL_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 9000;

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-IN,en;q=0.9',
};

interface IndiaMetalRates {
  gold24kPerGram: number;
  gold22kPerGram: number;
  gold18kPerGram: number;
  silverPerGram: number;
  updatedAt: string;
  source: string;
  isRetailBenchmark: boolean;
}

let cachedRates: IndiaMetalRates | null = null;
let cachedAtMs = 0;

function parsePriceNumber(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

async function fetchHtml(url: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      headers: BROWSER_HEADERS,
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from ${url}`);
    }
    return await response.text();
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchGoodReturnsGold(): Promise<{
  gold24k: number;
  gold22k: number;
  gold18k: number;
} | null> {
  try {
    const html = await fetchHtml('https://www.goodreturns.in/gold-rates/');
    const m24 = html.match(/id="24K-price"[^>]*>(?:&#x20b9;|&#8377;|₹|\s)*([0-9,]+(?:\.[0-9]+)?)/i);
    const m22 = html.match(/id="22K-price"[^>]*>(?:&#x20b9;|&#8377;|₹|\s)*([0-9,]+(?:\.[0-9]+)?)/i);
    const m18 = html.match(/id="18K-price"[^>]*>(?:&#x20b9;|&#8377;|₹|\s)*([0-9,]+(?:\.[0-9]+)?)/i);

    const gold24k = m24 ? Math.round(parsePriceNumber(m24[1])) : 0;
    const gold22k = m22 ? Math.round(parsePriceNumber(m22[1])) : 0;
    const gold18k = m18 ? Math.round(parsePriceNumber(m18[1])) : 0;

    if (gold24k > 1000 && gold22k > 1000) {
      return {
        gold24k,
        gold22k,
        gold18k: gold18k > 1000 ? gold18k : Math.round(gold24k * (18 / 24)),
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchGoodReturnsSilver(): Promise<number | null> {
  try {
    const html = await fetchHtml('https://www.goodreturns.in/silver-rates/');
    const mSilver = html.match(
      /id="silver-1g-price"[^>]*>(?:&#x20b9;|&#8377;|₹|\s)*([0-9,]+(?:\.[0-9]+)?)/i,
    );
    const silver = mSilver ? Math.round(parsePriceNumber(mSilver[1]) * 100) / 100 : 0;
    return silver > 10 ? silver : null;
  } catch {
    return null;
  }
}

async function fetchGoldPriceToday(): Promise<{
  gold24k: number;
  gold22k: number;
  gold18k: number;
} | null> {
  try {
    const html = await fetchHtml('https://goldpricetoday.net.in/');
    const m24 = html.match(/id="price24_1g"[^>]*>([0-9,]+(?:\.[0-9]+)?)/i);
    const m22 = html.match(/id="price22_1g"[^>]*>([0-9,]+(?:\.[0-9]+)?)/i);
    const m18 = html.match(/id="price18_1g"[^>]*>([0-9,]+(?:\.[0-9]+)?)/i);

    const gold24k = m24 ? Math.round(parsePriceNumber(m24[1])) : 0;
    const gold22k = m22 ? Math.round(parsePriceNumber(m22[1])) : 0;
    const gold18k = m18 ? Math.round(parsePriceNumber(m18[1])) : 0;

    if (gold24k > 1000 && gold22k > 1000) {
      return {
        gold24k,
        gold22k,
        gold18k: gold18k > 1000 ? gold18k : Math.round(gold24k * (18 / 24)),
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchIbjaRates(): Promise<{
  gold24k: number;
  gold22k: number;
  gold18k: number;
  silver: number;
} | null> {
  try {
    const html = await fetchHtml('https://ibjarates.com/');
    const m999 = html.match(/id="GoldRatesCompare999"[^>]*>([0-9,]+(?:\.[0-9]+)?)/i);
    const m916 = html.match(/id="GoldRatesCompare916"[^>]*>([0-9,]+(?:\.[0-9]+)?)/i);
    const m750 = html.match(/id="GoldRatesCompare750"[^>]*>([0-9,]+(?:\.[0-9]+)?)/i);
    const mSilverPm = html.match(/id="lblSilver999_PM"[^>]*>([0-9,]+(?:\.[0-9]+)?)/i);
    const mSilverAm = html.match(/id="lblSilver999_AM"[^>]*>([0-9,]+(?:\.[0-9]+)?)/i);

    const gold24k = m999 ? Math.round(parsePriceNumber(m999[1])) : 0;
    const gold22k = m916 ? Math.round(parsePriceNumber(m916[1])) : 0;
    const gold18k = m750 ? Math.round(parsePriceNumber(m750[1])) : 0;
    const silverPerKg = mSilverPm
      ? parsePriceNumber(mSilverPm[1])
      : mSilverAm
        ? parsePriceNumber(mSilverAm[1])
        : 0;
    const silver = silverPerKg > 1000 ? Math.round((silverPerKg / 1000) * 100) / 100 : 0;

    if (gold24k > 1000 && gold22k > 1000 && silver > 10) {
      return {
        gold24k,
        gold22k,
        gold18k: gold18k > 1000 ? gold18k : Math.round(gold24k * (18 / 24)),
        silver,
      };
    }
    return null;
  } catch {
    return null;
  }
}

async function resolveIndiaMetalRates(): Promise<IndiaMetalRates> {
  // Fetch primary Indian retail benchmark sources in parallel (matches Malabar Gold's pan-India rate)
  const [grGold, grSilver] = await Promise.all([
    fetchGoodReturnsGold(),
    fetchGoodReturnsSilver(),
  ]);

  if (grGold && grSilver) {
    return {
      gold24kPerGram: grGold.gold24k,
      gold22kPerGram: grGold.gold22k,
      gold18kPerGram: grGold.gold18k,
      silverPerGram: grSilver,
      updatedAt: new Date().toISOString(),
      source: 'Goodreturns India (matches Malabar pan-India rate)',
      isRetailBenchmark: true,
    };
  }

  // Fallback to GoldPriceToday (retail) + IBJA (official Indian bullion benchmark)
  const [gptGold, ibja] = await Promise.all([
    grGold ? Promise.resolve(grGold) : fetchGoldPriceToday(),
    fetchIbjaRates(),
  ]);

  if (gptGold && (grSilver || ibja?.silver)) {
    return {
      gold24kPerGram: gptGold.gold24k,
      gold22kPerGram: gptGold.gold22k,
      gold18kPerGram: gptGold.gold18k,
      silverPerGram: grSilver ?? ibja!.silver,
      updatedAt: new Date().toISOString(),
      source: grGold
        ? 'Goodreturns India / IBJA'
        : 'India Retail (goldpricetoday.net.in / IBJA)',
      isRetailBenchmark: true,
    };
  }

  if (ibja) {
    return {
      gold24kPerGram: ibja.gold24k,
      gold22kPerGram: ibja.gold22k,
      gold18kPerGram: ibja.gold18k,
      silverPerGram: ibja.silver,
      updatedAt: new Date().toISOString(),
      source: 'IBJA India Benchmark',
      isRetailBenchmark: false,
    };
  }

  throw new Error('Unable to fetch Indian retail gold and silver rates from any source');
}

async function startServer() {
  const app = express();

  app.get('/api/india-rates', async (req, res) => {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const isCacheFresh = cachedRates && Date.now() - cachedAtMs < CACHE_TTL_MS;

    if (!forceRefresh && isCacheFresh && cachedRates) {
      res.json(cachedRates);
      return;
    }

    try {
      const rates = await resolveIndiaMetalRates();
      cachedRates = rates;
      cachedAtMs = Date.now();
      res.json(rates);
    } catch (error) {
      if (cachedRates) {
        res.json(cachedRates);
        return;
      }
      const message = error instanceof Error ? error.message : 'Failed to load India gold rates';
      res.status(502).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Zakath Calculator server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
