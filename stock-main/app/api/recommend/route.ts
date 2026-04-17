import { NextResponse } from 'next/server';

const YAHOO_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
};

// Curated list of major Indian stocks across sectors (Nifty 200 coverage)
const CANDIDATE_STOCKS = [
  // Large Cap IT
  { symbol: 'TCS.NS', name: 'Tata Consultancy Services', sector: 'IT' },
  { symbol: 'INFY.NS', name: 'Infosys', sector: 'IT' },
  { symbol: 'HCLTECH.NS', name: 'HCL Technologies', sector: 'IT' },
  { symbol: 'WIPRO.NS', name: 'Wipro', sector: 'IT' },
  { symbol: 'TECHM.NS', name: 'Tech Mahindra', sector: 'IT' },
  { symbol: 'LTIMINDTREE.NS', name: 'LTIMindtree', sector: 'IT' },
  { symbol: 'MPHASIS.NS', name: 'Mphasis', sector: 'IT' },
  { symbol: 'COFORGE.NS', name: 'Coforge', sector: 'IT' },
  { symbol: 'PERSISTENT.NS', name: 'Persistent Systems', sector: 'IT' },
  { symbol: 'OFSS.NS', name: 'Oracle Financial Services', sector: 'IT' },
  // Banking & Finance
  { symbol: 'HDFCBANK.NS', name: 'HDFC Bank', sector: 'Banking' },
  { symbol: 'ICICIBANK.NS', name: 'ICICI Bank', sector: 'Banking' },
  { symbol: 'SBIN.NS', name: 'State Bank of India', sector: 'Banking' },
  { symbol: 'AXISBANK.NS', name: 'Axis Bank', sector: 'Banking' },
  { symbol: 'KOTAKBANK.NS', name: 'Kotak Mahindra Bank', sector: 'Banking' },
  { symbol: 'INDUSINDBK.NS', name: 'IndusInd Bank', sector: 'Banking' },
  { symbol: 'BANKBARODA.NS', name: 'Bank of Baroda', sector: 'Banking' },
  { symbol: 'PNB.NS', name: 'Punjab National Bank', sector: 'Banking' },
  { symbol: 'FEDERALBNK.NS', name: 'Federal Bank', sector: 'Banking' },
  { symbol: 'IDFCFIRSTB.NS', name: 'IDFC First Bank', sector: 'Banking' },
  { symbol: 'BAJFINANCE.NS', name: 'Bajaj Finance', sector: 'Finance' },
  { symbol: 'BAJAJFINSV.NS', name: 'Bajaj Finserv', sector: 'Finance' },
  { symbol: 'SBILIFE.NS', name: 'SBI Life Insurance', sector: 'Finance' },
  { symbol: 'HDFCLIFE.NS', name: 'HDFC Life Insurance', sector: 'Finance' },
  { symbol: 'ICICIGI.NS', name: 'ICICI Lombard', sector: 'Finance' },
  { symbol: 'CHOLAFIN.NS', name: 'Cholamandalam Finance', sector: 'Finance' },
  { symbol: 'MUTHOOTFIN.NS', name: 'Muthoot Finance', sector: 'Finance' },
  // Energy & Oil
  { symbol: 'RELIANCE.NS', name: 'Reliance Industries', sector: 'Energy' },
  { symbol: 'ONGC.NS', name: 'ONGC', sector: 'Energy' },
  { symbol: 'BPCL.NS', name: 'Bharat Petroleum', sector: 'Energy' },
  { symbol: 'IOCL.NS', name: 'Indian Oil Corporation', sector: 'Energy' },
  { symbol: 'NTPC.NS', name: 'NTPC Limited', sector: 'Energy' },
  { symbol: 'POWERGRID.NS', name: 'Power Grid Corp', sector: 'Energy' },
  { symbol: 'ADANIPOWER.NS', name: 'Adani Power', sector: 'Energy' },
  { symbol: 'TATAPOWER.NS', name: 'Tata Power', sector: 'Energy' },
  { symbol: 'GAIL.NS', name: 'GAIL India', sector: 'Energy' },
  { symbol: 'PETRONET.NS', name: 'Petronet LNG', sector: 'Energy' },
  // Auto
  { symbol: 'MARUTI.NS', name: 'Maruti Suzuki', sector: 'Auto' },
  { symbol: 'TATAMOTORS.NS', name: 'Tata Motors', sector: 'Auto' },
  { symbol: 'M&M.NS', name: 'Mahindra & Mahindra', sector: 'Auto' },
  { symbol: 'BAJAJ-AUTO.NS', name: 'Bajaj Auto', sector: 'Auto' },
  { symbol: 'HEROMOTOCO.NS', name: 'Hero MotoCorp', sector: 'Auto' },
  { symbol: 'EICHERMOT.NS', name: 'Eicher Motors', sector: 'Auto' },
  { symbol: 'ASHOKLEY.NS', name: 'Ashok Leyland', sector: 'Auto' },
  { symbol: 'MRF.NS', name: 'MRF', sector: 'Auto' },
  { symbol: 'APOLLOTYRE.NS', name: 'Apollo Tyres', sector: 'Auto' },
  // Pharma & Healthcare
  { symbol: 'SUNPHARMA.NS', name: 'Sun Pharmaceutical', sector: 'Pharma' },
  { symbol: 'DRREDDY.NS', name: "Dr. Reddy's Labs", sector: 'Pharma' },
  { symbol: 'CIPLA.NS', name: 'Cipla', sector: 'Pharma' },
  { symbol: 'DIVISLAB.NS', name: "Divi's Laboratories", sector: 'Pharma' },
  { symbol: 'BIOCON.NS', name: 'Biocon', sector: 'Pharma' },
  { symbol: 'AUROPHARMA.NS', name: 'Aurobindo Pharma', sector: 'Pharma' },
  { symbol: 'LUPIN.NS', name: 'Lupin', sector: 'Pharma' },
  { symbol: 'ABBOTINDIA.NS', name: 'Abbott India', sector: 'Pharma' },
  { symbol: 'APOLLOHOSP.NS', name: 'Apollo Hospitals', sector: 'Healthcare' },
  { symbol: 'MAXHEALTH.NS', name: 'Max Healthcare', sector: 'Healthcare' },
  // FMCG & Consumer
  { symbol: 'HINDUNILVR.NS', name: 'Hindustan Unilever', sector: 'FMCG' },
  { symbol: 'ITC.NS', name: 'ITC Limited', sector: 'FMCG' },
  { symbol: 'NESTLEIND.NS', name: 'Nestlé India', sector: 'FMCG' },
  { symbol: 'BRITANNIA.NS', name: 'Britannia Industries', sector: 'FMCG' },
  { symbol: 'DABUR.NS', name: 'Dabur India', sector: 'FMCG' },
  { symbol: 'GODREJCP.NS', name: 'Godrej Consumer Products', sector: 'FMCG' },
  { symbol: 'MARICO.NS', name: 'Marico', sector: 'FMCG' },
  { symbol: 'COLPAL.NS', name: 'Colgate-Palmolive', sector: 'FMCG' },
  { symbol: 'EMAMILTD.NS', name: 'Emami', sector: 'FMCG' },
  // Consumer & Retail
  { symbol: 'TITAN.NS', name: 'Titan Company', sector: 'Consumer' },
  { symbol: 'TRENT.NS', name: 'Trent (Westside)', sector: 'Retail' },
  { symbol: 'DMART.NS', name: 'Avenue Supermarts', sector: 'Retail' },
  { symbol: 'ASIANPAINT.NS', name: 'Asian Paints', sector: 'Consumer' },
  { symbol: 'PIDILITIND.NS', name: 'Pidilite Industries', sector: 'Consumer' },
  { symbol: 'HAVELLS.NS', name: 'Havells India', sector: 'Consumer' },
  { symbol: 'VOLTAS.NS', name: 'Voltas', sector: 'Consumer' },
  { symbol: 'WHIRLPOOL.NS', name: 'Whirlpool India', sector: 'Consumer' },
  // Infrastructure & Cement
  { symbol: 'LT.NS', name: 'Larsen & Toubro', sector: 'Infrastructure' },
  { symbol: 'ULTRACEMCO.NS', name: 'UltraTech Cement', sector: 'Cement' },
  { symbol: 'SHREECEM.NS', name: 'Shree Cement', sector: 'Cement' },
  { symbol: 'ACC.NS', name: 'ACC Limited', sector: 'Cement' },
  { symbol: 'AMBUJACEM.NS', name: 'Ambuja Cements', sector: 'Cement' },
  { symbol: 'DLF.NS', name: 'DLF Limited', sector: 'Real Estate' },
  { symbol: 'GODREJPROP.NS', name: 'Godrej Properties', sector: 'Real Estate' },
  { symbol: 'OBEROIRLTY.NS', name: 'Oberoi Realty', sector: 'Real Estate' },
  { symbol: 'PRESTIGE.NS', name: 'Prestige Estates', sector: 'Real Estate' },
  // Metals & Mining
  { symbol: 'TATASTEEL.NS', name: 'Tata Steel', sector: 'Metals' },
  { symbol: 'JSWSTEEL.NS', name: 'JSW Steel', sector: 'Metals' },
  { symbol: 'HINDALCO.NS', name: 'Hindalco Industries', sector: 'Metals' },
  { symbol: 'VEDL.NS', name: 'Vedanta', sector: 'Metals' },
  { symbol: 'COALINDIA.NS', name: 'Coal India', sector: 'Mining' },
  { symbol: 'SAIL.NS', name: 'SAIL', sector: 'Metals' },
  { symbol: 'NMDC.NS', name: 'NMDC', sector: 'Mining' },
  // Telecom
  { symbol: 'BHARTIARTL.NS', name: 'Bharti Airtel', sector: 'Telecom' },
  { symbol: 'IDEA.NS', name: 'Vodafone Idea', sector: 'Telecom' },
  // Aviation & Logistics
  { symbol: 'INDIGO.NS', name: 'IndiGo', sector: 'Aviation' },
  { symbol: 'IRCTC.NS', name: 'IRCTC', sector: 'Travel' },
  { symbol: 'CONCOR.NS', name: 'Container Corp of India', sector: 'Logistics' },
  // Others
  { symbol: 'ADANIENT.NS', name: 'Adani Enterprises', sector: 'Conglomerate' },
  { symbol: 'ADANIPORTS.NS', name: 'Adani Ports', sector: 'Infrastructure' },
  { symbol: 'ZOMATO.NS', name: 'Zomato', sector: 'Tech' },
  { symbol: 'PAYTM.NS', name: 'Paytm (One97)', sector: 'Fintech' },
  { symbol: 'NYKAA.NS', name: 'Nykaa (FSN E-Commerce)', sector: 'Tech' },
  { symbol: 'POLICYBZR.NS', name: 'PB Fintech', sector: 'Fintech' },
  { symbol: 'DELHIVERY.NS', name: 'Delhivery', sector: 'Logistics' },
  { symbol: 'DIXON.NS', name: 'Dixon Technologies', sector: 'Electronics' },
  { symbol: 'KALYANKJIL.NS', name: 'Kalyan Jewellers', sector: 'Retail' },
];


