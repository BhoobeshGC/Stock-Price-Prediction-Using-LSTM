import { NextResponse } from 'next/server';

const YAHOO_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get('symbol') || 'RELIANCE.NS';
  const range = searchParams.get('range') || '1d';

  let interval = '5m';
  if (range === '1d') interval = '5m';
  else if (range === '5d') interval = '15m';
  else if (range === '1mo') interval = '1d';
  else if (range === '3mo') interval = '1d';
  else if (range === '1y') interval = '1wk';

  try {
    const response = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=${interval}&range=${range}`,
      { headers: YAHOO_HEADERS }
    );

    if (!response.ok) {
      throw new Error(`Yahoo Finance API responded with status: ${response.status}`);
    }

    const data = await response.json();

    if (!data.chart || !data.chart.result || data.chart.result.length === 0) {
      throw new Error('Invalid data format from Yahoo Finance');
    }

    const result = data.chart.result[0];
    const timestamps = result.timestamp || [];
    const quote = result.indicators.quote[0];
    const closePrices = quote.close || [];
    const volumes = quote.volume || [];
    const highs = quote.high || [];
    const lows = quote.low || [];
    const opens = quote.open || [];
    const meta = result.meta;

    const chartData = [];

    for (let i = 0; i < timestamps.length; i++) {
      if (closePrices[i] !== null) {
        const date = new Date(timestamps[i] * 1000);
        let timeString = '';

        if (range === '1d' || range === '5d') {
          timeString = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
          if (range === '5d') {
            timeString = `${date.getDate()}/${date.getMonth() + 1} ${timeString}`;
          }
        } else {
          timeString = `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear().toString().slice(2)}`;
        }

        chartData.push({
          time: timeString,
          price: Number(closePrices[i].toFixed(2)),
          volume: volumes[i] || 0,
          high: highs[i] ? Number(highs[i].toFixed(2)) : null,
          low: lows[i] ? Number(lows[i].toFixed(2)) : null,
          open: opens[i] ? Number(opens[i].toFixed(2)) : null,
          timestamp: timestamps[i]
        });
      }
    }

    // Calculate SMA 20 and EMA 20 for technical overlay
    const prices = chartData.map(d => d.price);
    const sma20 = calculateSMA(prices, 20);
    const ema20 = calculateEMA(prices, 20);

    // Attach to chart data
    for (let i = 0; i < chartData.length; i++) {
      (chartData[i] as any).sma20 = isNaN(sma20[i]) ? null : Number(sma20[i].toFixed(2));
      (chartData[i] as any).ema20 = isNaN(ema20[i]) ? null : Number(ema20[i].toFixed(2));
    }

    // Stock details from meta
    const dayHigh = chartData.reduce((max, d) => (d.high && d.high > max ? d.high : max), 0);
    const dayLow = chartData.reduce((min, d) => (d.low && (min === 0 || d.low < min) ? d.low : min), 0);
    const totalVolume = chartData.reduce((sum, d) => sum + (d.volume || 0), 0);

    return NextResponse.json({
      symbol: meta.symbol,
      price: meta.regularMarketPrice,
      previousClose: meta.chartPreviousClose,
      change: meta.regularMarketPrice - meta.chartPreviousClose,
      changePercent: ((meta.regularMarketPrice - meta.chartPreviousClose) / meta.chartPreviousClose) * 100,
      chartData,
      details: {
        dayHigh,
        dayLow,
        volume: totalVolume,
        previousClose: meta.chartPreviousClose,
        fiftyTwoWeekHigh: meta.fiftyTwoWeekHigh || null,
        fiftyTwoWeekLow: meta.fiftyTwoWeekLow || null,
        currency: meta.currency || 'INR',
        exchangeName: meta.exchangeName || '',
        instrumentType: meta.instrumentType || 'EQUITY',
      }
    });

  } catch (error: any) {
    console.error('Error fetching market data:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch data' }, { status: 500 });
  }
}

function calculateSMA(prices: number[], period: number): number[] {
  const sma: number[] = [];
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) {
      sma.push(NaN);
    } else {
      const slice = prices.slice(i - period + 1, i + 1);
      sma.push(slice.reduce((a, b) => a + b, 0) / period);
    }
  }
  return sma;
}

function calculateEMA(prices: number[], period: number): number[] {
  const ema: number[] = [];
  const multiplier = 2 / (period + 1);
  let sum = 0;
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) {
      sum += prices[i];
      ema.push(NaN);
    } else if (i === period - 1) {
      sum += prices[i];
      ema.push(sum / period);
    } else {
      ema.push((prices[i] - ema[i - 1]) * multiplier + ema[i - 1]);
    }
  }
  return ema;
}
