import { NextResponse } from 'next/server';

const YAHOO_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
};

// --- Technical Analysis Functions ---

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
    // Start with SMA for the first value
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

function calculateRSI(prices: number[], period: number = 14): number {
    if (prices.length < period + 1) return 50; // neutral default

    let gains = 0, losses = 0;

    for (let i = prices.length - period; i < prices.length; i++) {
        const change = prices[i] - prices[i - 1];
        if (change > 0) gains += change;
        else losses += Math.abs(change);
    }

    const avgGain = gains / period;
    const avgLoss = losses / period;

    if (avgLoss === 0) return 100;
    const rs = avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
}

function calculateMACD(prices: number[]): { macd: number; signal: number; histogram: number } {
    const ema12 = calculateEMA(prices, 12);
    const ema26 = calculateEMA(prices, 26);

    // MACD line = EMA12 - EMA26
    const macdLine: number[] = [];
    for (let i = 0; i < prices.length; i++) {
        if (isNaN(ema12[i]) || isNaN(ema26[i])) {
            macdLine.push(NaN);
        } else {
            macdLine.push(ema12[i] - ema26[i]);
        }
    }

    // Signal line = 9-period EMA of MACD
    const validMacd = macdLine.filter(v => !isNaN(v));
    if (validMacd.length < 9) {
        return { macd: 0, signal: 0, histogram: 0 };
    }

    const signalLine = calculateEMA(validMacd, 9);
    const lastMacd = validMacd[validMacd.length - 1];
    const lastSignal = signalLine[signalLine.length - 1];

    return {
        macd: lastMacd,
        signal: isNaN(lastSignal) ? 0 : lastSignal,
        histogram: lastMacd - (isNaN(lastSignal) ? 0 : lastSignal)
    };
}

function calculateVolatility(prices: number[], period: number = 20): number {
    if (prices.length < period) return 0;
    const recent = prices.slice(-period);
    const mean = recent.reduce((a, b) => a + b, 0) / recent.length;
    const variance = recent.reduce((sum, p) => sum + Math.pow(p - mean, 2), 0) / recent.length;
    return Math.sqrt(variance);
}

function linearRegression(prices: number[]): { slope: number; intercept: number; r2: number } {
    const n = prices.length;
    if (n < 2) return { slope: 0, intercept: prices[0] || 0, r2: 0 };

    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0, sumYY = 0;
    for (let i = 0; i < n; i++) {
        sumX += i;
        sumY += prices[i];
        sumXY += i * prices[i];
        sumXX += i * i;
        sumYY += prices[i] * prices[i];
    }

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // R-squared
    const meanY = sumY / n;
    const ssRes = prices.reduce((sum, y, i) => sum + Math.pow(y - (intercept + slope * i), 2), 0);
    const ssTot = prices.reduce((sum, y) => sum + Math.pow(y - meanY, 2), 0);
    const r2 = ssTot === 0 ? 0 : 1 - (ssRes / ssTot);

    return { slope, intercept, r2 };
}

// --- Main Prediction Logic ---

