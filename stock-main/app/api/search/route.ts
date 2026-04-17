import { NextResponse } from 'next/server';

const YAHOO_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
};

const INDIAN_EXCHANGES = new Set(['NSI', 'BSE', 'BOM', 'NSE']);

// List of major Indian stocks for local fallback search
const MAJOR_INDIAN_STOCKS = [
  { symbol: 'RELIANCE.NS', name: 'Reliance Industries' },
  { symbol: 'TCS.NS', name: 'Tata Consultancy Services' },
  { symbol: 'HDFCBANK.NS', name: 'HDFC Bank' },
  { symbol: 'INFY.NS', name: 'Infosys' },
  { symbol: 'ICICIBANK.NS', name: 'ICICI Bank' },
  { symbol: 'SBIN.NS', name: 'State Bank of India' },
  { symbol: 'BHARTIARTL.NS', name: 'Bharti Airtel' },
  { symbol: 'HINDUNILVR.NS', name: 'Hindustan Unilever' },
  { symbol: 'BAJAJFINSV.NS', name: 'Bajaj Finserv' },
  { symbol: 'MARUTI.NS', name: 'Maruti Suzuki' },
  { symbol: 'HCLTECH.NS', name: 'HCL Technologies' },
  { symbol: 'WIPRO.NS', name: 'Wipro' },
  { symbol: 'TECHM.NS', name: 'Tech Mahindra' },
  { symbol: 'SUNPHARMA.NS', name: 'Sun Pharmaceutical' },
  { symbol: 'AXISBANK.NS', name: 'Axis Bank' },
  { symbol: 'KOTAKBANK.NS', name: 'Kotak Mahindra Bank' },
  { symbol: 'INDIGO.NS', name: 'IndiGo' },
  { symbol: 'LTIMINDTREE.NS', name: 'LTIMindtree' },
  { symbol: 'POWERGRID.NS', name: 'Power Grid Corporation' },
  { symbol: 'GAIL.NS', name: 'GAIL (India)' },
  { symbol: 'NTPC.NS', name: 'NTPC Limited' },
  { symbol: 'SBILIFE.NS', name: 'SBI Life Insurance' },
  { symbol: 'HDFCLIFE.NS', name: 'HDFC Life Insurance' },
  { symbol: 'BAJAJFINSV.NS', name: 'Bajaj Finance' },
  { symbol: 'DMART.NS', name: 'Avenue Supermarts' },
  { symbol: 'NESTLEIND.NS', name: 'Nestlé India' },
  { symbol: 'TITAN.NS', name: 'Titan Company' },
  { symbol: 'ULTRACEMCO.NS', name: 'UltraTech Cement' },
  { symbol: 'BPCL.NS', name: 'Bharat Petroleum' },
  { symbol: 'IOCL.NS', name: 'Indian Oil Corporation' },
  { symbol: 'ITC.NS', name: 'ITC Limited' },
  { symbol: 'JSWSTEEL.NS', name: 'JSW Steel' },
  { symbol: 'TATASTEEL.NS', name: 'Tata Steel' },
  { symbol: 'LT.NS', name: 'Larsen & Toubro' },
  { symbol: 'CIPLA.NS', name: 'Cipla' },
  { symbol: 'ASIANPAINT.NS', name: 'Asian Paints' },
  { symbol: 'UNIONBANK.NS', name: 'Union Bank of India' },
  { symbol: 'BANKINDIA.NS', name: 'Bank of India' },
  { symbol: 'SOUTHBANK.NS', name: 'South Indian Bank' },
];

function isIndianStock(quote: any): boolean {
  if (!quote.symbol) return false;
  const exchange = (quote.exchange || '').toUpperCase();
  return (
    INDIAN_EXCHANGES.has(exchange) ||
    quote.symbol.endsWith('.NS') ||
    quote.symbol.endsWith('.BO')
  );
}

async function searchYahoo(query: string): Promise<any[]> {
  try {
    const response = await fetch(
      `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=50&newsCount=0&enableFuzzyQuery=true`,
      { headers: YAHOO_HEADERS }
    );
    if (!response.ok) return [];
    const data = await response.json();
    if (!data.quotes || !Array.isArray(data.quotes)) return [];
    return data.quotes;
  } catch {
    return [];
  }
}

function looksLikeSymbol(query: string): boolean {
  return !query.includes(' ') && query.length <= 12;
}

// Local fallback search for short queries
function localStockSearch(query: string): any[] {
  const q = query.toUpperCase();
  return MAJOR_INDIAN_STOCKS
    .filter(stock => 
      stock.symbol.includes(q) || 
      stock.name.toUpperCase().includes(q)
    )
    .map(stock => ({
      symbol: stock.symbol,
      shortname: stock.name,
      exchange: stock.symbol.endsWith('.NS') ? 'NSE' : 'BSE',
      typeDisp: 'Equity',
    }));
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');

  if (!query) {
    return NextResponse.json({ results: [] });
  }

  try {
    // For very short queries (2-3 chars), try local search first
    if (query.trim().length <= 3) {
      const localResults = localStockSearch(query);
      if (localResults.length > 0) {
        return NextResponse.json({ results: localResults });
      }
    }

    // Build search queries with better coverage
    const searches: Promise<any[]>[] = [searchYahoo(query)];

    if (looksLikeSymbol(query)) {
      searches.push(searchYahoo(`${query}.NS`));
      searches.push(searchYahoo(`${query}.BO`));
      // Also try treating it as beginning of company name
      searches.push(searchYahoo(`${query} india`));
    } else {
      searches.push(searchYahoo(`${query} NSE`));
      searches.push(searchYahoo(`${query} BSE`));
    }

    const results = await Promise.all(searches);
    const allQuotes = results.flat();
    const seen = new Set<string>();

    // Only return NSE and BSE stocks
    const stocks = allQuotes
      .filter(quote => {
        if (!quote.symbol) return false;
        if (!isIndianStock(quote)) return false;
        if (seen.has(quote.symbol)) return false;
        seen.add(quote.symbol);
        return true;
      })
      .map(quote => ({
        symbol: quote.symbol,
        shortname: quote.shortname || quote.longname || quote.symbol,
        exchange: quote.exchange || 'NSI',
        typeDisp: quote.typeDisp || 'Equity',
      }));

    // If no results from Yahoo, fallback to local search
    if (stocks.length === 0) {
      const localResults = localStockSearch(query);
      return NextResponse.json({ results: localResults });
    }

    return NextResponse.json({ results: stocks });

  } catch (error: any) {
    console.error('Error fetching search data:', error);
    // Fallback to local search on error
    const localResults = localStockSearch(query);
    return NextResponse.json({ results: localResults });
  }
}
