import { NextResponse } from 'next/server';

const YAHOO_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
};

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const symbol = searchParams.get('symbol') || 'RELIANCE.NS';

    try {
        // Use Yahoo Finance search endpoint to get news
        const query = symbol.replace('.NS', '').replace('.BO', '');
        const response = await fetch(
            `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=0&newsCount=8&enableFuzzyQuery=false`,
            { headers: YAHOO_HEADERS }
        );

        if (!response.ok) {
            throw new Error(`Yahoo API error: ${response.status}`);
        }

        const data = await response.json();
        const news = (data.news || []).map((item: any) => ({
            title: item.title,
            publisher: item.publisher,
            link: item.link,
            publishedAt: item.providerPublishTime
                ? new Date(item.providerPublishTime * 1000).toISOString()
                : null,
            thumbnail: item.thumbnail?.resolutions?.[0]?.url || null,
        }));

        return NextResponse.json({ news });

    } catch (error: any) {
        console.error('News fetch error:', error);
        return NextResponse.json({ news: [], error: error.message }, { status: 500 });
    }
}