function generatePrediction(prices: number[], currentPrice: number) {
    if (prices.length < 30) {
        return {
            prediction: 'Neutral' as const,
            confidence: 50,
            forecastPrices: [] as number[],
            forecastUpper: [] as number[],
            forecastLower: [] as number[],
        };
    }

    // Calculate indicators
    const sma20 = calculateSMA(prices, 20);
    const sma50 = calculateSMA(prices, Math.min(50, Math.floor(prices.length * 0.6)));
    const rsi = calculateRSI(prices, 14);
    const macd = calculateMACD(prices);
    const volatility = calculateVolatility(prices, 20);
    const regression = linearRegression(prices.slice(-30));

    const lastSma20 = sma20[sma20.length - 1];
    const lastSma50 = sma50[sma50.length - 1];

    // --- Score each indicator (-1 to +1) ---
    let totalScore = 0;
    let indicators = 0;

    // 1. Price vs SMA20 (short-term trend)
    if (!isNaN(lastSma20)) {
        const pctAboveSma20 = (currentPrice - lastSma20) / lastSma20;
        totalScore += Math.max(-1, Math.min(1, pctAboveSma20 * 20)); // scale
        indicators++;
    }

    // 2. SMA20 vs SMA50 (golden/death cross)
    if (!isNaN(lastSma20) && !isNaN(lastSma50)) {
        const smaDiff = (lastSma20 - lastSma50) / lastSma50;
        totalScore += Math.max(-1, Math.min(1, smaDiff * 15));
        indicators++;
    }

    // 3. RSI
    if (rsi > 70) totalScore += -0.6; // overbought → bearish signal
    else if (rsi > 60) totalScore += 0.3;
    else if (rsi > 40) totalScore += 0.1; // neutral
    else if (rsi > 30) totalScore += -0.3;
    else totalScore += -0.6; // oversold → could bounce but momentum is down
    indicators++;

    // 4. MACD histogram
    if (macd.histogram !== 0) {
        const macdSignal = Math.max(-1, Math.min(1, macd.histogram / (currentPrice * 0.01)));
        totalScore += macdSignal;
        indicators++;
    }

    // 5. Price momentum (last 5 vs last 20 average)
    const recentAvg = prices.slice(-5).reduce((a, b) => a + b, 0) / 5;
    const olderAvg = prices.slice(-20, -5).reduce((a, b) => a + b, 0) / Math.min(15, prices.slice(-20, -5).length || 1);
    if (olderAvg > 0) {
        const momentum = (recentAvg - olderAvg) / olderAvg;
        totalScore += Math.max(-1, Math.min(1, momentum * 25));
        indicators++;
    }

    // 6. Linear regression slope direction
    const slopeNorm = regression.slope / currentPrice; // normalize
    totalScore += Math.max(-1, Math.min(1, slopeNorm * 500));
    indicators++;

    // Average score
    const avgScore = indicators > 0 ? totalScore / indicators : 0;

    // Determine prediction
    let prediction: 'Bullish' | 'Bearish' | 'Neutral';
    if (avgScore > 0.15) prediction = 'Bullish';
    else if (avgScore < -0.15) prediction = 'Bearish';
    else prediction = 'Neutral';

    // Confidence: based on agreement strength and R² of regression
    const rawConfidence = Math.abs(avgScore) * 100;
    const r2Boost = regression.r2 * 15; // strong trend = more confidence
    const confidence = Math.min(95, Math.max(35, Math.round(rawConfidence + r2Boost + 30)));

    // --- Generate forecast prices using regression ---
    const forecastSteps = 10;
    const lastPrice = currentPrice;
    const dailyVol = volatility / Math.sqrt(prices.length > 50 ? 20 : 5);

    const forecastPrices: number[] = [];
    const forecastUpper: number[] = [];
    const forecastLower: number[] = [];

    for (let i = 1; i <= forecastSteps; i++) {
        // Project using regression slope
        const projected = lastPrice + regression.slope * i;
        const spread = dailyVol * Math.sqrt(i) * 1.5; // Cone widens with sqrt of time

        forecastPrices.push(Number(projected.toFixed(2)));
        forecastUpper.push(Number((projected + spread).toFixed(2)));
        forecastLower.push(Number((projected - spread).toFixed(2)));
    }

    return {
        prediction,
        confidence,
        forecastPrices,
        forecastUpper,
        forecastLower,
        // Debug info (optional)
        indicators: {
            rsi: Number(rsi.toFixed(1)),
            macdHistogram: Number(macd.histogram.toFixed(4)),
            sma20: lastSma20 ? Number(lastSma20.toFixed(2)) : null,
            sma50: lastSma50 ? Number(lastSma50.toFixed(2)) : null,
            volatility: Number(volatility.toFixed(2)),
            regressionSlope: Number(regression.slope.toFixed(4)),
            regressionR2: Number(regression.r2.toFixed(3)),
            avgScore: Number(avgScore.toFixed(3)),
        }
    };
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const symbol = searchParams.get('symbol') || 'RELIANCE.NS';

    try {
        // Fetch 3 months of daily data for robust analysis
        const response = await fetch(
            `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=3mo`,
            { headers: YAHOO_HEADERS }
        );

        if (!response.ok) {
            throw new Error(`Yahoo Finance API responded with status: ${response.status}`);
        }

        const data = await response.json();

        if (!data.chart?.result?.[0]) {
            throw new Error('Invalid data from Yahoo Finance');
        }

        const result = data.chart.result[0];
        const closePrices = (result.indicators.quote[0].close || []).filter((p: any) => p !== null);
        const currentPrice = result.meta.regularMarketPrice;

        if (closePrices.length < 10) {
            return NextResponse.json({
                symbol,
                prediction: 'Neutral',
                confidence: 50,
                forecastPrices: [],
                forecastUpper: [],
                forecastLower: [],
                indicators: {}
            });
        }

        const analysis = generatePrediction(closePrices, currentPrice);

        return NextResponse.json({
            symbol,
            ...analysis
        });

    } catch (error: any) {
        console.error('Prediction error:', error);
        return NextResponse.json({
            symbol,
            prediction: 'Neutral',
            confidence: 50,
            forecastPrices: [],
            forecastUpper: [],
            forecastLower: [],
            error: error.message
        });
    }
}