// --- Technical Analysis ---

function calculateSMA(prices: number[], period: number): number[] {
  const sma: number[] = [];
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) { sma.push(NaN); continue; }
    const slice = prices.slice(i - period + 1, i + 1);
    sma.push(slice.reduce((a, b) => a + b, 0) / period);
  }
  return sma;
}

function calculateEMA(prices: number[], period: number): number[] {
  const ema: number[] = [];
  const multiplier = 2 / (period + 1);
  let sum = 0;
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) { sum += prices[i]; ema.push(NaN); continue; }
    if (i === period - 1) { sum += prices[i]; ema.push(sum / period); continue; }
    ema.push((prices[i] - ema[i - 1]) * multiplier + ema[i - 1]);
  }
  return ema;
}

function calculateRSI(prices: number[], period = 14): number {
  if (prices.length < period + 1) return 50;
  let gains = 0, losses = 0;
  for (let i = prices.length - period; i < prices.length; i++) {
    const change = prices[i] - prices[i - 1];
    if (change > 0) gains += change; else losses += Math.abs(change);
  }
  const avgGain = gains / period;
  const avgLoss = losses / period;
  if (avgLoss === 0) return 100;
  return 100 - (100 / (1 + avgGain / avgLoss));
}

function calculateMACD(prices: number[]): number {
  const ema12 = calculateEMA(prices, 12);
  const ema26 = calculateEMA(prices, 26);
  const macdLine: number[] = [];
  for (let i = 0; i < prices.length; i++) {
    if (isNaN(ema12[i]) || isNaN(ema26[i])) { macdLine.push(NaN); continue; }
    macdLine.push(ema12[i] - ema26[i]);
  }
  const validMacd = macdLine.filter(v => !isNaN(v));
  if (validMacd.length < 9) return 0;
  const signalLine = calculateEMA(validMacd, 9);
  const lastMacd = validMacd[validMacd.length - 1];
  const lastSignal = signalLine[signalLine.length - 1];
  return lastMacd - (isNaN(lastSignal) ? 0 : lastSignal);
}

