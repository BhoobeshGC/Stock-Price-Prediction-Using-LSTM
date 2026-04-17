import { NextResponse } from 'next/server';

const YAHOO_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
};

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const symbols = searchParams.get('symbols');

    if (!symbols) {
        return NextResponse.json({ quotes: [] });
    }

    try {
        const symbolList = symbols.split(',');

        // Fetch quotes for all symbols in parallel
        const results = await Promise.all(
            symbolList.map(async (symbol) => {
                try {
                    const res = await fetch(
                        `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=1d`,
                        { headers: YAHOO_HEADERS }
                    );
                    if (!res.ok) return null;
                    const data = await res.json();
                    const meta = data.chart?.result?.[0]?.meta;
                    if (!meta) return null;
                    return {
                        symbol: meta.symbol,
                        price: meta.regularMarketPrice,
                        previousClose: meta.chartPreviousClose,
                        changePercent: ((meta.regularMarketPrice - meta.chartPreviousClose) / meta.chartPreviousClose) * 100,
                    };
                } catch {
                    return null;
                }
            })
        );

        return NextResponse.json({
            quotes: results.filter(Boolean)
        });

    } catch (error: any) {
        console.error('Batch quote error:', error);
        return NextResponse.json({ quotes: [], error: error.message }, { status: 500 });
    }
}