function calculateVolatility(prices: number[], period = 20): number {
  if (prices.length < period) return 0;
  const recent = prices.slice(-period);
  const mean = recent.reduce((a, b) => a + b, 0) / recent.length;
  const variance = recent.reduce((sum, p) => sum + Math.pow(p - mean, 2), 0) / recent.length;
  return Math.sqrt(variance) / mean; // normalized volatility
}

function linearRegression(prices: number[]): { slope: number; r2: number } {
  const n = prices.length;
  if (n < 2) return { slope: 0, r2: 0 };
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i; sumY += prices[i]; sumXY += i * prices[i]; sumXX += i * i;
  }
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  const meanY = sumY / n;
  const ssRes = prices.reduce((sum, y, i) => sum + Math.pow(y - (intercept + slope * i), 2), 0);
  const ssTot = prices.reduce((sum, y) => sum + Math.pow(y - meanY, 2), 0);
  const r2 = ssTot === 0 ? 0 : 1 - ssRes / ssTot;
  return { slope, r2 };
}

function scoreStock(prices: number[], currentPrice: number): {
  score: number;
  confidence: number;
  prediction: 'Bullish' | 'Bearish' | 'Neutral';
  volatility: number;
  dailyReturn: number;
} {
  if (prices.length < 20) {
    return { score: 0, confidence: 40, prediction: 'Neutral', volatility: 0, dailyReturn: 0 };
  }

  const sma20 = calculateSMA(prices, 20);
  const sma50 = calculateSMA(prices, Math.min(50, Math.floor(prices.length * 0.8)));
  const rsi = calculateRSI(prices, 14);
  const macdHistogram = calculateMACD(prices);
  const volatility = calculateVolatility(prices, 20);
  const regression = linearRegression(prices.slice(-30));

  let totalScore = 0;
  let indicators = 0;

  const lastSma20 = sma20[sma20.length - 1];
  const lastSma50 = sma50[sma50.length - 1];

  // Price vs SMA20
  if (!isNaN(lastSma20)) {
    totalScore += Math.max(-1, Math.min(1, ((currentPrice - lastSma20) / lastSma20) * 20));
    indicators++;
  }
  // Golden/death cross
  if (!isNaN(lastSma20) && !isNaN(lastSma50)) {
    totalScore += Math.max(-1, Math.min(1, ((lastSma20 - lastSma50) / lastSma50) * 15));
    indicators++;
  }
  // RSI
  if (rsi > 70) totalScore -= 0.5;
  else if (rsi > 55) totalScore += 0.4;
  else if (rsi > 45) totalScore += 0.1;
  else if (rsi > 30) totalScore -= 0.3;
  else totalScore -= 0.5;
  indicators++;

  // MACD
  if (macdHistogram !== 0) {
    totalScore += Math.max(-1, Math.min(1, macdHistogram / (currentPrice * 0.01)));
    indicators++;
  }

  // Momentum (recent 5 vs older)
  const recentAvg = prices.slice(-5).reduce((a, b) => a + b, 0) / 5;
  const olderSlice = prices.slice(-20, -5);
  if (olderSlice.length > 0) {
    const olderAvg = olderSlice.reduce((a, b) => a + b, 0) / olderSlice.length;
    if (olderAvg > 0) {
      totalScore += Math.max(-1, Math.min(1, ((recentAvg - olderAvg) / olderAvg) * 25));
      indicators++;
    }
  }

  // Regression slope
  totalScore += Math.max(-1, Math.min(1, (regression.slope / currentPrice) * 500));
  indicators++;

  const avgScore = indicators > 0 ? totalScore / indicators : 0;
  const prediction = avgScore > 0.15 ? 'Bullish' : avgScore < -0.15 ? 'Bearish' : 'Neutral';
  const rawConfidence = Math.abs(avgScore) * 100;
  const confidence = Math.min(95, Math.max(35, Math.round(rawConfidence + regression.r2 * 15 + 30)));

  // Daily return from slope (normalized)
  const dailyReturn = (regression.slope / currentPrice) * 100;

  return { score: avgScore, confidence, prediction, volatility, dailyReturn };
}

// Project expected return over a timeline in trading days
function projectReturn(dailyReturn: number, timelineKey: string): number {
  const tradingDaysMap: Record<string, number> = {
    '1M': 22, '3M': 66, '6M': 132, '1Y': 252, '3Y': 756, '5Y': 1260
  };
  const days = tradingDaysMap[timelineKey] || 252;
  return dailyReturn * days;
}

// Volatility fits by risk appetite
function volatilityFits(volatility: number, risk: string): boolean {
  if (risk === 'low') return volatility < 0.025;
  if (risk === 'medium') return volatility < 0.05;
  return true; // high risk accepts all
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const amount = parseFloat(searchParams.get('amount') || '50000');
  const timeline = searchParams.get('timeline') || '1Y';
  const risk = (searchParams.get('risk') || 'medium').toLowerCase();

  try {
    // Fetch 3-month data for all candidates in parallel
    const results = await Promise.allSettled(
      CANDIDATE_STOCKS.map(async (stock) => {
        try {
          const res = await fetch(
            `https://query1.finance.yahoo.com/v8/finance/chart/${stock.symbol}?interval=1d&range=3mo`,
            { headers: YAHOO_HEADERS }
          );
          if (!res.ok) return null;
          const data = await res.json();
          if (!data.chart?.result?.[0]) return null;

          const result = data.chart.result[0];
          const closePrices: number[] = (result.indicators.quote[0].close || []).filter((p: any) => p !== null && p !== undefined);
          const currentPrice: number = result.meta.regularMarketPrice;
          const previousClose: number = result.meta.chartPreviousClose;
          const changePercent = previousClose > 0 ? ((currentPrice - previousClose) / previousClose) * 100 : 0;

          if (closePrices.length < 20) return null;

          const analysis = scoreStock(closePrices, currentPrice);
          const estimatedReturn = projectReturn(analysis.dailyReturn, timeline);
          const unitsToBuy = Math.floor(amount / currentPrice);

          return {
            symbol: stock.symbol,
            name: stock.name,
            sector: stock.sector,
            currentPrice,
            changePercent,
            prediction: analysis.prediction,
            confidence: analysis.confidence,
            score: analysis.score,
            volatility: analysis.volatility,
            estimatedReturn,
            unitsToBuy,
            estimatedValue: analysis.dailyReturn > 0
              ? unitsToBuy * currentPrice * (1 + estimatedReturn / 100)
              : unitsToBuy * currentPrice,
            fitsRisk: volatilityFits(analysis.volatility, risk),
          };
        } catch {
          return null;
        }
      })
    );

    // Only keep successful, non-null results
    const allStocks = results
      .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled' && r.value !== null)
      .map(r => r.value)
      .filter(s => s.fitsRisk);

    // Sort: Bullish first, then by score descending
    allStocks.sort((a, b) => {
      if (a.prediction === 'Bullish' && b.prediction !== 'Bullish') return -1;
      if (b.prediction === 'Bullish' && a.prediction !== 'Bullish') return 1;
      return b.score - a.score;
    });

    const top20 = allStocks.slice(0, 20);

    return NextResponse.json({ recommendations: top20, timeline, risk, amount });
  } catch (error: any) {
    console.error('Recommend error:', error);
    return NextResponse.json({ recommendations: [], error: error.message }, { status: 500 });
  }
}
