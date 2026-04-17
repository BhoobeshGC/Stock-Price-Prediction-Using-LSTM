'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LineChart as LineChartIcon,
  Briefcase,
  Search,
  TrendingUp,
  TrendingDown,
  Activity,
  DollarSign,
  Cpu,
  CheckCircle2,
  AlertCircle,
  Zap,
  Plus,
  Loader2,
  ArrowRight,
  Eye,
  Star,
  Newspaper,
  BarChart3,
  Info,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  X,
  Download,
  Sun,
  Moon,
  GitCompareArrows,
  Layers,
  Sparkles,
  Target,
  IndianRupee,
  Clock,
  Shield,
  Trophy
} from 'lucide-react';
import StockChart from './components/StockChart';

// --- TYPES ---
type Stock = {
  symbol: string;
  name: string;
  price: number;
  change: number;
  aiPrediction: 'Bullish' | 'Bearish' | 'Neutral';
  confidence: number;
};

const STOCKS: Stock[] = [
  { symbol: 'RELIANCE.NS', name: 'Reliance Ind.', price: 2950.50, change: 1.2, aiPrediction: 'Bullish', confidence: 85 },
  { symbol: 'TCS.NS', name: 'Tata Consultancy', price: 4120.25, change: -0.8, aiPrediction: 'Neutral', confidence: 60 },
  { symbol: 'HDFCBANK.NS', name: 'HDFC Bank', price: 1450.10, change: 0.5, aiPrediction: 'Bullish', confidence: 78 },
  { symbol: 'INFY.NS', name: 'Infosys Ltd.', price: 1680.75, change: -1.2, aiPrediction: 'Bearish', confidence: 72 },
  { symbol: 'ICICIBANK.NS', name: 'ICICI Bank', price: 1085.40, change: 2.1, aiPrediction: 'Bullish', confidence: 91 },
  { symbol: 'SBIN.NS', name: 'State Bank of India', price: 760.30, change: 1.5, aiPrediction: 'Bullish', confidence: 88 },
  { symbol: 'BHARTIARTL.NS', name: 'Bharti Airtel', price: 1210.60, change: -0.3, aiPrediction: 'Neutral', confidence: 55 },
];

// Generate chart data with real AI prediction cone from the API
const generateChartData = (
  basePrice: number,
  realData: any[] = [],
  timeRange: string = '1D',
  forecast?: { forecastPrices: number[]; forecastUpper: number[]; forecastLower: number[] }
) => {
  const data = [];
  let currentPrice = basePrice;

  if (realData && realData.length > 0) {
    for (let i = 0; i < realData.length; i++) {
      const isLast = i === realData.length - 1;
      currentPrice = realData[i].price;
      data.push({
        time: realData[i].time,
        price: currentPrice,
        ai_mean: isLast ? currentPrice : null,
        ai_range: isLast ? [currentPrice, currentPrice] : null,
        timestamp: realData[i].timestamp || Date.now() / 1000
      });
    }
  } else {
    currentPrice = basePrice * 0.95;
    for (let i = 0; i <= 30; i++) {
      currentPrice = currentPrice + (Math.random() - 0.48) * (basePrice * 0.015);
      data.push({
        time: `10:${i.toString().padStart(2, '0')}`,
        price: Number(currentPrice.toFixed(2)),
        ai_mean: i === 30 ? Number(currentPrice.toFixed(2)) : null,
        ai_range: i === 30 ? [Number(currentPrice.toFixed(2)), Number(currentPrice.toFixed(2))] : null,
        timestamp: (Date.now() / 1000) - ((30 - i) * 300)
      });
    }
  }

  // Future points: use real forecast if available, otherwise fallback
  let lastTimestamp = data.length > 0 ? data[data.length - 1].timestamp : Date.now() / 1000;

  let intervalSecs = 5 * 60;
  if (timeRange === '1W') intervalSecs = 15 * 60;
  else if (timeRange === '1M' || timeRange === '3M') intervalSecs = 24 * 60 * 60;
  else if (timeRange === '1Y') intervalSecs = 7 * 24 * 60 * 60;

  const steps = forecast?.forecastPrices?.length || 10;

  for (let i = 0; i < steps; i++) {
    lastTimestamp += intervalSecs;
    const date = new Date(lastTimestamp * 1000);

    let timeStr = '';
    if (timeRange === '1D') {
      timeStr = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
    } else if (timeRange === '1W') {
      timeStr = `${date.getDate()}/${date.getMonth() + 1} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
    } else {
      timeStr = `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear().toString().slice(2)}`;
    }

    if (forecast && forecast.forecastPrices[i] !== undefined) {
      // Use real forecast from technical analysis
      data.push({
        time: timeStr,
        price: null,
        ai_mean: forecast.forecastPrices[i],
        ai_range: [forecast.forecastLower[i], forecast.forecastUpper[i]],
        timestamp: lastTimestamp
      });
    } else {
      // Fallback: random walk
      const aiPrice = currentPrice + (Math.random() - 0.4) * (basePrice * 0.005) * (i + 1);
      const spread = (i + 1) * (basePrice * 0.002);
      data.push({
        time: timeStr,
        price: null,
        ai_mean: Number(aiPrice.toFixed(2)),
        ai_range: [Number((aiPrice - spread).toFixed(2)), Number((aiPrice + spread).toFixed(2))],
        timestamp: lastTimestamp
      });
    }
  }

  return data;
};

// --- COMPONENTS ---

export default function AlphaCoreTrading() {
  const [activeTab, setActiveTab] = useState<'trade' | 'portfolio' | 'advisor'>('trade');
  const [search, setSearch] = useState('');
  const [selectedSymbol, setSelectedSymbol] = useState<string>('RELIANCE.NS');
  const [timeRange, setTimeRange] = useState<string>('1D');
  const [liveData, setLiveData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [stocks, setStocks] = useState<Stock[]>(STOCKS);
  const [predictionData, setPredictionData] = useState<any>(null);
  const [stockDetails, setStockDetails] = useState<any>(null);
  const [newsData, setNewsData] = useState<any[]>([]);
  const [showIndicators, setShowIndicators] = useState(false);
  const [showPredictionTooltip, setShowPredictionTooltip] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [compareMode, setCompareMode] = useState(false);
  const [compareSymbol, setCompareSymbol] = useState<string | null>(null);
  const [compareData, setCompareData] = useState<any>(null);

  // Smart Advisor State
  const [advisorAmount, setAdvisorAmount] = useState<string>('50000');
  const [advisorTimeline, setAdvisorTimeline] = useState<string>('1Y');
  const [advisorRisk, setAdvisorRisk] = useState<string>('medium');
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [advisorError, setAdvisorError] = useState<string | null>(null);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);

  const fetchRecommendations = async () => {
    const amt = parseFloat(advisorAmount);
    if (isNaN(amt) || amt < 1000) {
      setAdvisorError('Please enter a minimum amount of ₹1,000');
      return;
    }
    setIsAnalyzing(true);
    setAdvisorError(null);
    setRecommendations([]);
    try {
      const res = await fetch(`/api/recommend?amount=${amt}&timeline=${advisorTimeline}&risk=${advisorRisk}`);
      if (!res.ok) throw new Error('Analysis failed');
      const data = await res.json();
      setRecommendations(data.recommendations || []);
      setHasAnalyzed(true);
    } catch (e: any) {
      setAdvisorError('Failed to fetch recommendations. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Portfolio State
  const [portfolio, setPortfolio] = useState({
    cash: 1000000, // ₹10,00,000
    positions: {
      'RELIANCE.NS': { shares: 50, avgCost: 2800.00 },
      'TCS.NS': { shares: 15, avgCost: 4000.50 },
    } as Record<string, { shares: number, avgCost: number }>
  });

  // Order State
  const [orderSide, setOrderSide] = useState<'Buy' | 'Sell'>('Buy');
  const [orderType, setOrderType] = useState<'Market' | 'Limit'>('Market');
  const [quantity, setQuantity] = useState<string>('1');
  const [notification, setNotification] = useState<{ type: 'success' | 'error', msg: string } | null>(null);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);

  // Search State
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const searchRef = useRef<HTMLDivElement>(null);

  const selectedStock = useMemo(() => stocks.find(s => s.symbol === selectedSymbol) || stocks[0], [selectedSymbol, stocks]);

  // Click outside handler for search dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
        setHighlightedIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Apply theme to body element
  useEffect(() => {
    if (theme === 'light') {
      document.body.classList.add('light-theme');
      document.documentElement.classList.add('light-theme');
    } else {
      document.body.classList.remove('light-theme');
      document.documentElement.classList.remove('light-theme');
    }
  }, [theme]);

  // Debounced Search - triggers after 2+ characters
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      const trimmedSearch = search.trim();
      // Only search if 2 or more characters
      if (trimmedSearch.length >= 2) {
        setIsSearching(true);
        try {
          const res = await fetch(`/api/search?q=${encodeURIComponent(trimmedSearch)}`);
          if (res.ok) {
            const data = await res.json();
            setSearchResults(data.results || []);
            setShowDropdown(true);
            setHighlightedIndex(-1);
          }
        } catch (error) {
          console.error("Search error:", error);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults([]);
        if (trimmedSearch.length === 0) {
          setShowDropdown(false);
        } else {
          // Show dropdown with "type more" hint for 1 character
          setShowDropdown(true);
        }
        setHighlightedIndex(-1);
      }
    }, 150);

    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  // Keyboard navigation for search
  const handleSearchKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!showDropdown || searchResults.length === 0) {
      if (e.key === 'Escape') { setShowDropdown(false); setSearch(''); }
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => (prev < searchResults.length - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => (prev > 0 ? prev - 1 : searchResults.length - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < searchResults.length) {
          handleSelectSearchResult(searchResults[highlightedIndex], 'view');
        }
        break;
      case 'Escape':
        setShowDropdown(false);
        setHighlightedIndex(-1);
        setSearch('');
        break;
    }
  }, [showDropdown, searchResults, highlightedIndex]);

  // Handle selecting a search result
  const handleSelectSearchResult = async (result: any, action: 'add' | 'view') => {
    setShowDropdown(false);
    setSearch('');

    // Check if stock is already in our list
    const existingStock = stocks.find(s => s.symbol === result.symbol);
    if (existingStock) {
      if (action === 'view') {
        setSelectedSymbol(result.symbol);
      } else {
        setNotification({ type: 'success', msg: `${result.symbol} is already in watchlist` });
      }
      return;
    }

    // Fetch quote for new stock
    try {
      setIsLoading(true);
      const res = await fetch(`/api/quote?symbol=${result.symbol}`);
      if (res.ok) {
        const quote = await res.json();
        const newStock: Stock = {
          symbol: quote.symbol,
          name: result.shortname || result.symbol,
          price: quote.price,
          change: quote.changePercent,
          aiPrediction: 'Neutral' as const,
          confidence: 50
        };
        setStocks(prev => [newStock, ...prev]);

        // Fetch real prediction for the new stock
        fetch(`/api/predict?symbol=${result.symbol}`)
          .then(r => r.json())
          .then(pred => {
            setStocks(prev => prev.map(s =>
              s.symbol === result.symbol
                ? { ...s, aiPrediction: pred.prediction, confidence: pred.confidence }
                : s
            ));
          })
          .catch(() => { });

        if (action === 'view') {
          setSelectedSymbol(newStock.symbol);
        } else {
          setNotification({ type: 'success', msg: `Added ${newStock.symbol} to watchlist` });
        }
      }
    } catch (error) {
      console.error("Error fetching quote:", error);
      setNotification({ type: 'error', msg: 'Failed to load stock data' });
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch live data
  useEffect(() => {
    let isMounted = true;

    const rangeMap: Record<string, string> = {
      '1D': '1d',
      '1W': '5d',
      '1M': '1mo',
      '3M': '3mo',
      '1Y': '1y'
    };

    const fetchMarketData = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/market-data?symbol=${selectedSymbol}&range=${rangeMap[timeRange]}`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            setLiveData(data.chartData);
            if (data.details) setStockDetails(data.details);
            // Update the current stock price in the list
            setStocks(prev => prev.map(s =>
              s.symbol === selectedSymbol
                ? { ...s, price: data.price, change: data.changePercent }
                : s
            ));
          }
        }
      } catch (error) {
        console.error("Failed to fetch market data", error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchMarketData();
    // Poll every 5 seconds to match NSE real-time intervals
    const interval = setInterval(fetchMarketData, 5000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [selectedSymbol, timeRange]);

  // Fetch real AI prediction when symbol changes
  useEffect(() => {
    let isMounted = true;
    const fetchPrediction = async () => {
      try {
        const res = await fetch(`/api/predict?symbol=${selectedSymbol}`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted) {
            setPredictionData(data);
            // Update the stock's prediction in the list
            setStocks(prev => prev.map(s =>
              s.symbol === selectedSymbol
                ? { ...s, aiPrediction: data.prediction, confidence: data.confidence }
                : s
            ));
          }
        }
      } catch (error) {
        console.error('Failed to fetch prediction:', error);
      }
    };
    fetchPrediction();
    return () => { isMounted = false; };
  }, [selectedSymbol]);

  // Re-generate chart data when stock changes, live data updates, or prediction changes
  const chartData = useMemo(() => generateChartData(
    selectedStock.price,
    liveData,
    timeRange,
    predictionData ? {
      forecastPrices: predictionData.forecastPrices,
      forecastUpper: predictionData.forecastUpper,
      forecastLower: predictionData.forecastLower,
    } : undefined
  ), [selectedStock.price, liveData, timeRange, predictionData]);

  // Batch quote polling for live watchlist prices
  useEffect(() => {
    const fetchBatchQuotes = async () => {
      const symbols = stocks.map(s => s.symbol).join(',');
      if (!symbols) return;
      try {
        const res = await fetch(`/api/batch-quote?symbols=${symbols}`);
        if (res.ok) {
          const data = await res.json();
          if (data.quotes && data.quotes.length > 0) {
            setStocks(prev => prev.map(s => {
              const quote = data.quotes.find((q: any) => q.symbol === s.symbol);
              return quote ? { ...s, price: quote.price, change: quote.changePercent } : s;
            }));
          }
        }
      } catch (e) {
        console.error('Batch quote error:', e);
      }
    };
    fetchBatchQuotes();
    const interval = setInterval(fetchBatchQuotes, 5000);
    return () => clearInterval(interval);
  }, [stocks.length]);



  // Fetch news for selected stock
  useEffect(() => {
    let isMounted = true;
    const fetchNews = async () => {
      try {
        const res = await fetch(`/api/news?symbol=${selectedSymbol}`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted) setNewsData(data.news || []);
        }
      } catch (e) {
        console.error('News fetch error:', e);
      }
    };
    fetchNews();
    return () => { isMounted = false; };
  }, [selectedSymbol]);

  const filteredStocks = stocks.filter(s =>
    s.symbol.toLowerCase().includes(search.toLowerCase()) ||
    s.name.toLowerCase().includes(search.toLowerCase())
  );

  // Clear notification after 3s
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const handleTrade = () => {
    const qty = parseFloat(quantity);
    if (isNaN(qty) || qty <= 0) {
      setNotification({ type: 'error', msg: 'Invalid quantity.' });
      return;
    }

    const cost = qty * selectedStock.price;

    if (orderSide === 'Buy') {
      if (portfolio.cash < cost) {
        setNotification({ type: 'error', msg: 'Insufficient buying power.' });
        return;
      }
    } else {
      const existing = portfolio.positions[selectedStock.symbol];
      if (!existing || existing.shares < qty) {
        setNotification({ type: 'error', msg: 'Insufficient shares.' });
        return;
      }
    }

    // Open confirmation modal
    setIsConfirmModalOpen(true);
  };

  const executeTrade = () => {
    const qty = parseFloat(quantity);
    const cost = qty * selectedStock.price;

    if (orderSide === 'Buy') {
      setPortfolio(prev => {
        const existing = prev.positions[selectedStock.symbol];
        const newShares = (existing?.shares || 0) + qty;
        const newAvgCost = existing
          ? ((existing.shares * existing.avgCost) + cost) / newShares
          : selectedStock.price;

        return {
          ...prev,
          cash: prev.cash - cost,
          positions: {
            ...prev.positions,
            [selectedStock.symbol]: { shares: newShares, avgCost: newAvgCost }
          }
        };
      });
      setNotification({ type: 'success', msg: `Bought ${qty} ${selectedStock.symbol}` });

    } else {
      const existing = portfolio.positions[selectedStock.symbol];
      setPortfolio(prev => {
        const newShares = existing.shares - qty;
        const newPositions = { ...prev.positions };

        if (newShares === 0) {
          delete newPositions[selectedStock.symbol];
        } else {
          newPositions[selectedStock.symbol] = { ...existing, shares: newShares };
        }

        return {
          ...prev,
          cash: prev.cash + cost,
          positions: newPositions
        };
      });
      setNotification({ type: 'success', msg: `Sold ${qty} ${selectedStock.symbol}` });
    }

    setIsConfirmModalOpen(false);
    setQuantity('1');
  };

  const totalPortfolioValue = portfolio.cash + Object.entries(portfolio.positions).reduce((acc, [sym, pos]) => {
    const stock = stocks.find(s => s.symbol === sym);
    return acc + (pos.shares * (stock?.price || 0));
  }, 0);

  const initialPortfolioValue = 1000000 + (50 * 2800.00) + (15 * 4000.50);
  const totalPnL = totalPortfolioValue - initialPortfolioValue;
  const totalPnLPercent = (totalPnL / initialPortfolioValue) * 100;

  // Remove stock from watchlist
  const removeFromWatchlist = (symbol: string) => {
    if (stocks.length <= 1) {
      setNotification({ type: 'error', msg: 'Must keep at least one stock in watchlist' });
      return;
    }
    setStocks(prev => prev.filter(s => s.symbol !== symbol));
    if (selectedSymbol === symbol) {
      const remaining = stocks.filter(s => s.symbol !== symbol);
      if (remaining.length > 0) setSelectedSymbol(remaining[0].symbol);
    }
    setNotification({ type: 'success', msg: `Removed ${symbol} from watchlist` });
  };

  // Export Portfolio to CSV
  const exportPortfolioCSV = () => {
    const headers = ['Symbol', 'Name', 'Shares', 'Avg Cost (₹)', 'Market Price (₹)', 'Total Value (₹)', 'Unrealized P&L (₹)', 'Return (%)'];
    const rows = Object.entries(portfolio.positions).map(([sym, pos]) => {
      const stock = stocks.find(s => s.symbol === sym);
      const currentPrice = stock?.price || 0;
      const totalValue = pos.shares * currentPrice;
      const totalCost = pos.shares * pos.avgCost;
      const returnPct = totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : 0;
      return [sym, stock?.name || '', pos.shares, pos.avgCost.toFixed(2), currentPrice.toFixed(2), totalValue.toFixed(2), (totalValue - totalCost).toFixed(2), returnPct.toFixed(2)];
    });

    // Add summary row
    rows.push([]);
    rows.push(['', '', '', '', '', 'Cash Balance', portfolio.cash.toFixed(2), '']);
    rows.push(['', '', '', '', '', 'Total Portfolio', totalPortfolioValue.toFixed(2), '']);
    rows.push(['', '', '', '', '', 'Total P&L', totalPnL.toFixed(2), totalPnLPercent.toFixed(2)]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AlphaCore_Portfolio_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setNotification({ type: 'success', msg: 'Portfolio exported to CSV' });
  };

  // Fetch comparison stock data
  useEffect(() => {
    if (!compareMode || !compareSymbol) {
      setCompareData(null);
      return;
    }
    let isMounted = true;
    const rangeMap: Record<string, string> = { '1D': '1d', '1W': '5d', '1M': '1mo', '3M': '3mo', '1Y': '1y' };
    const fetchCompare = async () => {
      try {
        const res = await fetch(`/api/market-data?symbol=${compareSymbol}&range=${rangeMap[timeRange]}`);
        if (res.ok) {
          const data = await res.json();
          if (isMounted) setCompareData(data);
        }
      } catch (e) {
        console.error('Compare data error:', e);
      }
    };
    fetchCompare();
    return () => { isMounted = false; };
  }, [compareSymbol, compareMode, timeRange]);

  // Theme classes
  const themeClasses = theme === 'light'
    ? 'bg-white text-zinc-900'
    : 'bg-[#0a0a0a] text-zinc-50';

  return (
    <div className={`app-layout ${themeClasses} selection:bg-[#00FF41]/30 font-sans`}>
      <div className="atmosphere" />

      {/* â”€â”€ Sidebar â”€â”€ */}
      <motion.aside
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className={`sidebar glass-panel z-50 md:m-4 md:mr-2 md:rounded-2xl`}
      >
        {/* Logo */}
        <div className="logo-mark w-10 h-10 rounded-xl bg-gradient-to-br from-[#00FF41] to-[#0096FF] flex items-center justify-center shadow-[0_0_20px_rgba(0,255,65,0.3)] shrink-0 mb-6">
          <Zap className="w-5 h-5 text-black fill-black" />
        </div>

        <nav className="flex-1 flex flex-col gap-2 w-full">
          {[
            { id: 'trade' as const, Icon: LineChartIcon, label: 'Trade', glowColor: '#00FF41' },
            { id: 'portfolio' as const, Icon: Briefcase, label: 'Portfolio', glowColor: '#00FF41' },
            { id: 'advisor' as const, Icon: Sparkles, label: 'Smart Advisor', glowColor: '#FFD700' },
          ].map(({ id, Icon, label, glowColor }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`nav-btn w-full group relative ${activeTab === id ? 'active' : ''}`}
            >
              {activeTab === id && (
                <motion.div
                  layoutId="activeTabIndicator"
                  className="absolute inset-0 rounded-xl"
                  style={{ border: `1px solid ${glowColor}40`, boxShadow: `0 0 12px ${glowColor}30`, background: `${glowColor}08` }}
                />
              )}
              <Icon className="w-5 h-5 relative z-10" />
              <span className="md:hidden text-[9px] font-mono mt-0.5 relative z-10">{label.split(' ')[0]}</span>
              {/* Desktop tooltip */}
              <span className="tooltip absolute left-full ml-3 px-2 py-1 rounded text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50" style={{ background: 'var(--bg-overlay)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}>
                {label}
              </span>
            </button>
          ))}
        </nav>

        <div className="bottom-controls mt-auto flex flex-col items-center gap-3">
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="nav-btn group relative w-full"
            title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          >
            {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-500" />}
            <span className="tooltip absolute left-full ml-3 px-2 py-1 rounded text-xs whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50" style={{ background: 'var(--bg-overlay)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}>
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </span>
          </button>
          <div className="w-2 h-2 rounded-full bg-[#00FF41] shadow-[0_0_10px_#00FF41] animate-pulse" />
        </div>
      </motion.aside>

      {/* â”€â”€ Main Panel â”€â”€ */}
      <motion.main
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1, ease: 'easeOut' }}
        className="main-panel md:m-4 md:ml-2 md:rounded-2xl glass-panel z-10 relative overflow-hidden"
      >
        {/* Top Bar */}
        <header className="h-16 flex items-center justify-between px-4 md:px-6 shrink-0 backdrop-blur-md relative z-30 md:rounded-t-2xl" style={{ borderBottom: '1px solid var(--border)', background: 'rgba(0,0,0,0.1)' }}>
          <div className="flex items-center gap-6">
            <h2 className={`text-lg font-medium tracking-tight ${theme === 'light' ? 'text-zinc-900' : 'text-white/90'
              }`}>{activeTab === 'advisor' ? 'Smart Invest Advisor' : activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}</h2>
            {activeTab === 'trade' && (
              <div ref={searchRef} className="relative z-50">
                <div className={`relative flex items-center transition-all duration-300 ${showDropdown ? 'w-80' : 'w-64'}`}>
                  <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-300 ${showDropdown ? 'text-[#00FF41]' : theme === 'light' ? 'text-black' : 'text-zinc-500'
                    }`} />
                  <input
                    type="text"
                    placeholder="Search NSE & BSE stocks (2+ letters)..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onFocus={() => { if (search.trim().length > 0) setShowDropdown(true); }}
                    onKeyDown={handleSearchKeyDown}
                    className={`w-full border rounded-xl pl-10 pr-10 py-2 text-sm focus:outline-none transition-all duration-300 ${theme === 'light'
                      ? `bg-zinc-50 text-black border-zinc-300 placeholder:text-black ${showDropdown ? 'border-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.1)] bg-white' : 'hover:border-zinc-400'
                      }`
                      : `bg-black/60 text-zinc-200 placeholder:text-zinc-600 ${showDropdown
                        ? 'border-[#00FF41]/40 shadow-[0_0_20px_rgba(0,255,65,0.1)] bg-black/80'
                        : 'border-white/10 hover:border-white/20'
                      }`
                      }`}
                  />
                  {search && (
                    <button
                      onClick={() => { setSearch(''); setShowDropdown(false); setHighlightedIndex(-1); }}
                      className={`absolute right-3 top-1/2 -translate-y-1/2 transition-colors ${theme === 'light' ? 'text-black hover:text-zinc-700' : 'text-zinc-500 hover:text-zinc-300'
                        }`}
                    >
                      <span className="text-xs font-mono">ESC</span>
                    </button>
                  )}
                  {isSearching && (
                    <Loader2 className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#00FF41] animate-spin" />
                  )}
                </div>

                {/* Search Dropdown */}
                <AnimatePresence>
                  {showDropdown && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.98 }}
                      transition={{ duration: 0.2, ease: 'easeOut' }}
                      className={`absolute top-full left-0 mt-2 w-[420px] rounded-2xl overflow-hidden z-[100] ${theme === 'light'
                        ? 'bg-white border border-zinc-300 shadow-[0_25px_80px_rgba(0,0,0,0.1),0_0_0_1px_rgba(0,0,0,0.1)]'
                        : 'bg-[#0d0d0d] border border-white/[0.12] shadow-[0_25px_80px_rgba(0,0,0,1),0_0_0_1px_rgba(255,255,255,0.05)]'
                        }`}
                    >
                      {/* Dropdown Header */}
                      <div className={`px-4 py-2.5 flex items-center justify-between ${theme === 'light'
                        ? 'border-b border-zinc-200'
                        : 'border-b border-white/5'
                        }`}>
                        <span className={`text-[10px] font-mono uppercase tracking-widest ${theme === 'light' ? 'text-black' : 'text-zinc-500'
                          }`}>Search Results</span>
                        <div className="flex items-center gap-2">
                          {searchResults.length > 0 && (
                            <span className="text-[10px] font-mono text-[#00FF41]/70">{searchResults.length} found</span>
                          )}
                          <div className={`flex items-center gap-1 text-[9px] font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-600'}`}>
                            <span className={`px-1 py-0.5 rounded text-[8px] ${theme === 'light' ? 'bg-zinc-300' : 'bg-white/5'}`}>â†‘â†“</span>
                            <span>navigate</span>
                            <span className={`px-1 py-0.5 rounded text-[8px] ml-1 ${theme === 'light' ? 'bg-zinc-300' : 'bg-white/5'}`}>â†µ</span>
                            <span>select</span>
                          </div>
                        </div>
                      </div>

                      {isSearching ? (
                        <div className="p-8 flex flex-col items-center gap-3">
                          <Loader2 className="w-6 h-6 text-[#00FF41] animate-spin" />
                          <span className={`text-xs font-mono uppercase tracking-widest ${theme === 'light' ? 'text-black' : 'text-zinc-500'
                            }`}>Searching markets...</span>
                        </div>
                      ) : searchResults.length > 0 ? (
                        <div className="max-h-[340px] overflow-y-auto py-1">
                          {searchResults.map((result, idx) => {
                            const isInWatchlist = stocks.some(s => s.symbol === result.symbol);
                            const isHighlighted = idx === highlightedIndex;
                            return (
                              <div
                                key={idx}
                                onClick={() => handleSelectSearchResult(result, 'view')}
                                onMouseEnter={() => setHighlightedIndex(idx)}
                                className={`w-full text-left px-4 py-3 flex justify-between items-center transition-all duration-150 cursor-pointer border-l-2 ${isHighlighted
                                  ? theme === 'light'
                                    ? 'bg-zinc-100 border-l-blue-500'
                                    : 'bg-[#1a1a1a] border-l-[#00FF41]'
                                  : theme === 'light'
                                    ? 'hover:bg-zinc-50 border-l-transparent'
                                    : 'hover:bg-[#141414] border-l-transparent'
                                  }`}
                              >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  {(() => {
                                    const sym = result.symbol || '';
                                    const exch = (result.exchange || '').toUpperCase();
                                    let label = exch.slice(0, 3);
                                    let style = 'bg-zinc-500/15 text-zinc-400 border border-zinc-500/20';
                                    if (sym.endsWith('.NS') || exch === 'NSI' || exch === 'NSE') {
                                      label = 'NSE'; style = 'bg-blue-500/15 text-blue-400 border border-blue-500/20';
                                    } else if (sym.endsWith('.BO') || exch === 'BSE' || exch === 'BOM') {
                                      label = 'BSE'; style = 'bg-amber-500/15 text-amber-400 border border-amber-500/20';
                                    } else if (['NMS', 'NYQ', 'NGM', 'PCX', 'NYS'].includes(exch)) {
                                      label = exch === 'NMS' || exch === 'NGM' ? 'NDQ' : 'NYSE'; style = 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20';
                                    } else if (exch === 'LSE') {
                                      label = 'LSE'; style = 'bg-purple-500/15 text-purple-400 border border-purple-500/20';
                                    }
                                    return (
                                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 font-mono text-[9px] font-bold ${style}`}>
                                        {label}
                                      </div>
                                    );
                                  })()}
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                      <span className={`font-mono text-sm font-medium ${theme === 'light' ? 'text-black' : 'text-white'}`}>{result.symbol}</span>
                                      {isInWatchlist && (
                                        <span className="text-[8px] font-mono px-1.5 py-0.5 bg-[#00FF41]/10 text-[#00FF41] rounded-full border border-[#00FF41]/20 uppercase tracking-wider">Watching</span>
                                      )}
                                    </div>
                                    <div className={`text-[11px] truncate mt-0.5 ${theme === 'light' ? 'text-black' : 'text-zinc-500'
                                      }`}>{result.shortname}</div>
                                    {result.typeDisp && (
                                      <div className={`text-[9px] font-mono uppercase tracking-widest mt-0.5 ${theme === 'light' ? 'text-black' : 'text-zinc-600'
                                        }`}>{result.typeDisp}</div>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0 ml-3">
                                  <button
                                    onClick={(e) => { e.stopPropagation(); handleSelectSearchResult(result, 'add'); }}
                                    className={`p-2 rounded-lg transition-all duration-200 ${isInWatchlist
                                      ? 'bg-[#00FF41]/10 text-[#00FF41] cursor-default'
                                      : theme === 'light'
                                        ? 'bg-slate-100 hover:bg-[#00FF41]/20 text-black hover:text-[#00FF41] hover:scale-110'
                                        : 'bg-[#1a1a1a] hover:bg-[#00FF41]/20 text-zinc-400 hover:text-[#00FF41] hover:scale-110'
                                      }`}
                                    title={isInWatchlist ? 'In Watchlist' : 'Add to Watchlist'}
                                    disabled={isInWatchlist}
                                  >
                                    {isInWatchlist ? <Star className="w-4 h-4 fill-current" /> : <Plus className="w-4 h-4" />}
                                  </button>
                                  <button
                                    onClick={(e) => { e.stopPropagation(); handleSelectSearchResult(result, 'view'); }}
                                    className={`p-2 rounded-lg transition-all duration-200 hover:scale-110 ${theme === 'light'
                                      ? 'bg-slate-100 hover:bg-blue-200 text-black hover:text-blue-700'
                                      : 'bg-[#1a1a1a] hover:bg-blue-500/20 text-zinc-400 hover:text-blue-400'
                                      }`}
                                    title="View Chart"
                                  >
                                    <ArrowRight className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : search.trim().length > 0 ? (
                        <div className="p-8 flex flex-col items-center gap-3">
                          {search.trim().length < 2 ? (
                            <>
                              <Activity className={`w-6 h-6 ${theme === 'light' ? 'text-black' : 'text-zinc-700'}`} />
                              <span className={`text-sm ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>Type {2 - search.trim().length} more character{2 - search.trim().length > 1 ? 's' : ''}</span>
                              <span className={`text-[10px] font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-600'}`}>Type 2-3 letters to search NSE & BSE stocks</span>
                            </>
                          ) : (
                            <>
                              <Search className={`w-6 h-6 ${theme === 'light' ? 'text-black' : 'text-zinc-700'}`} />
                              <span className={`text-sm ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>No stocks found</span>
                              <span className={`text-[10px] font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-600'}`}>Try searching by ticker or company name</span>
                            </>
                          )}
                        </div>
                      ) : (
                        <div className="p-6 text-center">
                          <div className={`text-sm mb-2 ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>Start typing to search...</div>
                          <div className={`text-[10px] font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-600'}`}>NSE & BSE stocks only</div>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <div className={`text-[10px] font-mono uppercase tracking-widest ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>Buying Power</div>
              <div className={`font-mono text-sm glow-text ${theme === 'light' ? 'text-black' : 'text-white'}`}>₹{portfolio.cash.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            </div>
            <div className="w-8 h-8 rounded-full bg-zinc-900 border border-white/10 flex items-center justify-center">
              <DollarSign className="w-4 h-4 text-[#00FF41]" />
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden relative">

          {/* Notifications */}
          <AnimatePresence>
            {notification && (
              <motion.div
                initial={{ opacity: 0, y: -20, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.9 }}
                className={`absolute top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3 rounded-xl backdrop-blur-xl border ${notification.type === 'success'
                  ? 'bg-[#00FF41]/10 border-[#00FF41]/30 text-[#00FF41]'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                  }`}
              >
                {notification.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                <span className="text-sm font-medium tracking-wide">{notification.msg}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {activeTab === 'trade' ? (
              <motion.div
                key="trade"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="trade-layout"
              >
                {/* â”€â”€ Mobile Watchlist Strip â”€â”€ */}
                <div className="mobile-watchlist">
                  {filteredStocks.map(stock => (
                    <button
                      key={stock.symbol}
                      onClick={() => setSelectedSymbol(stock.symbol)}
                      className={`mobile-watchlist-chip ${selectedSymbol === stock.symbol ? 'active' : ''}`}
                    >
                      <div className="text-xs font-mono font-bold" style={{ color: 'var(--text-primary)' }}>{stock.symbol.replace('.NS', '').replace('.BO', '')}</div>
                      <div className={`text-[10px] font-mono ${stock.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{stock.change >= 0 ? '+' : ''}{stock.change.toFixed(2)}%</div>
                    </button>
                  ))}
                </div>

                {/* â”€â”€ Desktop Watchlist â”€â”€ */}
                <div className={`watchlist-panel bg-black/10`} style={{ background: 'var(--bg-subtle)' }}>
                  <div className={`p-4 text-[10px] font-mono uppercase tracking-widest border-b sticky top-0 backdrop-blur-md z-10 flex justify-between items-center ${theme === 'light' ? 'text-black border-zinc-300 bg-white/60' : 'text-zinc-500 border-white/5 bg-black/60'}`}>
                    <span>Watchlist</span>
                    <span className={theme === 'light' ? 'text-blue-600' : 'text-[#00FF41]'}>{filteredStocks.length} Assets</span>
                  </div>
                  <div className="flex flex-col p-2 gap-1">
                    {filteredStocks.map(stock => (
                      <div
                        key={stock.symbol}
                        className={`flex items-center justify-between gap-2 p-3 rounded-lg transition-all text-left group relative ${theme === 'light'
                          ? selectedSymbol === stock.symbol
                            ? 'bg-zinc-200 border border-zinc-300 shadow-[0_4px_20px_rgba(0,0,0,0.08)]'
                            : 'hover:bg-zinc-100 border border-transparent'
                          : selectedSymbol === stock.symbol
                            ? 'bg-white/10 border border-white/10 shadow-[0_4px_20px_rgba(0,0,0,0.3)]'
                            : 'hover:bg-white/5 border border-transparent'
                          }`}
                      >
                        {/* Stock Info - Left Section */}
                        <button
                          onClick={() => setSelectedSymbol(stock.symbol)}
                          className="flex-1 min-w-0 text-left"
                        >
                          <div className={`font-mono font-semibold text-sm leading-tight ${selectedSymbol === stock.symbol ? (theme === 'light' ? 'text-black' : 'text-white') : (theme === 'light' ? 'text-black group-hover:text-black' : 'text-zinc-200 group-hover:text-white')}`}>
                            {stock.symbol}
                          </div>
                          <div className={`text-[9px] uppercase tracking-widest mt-1 ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>{stock.name}</div>
                        </button>

                        {/* Price & Change - Middle Section (hidden on hover) */}
                        <div className="text-right min-w-fit opacity-100 group-hover:opacity-0 group-hover:hidden transition-opacity duration-200">
                          <div className={`font-mono font-semibold text-sm leading-tight ${theme === 'light' ? (selectedSymbol === stock.symbol ? 'text-black glow-text' : 'text-black') : (selectedSymbol === stock.symbol ? 'text-white glow-text' : 'text-zinc-300')}`}>
                            ₹{stock.price.toFixed(2)}
                          </div>
                          <div className={`text-[9px] font-mono font-bold mt-1 flex items-center justify-end gap-0.5 ${stock.change >= 0 ? (theme === 'light' ? 'text-green-700' : 'text-[#00FF41]') : (theme === 'light' ? 'text-red-600' : 'text-rose-400')}`}>
                            {stock.change >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                            <span>{Math.abs(stock.change).toFixed(2)}%</span>
                          </div>
                        </div>

                        {/* Action Buttons - Shown on hover, replaces price section */}
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute right-3">
                          <button
                            onClick={(e) => { e.stopPropagation(); setCompareMode(true); setCompareSymbol(stock.symbol === selectedSymbol ? null : stock.symbol); }}
                            className={`p-2 rounded-md transition-all ${compareSymbol === stock.symbol ? (theme === 'light' ? 'bg-blue-100 text-blue-700' : 'bg-blue-500/30 text-blue-300') : (theme === 'light' ? 'bg-zinc-200 text-black hover:bg-blue-100 hover:text-blue-700' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200')}`}
                            title="Compare"
                          >
                            <GitCompareArrows className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); removeFromWatchlist(stock.symbol); }}
                            className={`p-2 rounded-md transition-all ${theme === 'light'
                              ? 'bg-zinc-200 text-black hover:bg-red-100 hover:text-red-700'
                              : 'bg-zinc-800 text-zinc-400 hover:bg-rose-500/30 hover:text-rose-300'
                              }`}
                            title="Remove from watchlist"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* â”€â”€ Chart + Order Layout â”€â”€ */}
                <div className="chart-order-layout">

                  {/* Chart & Info */}
                  <div className="chart-panel p-4 md:p-6 flex flex-col">
                    {/* Stock Header */}
                    <div className="flex flex-col md:flex-row md:items-start justify-between mb-8 gap-6">
                      <div>
                        <motion.h2
                          key={selectedStock.symbol}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          className={`text-2xl md:text-4xl font-bold tracking-tighter flex items-baseline gap-2 md:gap-3 flex-wrap ${theme === 'light' ? 'text-black' : 'text-white'}`}
                        >
                          {selectedStock.symbol}
                          <span className={`text-xs md:text-sm font-mono font-normal uppercase tracking-widest ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>{selectedStock.name}</span>
                        </motion.h2>
                        <motion.div
                          key={selectedStock.price}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex items-end gap-2 md:gap-4 mt-2 md:mt-3 flex-wrap"
                        >
                          <span className={`text-3xl md:text-5xl font-mono font-light glow-text tracking-tight ${theme === 'light' ? 'text-black' : 'text-white'}`}>₹{selectedStock.price.toFixed(2)}</span>
                          <span className={`flex items-center gap-1 text-xl font-mono mb-1 ${selectedStock.change >= 0 ? (theme === 'light' ? 'text-green-700' : 'text-[#00FF41] glow-accent') : (theme === 'light' ? 'text-red-600' : 'text-rose-400')}`}>
                            {selectedStock.change >= 0 ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                            {Math.abs(selectedStock.change).toFixed(2)}%
                          </span>
                        </motion.div>
                      </div>

                      {/* AI Signal Badge & Time Range */}
                      <div className="flex flex-col md:items-end gap-4">
                        <div className={`flex items-center gap-1 p-1 rounded-lg border backdrop-blur-md ${theme === 'light' ? 'bg-zinc-200 border-zinc-300' : 'bg-black/40 border-white/10'}`}>
                          {['1D', '1W', '1M', '3M', '1Y'].map(range => (
                            <button
                              key={range}
                              onClick={() => setTimeRange(range)}
                              className={`px-4 py-1.5 text-xs font-mono rounded-md transition-all ${timeRange === range ? (theme === 'light' ? 'bg-zinc-300 text-black shadow-sm border border-zinc-400' : 'bg-white/10 text-white shadow-sm border border-white/10') : (theme === 'light' ? 'text-black hover:text-black hover:bg-zinc-300' : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5')}`}
                            >
                              {range}
                            </button>
                          ))}
                        </div>

                        <div className="flex flex-col md:items-end relative">
                          <div className={`text-[10px] font-mono uppercase tracking-widest mb-1.5 flex items-center gap-1.5 ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>
                            <Cpu className="w-3 h-3 text-[#0096FF]" /> AI Forecast
                          </div>
                          <div className="relative">
                            <motion.div
                              key={selectedStock.aiPrediction}
                              initial={{ scale: 0.9, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              className={`px-4 py-2 rounded-lg text-sm font-medium border flex items-center gap-3 shadow-lg cursor-help ${selectedStock.aiPrediction === 'Bullish' ? (theme === 'light' ? 'bg-green-100 text-green-700 border-green-300' : 'bg-[#00FF41]/10 text-[#00FF41] border-[#00FF41]/30 shadow-[0_0_15px_rgba(0,255,65,0.1)]') : selectedStock.aiPrediction === 'Bearish' ? (theme === 'light' ? 'bg-red-100 text-red-700 border-red-300' : 'bg-rose-500/10 text-rose-400 border-rose-500/30 shadow-[0_0_15px_rgba(244,63,94,0.1)]') : (theme === 'light' ? 'bg-zinc-200 text-zinc-700 border-zinc-300' : 'bg-zinc-800/50 text-zinc-300 border-zinc-700')}`}
                              onMouseEnter={() => setShowPredictionTooltip(true)}
                              onMouseLeave={() => setShowPredictionTooltip(false)}
                            >
                              <span className="uppercase tracking-wider text-xs">{selectedStock.aiPrediction}</span>
                              <div className="w-px h-4 bg-current opacity-20"></div>
                              <span className="text-xs font-mono">{selectedStock.confidence}% CONF</span>
                              <Info className="w-3 h-3 opacity-40" />
                            </motion.div>

                            {/* Prediction Confidence Tooltip */}
                            <AnimatePresence>
                              {showPredictionTooltip && predictionData?.indicators && (
                                <motion.div
                                  initial={{ opacity: 0, y: 5 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: 5 }}
                                  className="absolute top-full right-0 mt-2 w-64 bg-[#0d0d0d] border border-white/10 rounded-xl p-4 z-50 shadow-2xl"
                                >
                                  <div className={`text-[10px] font-mono uppercase tracking-widest mb-3 ${theme === 'light' ? 'text-black' : 'text-zinc-400'
                                    }`}>Technical Indicators</div>
                                  <div className="space-y-2">
                                    <div className="flex justify-between text-xs">
                                      <span className={theme === 'light' ? 'text-black' : 'text-zinc-500'}>RSI (14)</span>
                                      <span className={`font-mono ${predictionData.indicators.rsi > 70 ? (theme === 'light' ? 'text-red-700' : 'text-rose-400') : predictionData.indicators.rsi < 30 ? (theme === 'light' ? 'text-green-700' : 'text-[#00FF41]') : (theme === 'light' ? 'text-black' : 'text-zinc-300')}`}>
                                        {predictionData.indicators.rsi}
                                      </span>
                                    </div>
                                    <div className="flex justify-between text-xs">
                                      <span className={theme === 'light' ? 'text-black' : 'text-zinc-500'}>MACD Histogram</span>
                                      <span className={`font-mono ${predictionData.indicators.macdHistogram > 0 ? (theme === 'light' ? 'text-green-700' : 'text-[#00FF41]') : (theme === 'light' ? 'text-red-600' : 'text-rose-400')}`}>
                                        {predictionData.indicators.macdHistogram}
                                      </span>
                                    </div>
                                    {predictionData.indicators.sma20 && (
                                      <div className="flex justify-between text-xs">
                                        <span className={theme === 'light' ? 'text-black' : 'text-zinc-500'}>SMA 20</span>
                                        <span className={`font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-300'}`}>₹{predictionData.indicators.sma20}</span>
                                      </div>
                                    )}
                                    {predictionData.indicators.sma50 && (
                                      <div className="flex justify-between text-xs">
                                        <span className={theme === 'light' ? 'text-black' : 'text-zinc-500'}>SMA 50</span>
                                        <span className={`font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-300'}`}>₹{predictionData.indicators.sma50}</span>
                                      </div>
                                    )}
                                    <div className="flex justify-between text-xs">
                                      <span className={theme === 'light' ? 'text-black' : 'text-zinc-500'}>Volatility</span>
                                      <span className={`font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-300'}`}>₹{predictionData.indicators.volatility}</span>
                                    </div>
                                    <div className="flex justify-between text-xs">
                                      <span className={theme === 'light' ? 'text-black' : 'text-zinc-500'}>Trend RÂ²</span>
                                      <span className={`font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-300'}`}>{predictionData.indicators.regressionR2}</span>
                                    </div>
                                    <div className="border-t border-white/5 pt-2 mt-2">
                                      <div className="flex justify-between text-xs">
                                        <span className={theme === 'light' ? 'text-black' : 'text-zinc-500'}>Score</span>
                                        <span className={`font-mono font-bold ${predictionData.indicators.avgScore > 0 ? (theme === 'light' ? 'text-green-700' : 'text-[#00FF41]') : predictionData.indicators.avgScore < 0 ? (theme === 'light' ? 'text-red-600' : 'text-rose-400') : (theme === 'light' ? 'text-black' : 'text-zinc-300')}`}>
                                          {predictionData.indicators.avgScore > 0 ? '+' : ''}{predictionData.indicators.avgScore}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Comparison Banner */}
                    {compareMode && compareSymbol && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex items-center justify-between px-4 py-2.5 bg-amber-500/5 border border-amber-500/20 rounded-xl mb-4"
                      >
                        <div className="flex items-center gap-3">
                          <GitCompareArrows className="w-4 h-4 text-amber-400" />
                          <span className={`text-xs font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-300'}`}>
                            Comparing <span className={theme === 'light' ? 'text-black font-bold' : 'text-white font-bold'}>{selectedSymbol}</span>
                            {' vs '}
                            <span className="text-amber-400 font-bold">{compareSymbol}</span>
                            <span className={`ml-2 ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>(% change overlay)</span>
                          </span>
                        </div>
                        <button
                          onClick={() => { setCompareMode(false); setCompareSymbol(null); }}
                          className={`p-1.5 rounded-lg transition-all ${theme === 'light' ? 'text-black hover:bg-amber-500/20 hover:text-amber-700' : 'hover:bg-white/10 text-zinc-400 hover:text-white'}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </motion.div>
                    )}

                    {/* Chart */}
                    <div className={`flex-1 flex flex-col min-h-[350px] border rounded-2xl p-4 relative overflow-hidden group ${theme === 'light'
                      ? 'bg-slate-50 border-zinc-300'
                      : 'bg-black/20 border border-white/5'
                      }`}>
                      <div className={`absolute inset-0 pointer-events-none z-0 ${theme === 'light'
                        ? 'bg-gradient-to-b from-transparent to-zinc-200/20'
                        : 'bg-gradient-to-b from-transparent to-black/40'
                        }`}></div>
                      <div className="absolute top-4 left-4 z-10 flex items-center gap-5 text-[10px] font-mono uppercase tracking-widest">
                        {compareMode && compareSymbol ? (
                          <>
                            <div className={`flex items-center gap-2 ${theme === 'light' ? 'text-black' : 'text-zinc-400'}`}>
                              <div className="w-3 h-0.5 bg-gradient-to-r from-[#00FF41] to-[#0096FF]"></div> {selectedSymbol}
                            </div>
                            <div className={`flex items-center gap-2 ${theme === 'light' ? 'text-black' : 'text-amber-400'}`}>
                              <div className="w-3 h-0.5 bg-gradient-to-r from-amber-500 to-red-500"></div> {compareSymbol}
                            </div>
                          </>
                        ) : (
                          <>
                            <div className={`flex items-center gap-2 ${theme === 'light' ? 'text-black' : 'text-zinc-400'}`}>
                              <div className="w-3 h-0.5 bg-gradient-to-r from-[#00FF41] to-[#0096FF]"></div> Actual
                            </div>
                            <div className={`flex items-center gap-2 ${theme === 'light' ? 'text-black' : 'text-zinc-400'}`}>
                              <div className="w-3 h-0.5 bg-[#00FF41] border border-dashed border-[#00FF41]"></div> AI Mean
                            </div>
                            <div className={`flex items-center gap-2 ${theme === 'light' ? 'text-black' : 'text-zinc-400'}`}>
                              <div className="w-3 h-3 bg-[#00FF41]/10 border border-[#00FF41]/30 rounded-sm"></div> Range
                            </div>
                            {showIndicators && (
                              <>
                                <div className={`flex items-center gap-2 ${theme === 'light' ? 'text-amber-700' : 'text-amber-400'}`}>
                                  <div className="w-3 h-0.5 bg-amber-400"></div> SMA 20
                                </div>
                                <div className={`flex items-center gap-2 ${theme === 'light' ? 'text-purple-700' : 'text-purple-400'}`}>
                                  <div className="w-3 h-0.5 bg-purple-400"></div> EMA 20
                                </div>
                              </>
                            )}
                          </>
                        )}
                      </div>
                      {/* Technical indicator toggle */}
                      {!(compareMode && compareSymbol) && (
                        <button
                          onClick={() => setShowIndicators(!showIndicators)}
                          className={`absolute top-4 right-4 z-10 px-2.5 py-1 text-[9px] font-mono uppercase tracking-wider rounded-md border transition-all ${showIndicators
                            ? theme === 'light'
                              ? 'bg-amber-100 text-amber-700 border-amber-300'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            : theme === 'light'
                              ? 'bg-zinc-100 text-black border-zinc-300 hover:text-black'
                              : 'bg-white/5 text-zinc-500 border-white/10 hover:text-zinc-300'
                            }`}
                        >
                          <BarChart3 className="w-3 h-3 inline mr-1" />
                          {showIndicators ? 'Hide' : 'Show'} Indicators
                        </button>
                      )}
                      <div className="relative z-10 flex-1 w-full pt-8">
                        <StockChart
                          chartData={chartData}
                          showIndicators={showIndicators}
                          compareData={compareMode && compareData?.chartData ? compareData.chartData : null}
                          compareSymbol={compareSymbol}
                          theme={theme}
                        />
                      </div>
                    </div>

                    {/* Stock Details + News Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
                      {/* Stock Details Panel */}
                      <div className={`rounded-2xl p-4 ${theme === 'light'
                        ? 'bg-slate-50 border border-zinc-300'
                        : 'bg-black/20 border border-white/5'
                        }`}>
                        <div className={`text-[10px] font-mono uppercase tracking-widest mb-3 flex items-center gap-1.5 ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>
                          <Info className="w-3 h-3" /> Stock Details
                        </div>
                        {stockDetails ? (
                          <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                            <div className="flex justify-between">
                              <span className={`text-[11px] ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>Day Range</span>
                              <span className={`text-[11px] font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-300'}`}>₹{stockDetails.dayLow?.toFixed(2)} - ₹{stockDetails.dayHigh?.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className={`text-[11px] ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>Prev Close</span>
                              <span className={`text-[11px] font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-300'}`}>₹{stockDetails.previousClose?.toFixed(2)}</span>
                            </div>
                            {stockDetails.fiftyTwoWeekLow && stockDetails.fiftyTwoWeekHigh && (
                              <div className="flex justify-between">
                                <span className={`text-[11px] ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>52W Range</span>
                                <span className={`text-[11px] font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-300'}`}>₹{stockDetails.fiftyTwoWeekLow?.toFixed(2)} - ₹{stockDetails.fiftyTwoWeekHigh?.toFixed(2)}</span>
                              </div>
                            )}
                            <div className="flex justify-between">
                              <span className={`text-[11px] ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>Volume</span>
                              <span className={`text-[11px] font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-300'}`}>{(stockDetails.volume / 1000000).toFixed(2)}M</span>
                            </div>
                            <div className="flex justify-between">
                              <span className={`text-[11px] ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>Exchange</span>
                              <span className={`text-[11px] font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-300'}`}>{stockDetails.exchangeName || 'NSE'}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className={`text-[11px] ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>Type</span>
                              <span className={`text-[11px] font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-300'}`}>{stockDetails.instrumentType}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {[1, 2, 3, 4].map(i => (
                              <div key={i} className="flex justify-between">
                                <div className={`h-3 w-16 rounded animate-pulse ${theme === 'light' ? 'bg-zinc-200' : 'bg-zinc-800'
                                  }`}></div>
                                <div className={`h-3 w-24 rounded animate-pulse ${theme === 'light' ? 'bg-zinc-200' : 'bg-zinc-800'
                                  }`}></div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* News Feed */}
                      <div className={`rounded-2xl p-4 ${theme === 'light'
                        ? 'bg-slate-50 border border-zinc-300'
                        : 'bg-black/20 border border-white/5'
                        }`}>
                        <div className={`text-[10px] font-mono uppercase tracking-widest mb-3 flex items-center gap-1.5 ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>
                          <Newspaper className="w-3 h-3" /> Latest News
                        </div>
                        {newsData.length > 0 ? (
                          <div className="space-y-2 max-h-[180px] overflow-y-auto pr-1 custom-scrollbar">
                            {newsData.slice(0, 5).map((news, idx) => (
                              <a
                                key={idx}
                                href={news.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block p-2.5 rounded-lg hover:bg-white/5 transition-colors group"
                              >
                                <div className={`text-[11px] group-hover:text-white line-clamp-2 leading-relaxed ${theme === 'light' ? 'text-black group-hover:text-black' : 'text-zinc-300 group-hover:text-white'
                                  }`}>
                                  {news.title}
                                </div>
                                <div className="flex items-center gap-2 mt-1.5">
                                  <span className={`text-[9px] font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-600'}`}>{news.publisher}</span>
                                  {news.publishedAt && (
                                    <span className={`text-[9px] font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-700'
                                      }`}>
                                      {new Date(news.publishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                                    </span>
                                  )}
                                  <ExternalLink className={`w-2.5 h-2.5 ml-auto ${theme === 'light'
                                    ? 'text-black group-hover:text-black'
                                    : 'text-zinc-700 group-hover:text-zinc-400'
                                    }`} />
                                </div>
                              </a>
                            ))}
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {[1, 2, 3].map(i => (
                              <div key={i} className="space-y-1.5">
                                <div className={`h-3 w-full rounded animate-pulse ${theme === 'light' ? 'bg-zinc-200' : 'bg-zinc-800'
                                  }`}></div>
                                <div className={`h-3 w-2/3 rounded animate-pulse ${theme === 'light' ? 'bg-zinc-200' : 'bg-zinc-800'
                                  }`}></div>
                                <div className={`h-2 w-20 rounded animate-pulse mt-1 ${theme === 'light' ? 'bg-zinc-300' : 'bg-zinc-800/50'
                                  }`}></div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Order Entry Panel */}
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="order-panel flex flex-col shrink-0 relative z-20 p-4 md:p-6 backdrop-blur-2xl"
                    style={{ borderLeft: '1px solid var(--border)', background: 'var(--glass-bg)' }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-b from-white/[0.02] to-transparent pointer-events-none"></div>
                    <div className="relative z-10 flex flex-col h-full">
                      <div className="flex items-center justify-between mb-8">
                        <h3 className={`text-sm font-mono uppercase tracking-widest ${theme === 'light' ? 'text-black' : 'text-zinc-400'
                          }`}>Terminal</h3>
                        <div className="w-2 h-2 rounded-full bg-[#00FF41] animate-pulse shadow-[0_0_10px_rgba(0,255,65,0.8)]"></div>
                      </div>

                      {/* Buy/Sell Toggle */}
                      <div className={`flex p-1 rounded-xl border mb-8 relative z-10 backdrop-blur-md shadow-inner ${theme === 'light'
                        ? 'bg-slate-100 border-zinc-300'
                        : 'bg-black/40 border-white/10'
                        }`}>
                        <button
                          onClick={() => setOrderSide('Buy')}
                          className={`relative flex-1 py-3 text-xs font-mono uppercase tracking-widest rounded-lg transition-colors duration-300 z-10 ${orderSide === 'Buy'
                            ? 'text-[#00FF41]'
                            : theme === 'light'
                              ? 'text-black hover:text-black'
                              : 'text-zinc-500 hover:text-zinc-300'
                            }`}
                        >
                          {orderSide === 'Buy' && (
                            <motion.div
                              layoutId="activeOrderSide"
                              className="absolute inset-0 bg-[#00FF41]/10 border border-[#00FF41]/30 rounded-lg shadow-[0_0_20px_rgba(0,255,65,0.15)] z-[-1]"
                              transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                            />
                          )}
                          Buy
                        </button>
                        <button
                          onClick={() => setOrderSide('Sell')}
                          className={`relative flex-1 py-3 text-xs font-mono uppercase tracking-widest rounded-lg transition-colors duration-300 z-10 ${orderSide === 'Sell'
                            ? 'text-rose-400'
                            : theme === 'light'
                              ? 'text-black hover:text-black'
                              : 'text-zinc-500 hover:text-zinc-300'
                            }`}
                        >
                          {orderSide === 'Sell' && (
                            <motion.div
                              layoutId="activeOrderSide"
                              className="absolute inset-0 bg-rose-500/10 border border-rose-500/30 rounded-lg shadow-[0_0_20px_rgba(244,63,94,0.15)] z-[-1]"
                              transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                            />
                          )}
                          Sell
                        </button>
                      </div>

                      {/* Order Type */}
                      <div className="mb-8 relative z-10">
                        <label className={`text-[10px] font-mono uppercase tracking-widest mb-3 block ${theme === 'light' ? 'text-black' : 'text-zinc-500'
                          }`}>Order Type</label>
                        <div className={`flex p-1 rounded-xl border relative backdrop-blur-md shadow-inner ${theme === 'light'
                          ? 'bg-slate-100 border-zinc-300'
                          : 'bg-black/40 border-white/10'
                          }`}>
                          <button
                            onClick={() => setOrderType('Market')}
                            className={`relative flex-1 py-2.5 text-xs font-mono rounded-lg transition-colors duration-300 z-10 ${orderType === 'Market'
                              ? theme === 'light'
                                ? 'text-black'
                                : 'text-white'
                              : theme === 'light'
                                ? 'text-black hover:text-black'
                                : 'text-zinc-500 hover:text-zinc-300'
                              }`}
                          >
                            {orderType === 'Market' && (
                              <motion.div
                                layoutId="activeOrderType"
                                className="absolute inset-0 bg-white/10 border border-white/20 rounded-lg shadow-[0_0_15px_rgba(255,255,255,0.05)] z-[-1]"
                                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                              />
                            )}
                            MKT
                          </button>
                          <button
                            onClick={() => setOrderType('Limit')}
                            className={`relative flex-1 py-2.5 text-xs font-mono rounded-lg transition-colors duration-300 z-10 ${orderType === 'Limit'
                              ? theme === 'light'
                                ? 'text-black'
                                : 'text-white'
                              : theme === 'light'
                                ? 'text-black hover:text-black'
                                : 'text-zinc-500 hover:text-zinc-300'
                              }`}
                          >
                            {orderType === 'Limit' && (
                              <motion.div
                                layoutId="activeOrderType"
                                className="absolute inset-0 bg-white/10 border border-white/20 rounded-lg shadow-[0_0_15px_rgba(255,255,255,0.05)] z-[-1]"
                                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                              />
                            )}
                            LMT
                          </button>
                        </div>
                      </div>

                      {/* Inputs */}
                      <div className="space-y-6 mb-8 relative z-10">
                        <motion.div whileTap={{ scale: 0.99 }}>
                          <label className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest mb-3 flex justify-between">
                            <span>Quantity</span>
                            <span className="text-zinc-600">Shares</span>
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={quantity}
                            onChange={(e) => setQuantity(e.target.value)}
                            className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-lg focus:outline-none focus:border-[#00FF41]/50 focus:shadow-[0_0_20px_rgba(0,255,65,0.15)] focus:bg-black/60 text-white font-mono transition-all duration-300 placeholder:text-zinc-700"
                            placeholder="0"
                          />
                        </motion.div>
                        <AnimatePresence>
                          {orderType === 'Limit' && (
                            <motion.div
                              initial={{ opacity: 0, height: 0, y: -10 }}
                              animate={{ opacity: 1, height: 'auto', y: 0 }}
                              exit={{ opacity: 0, height: 0, y: -10 }}
                              transition={{ duration: 0.3 }}
                              className="overflow-hidden"
                            >
                              <div className="pt-2">
                                <label className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest mb-3 flex justify-between">
                                  <span>Limit Price</span>
                                  <span className="text-zinc-600">INR</span>
                                </label>
                                <div className="relative">
                                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 font-mono">₹</span>
                                  <input
                                    type="number"
                                    defaultValue={selectedStock.price.toFixed(2)}
                                    className="w-full bg-black/40 border border-white/10 rounded-xl pl-8 pr-4 py-3 text-lg focus:outline-none focus:border-[#00FF41]/50 focus:shadow-[0_0_20px_rgba(0,255,65,0.15)] focus:bg-black/60 text-white font-mono transition-all duration-300"
                                  />
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Summary */}
                      <div className="mt-auto pt-6 border-t border-white/10 relative z-10">
                        <div className="flex justify-between items-center text-sm mb-3">
                          <span className="text-zinc-500 font-mono text-xs uppercase tracking-widest">Est. Cost</span>
                          <span className="font-mono text-white text-lg tracking-tight">₹{(parseFloat(quantity || '0') * selectedStock.price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm mb-8">
                          <span className="text-zinc-500 font-mono text-xs uppercase tracking-widest">Buying Power</span>
                          <span className="font-mono text-zinc-400">₹{portfolio.cash.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </div>

                        <motion.button
                          onClick={handleTrade}
                          whileHover={{ scale: 1.02, boxShadow: orderSide === 'Buy' ? '0 0 30px rgba(0,255,65,0.4)' : '0 0 30px rgba(244,63,94,0.4)' }}
                          whileTap={{ scale: 0.98 }}
                          className={`w-full py-4 rounded-xl font-mono uppercase tracking-widest text-sm transition-all duration-300 relative overflow-hidden group ${orderSide === 'Buy'
                            ? 'bg-[#00FF41] hover:bg-[#00FF41]/90 text-black shadow-[0_0_20px_rgba(0,255,65,0.3)]'
                            : 'bg-rose-500 hover:bg-rose-400 text-white shadow-[0_0_20px_rgba(244,63,94,0.3)]'
                            }`}
                        >
                          <span className="relative z-10 font-bold flex items-center justify-center gap-2">
                            {orderSide === 'Buy' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                            Execute {orderSide}
                          </span>
                          <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="portfolio"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="p-6 lg:p-10 h-full overflow-y-auto"
              >
                <div className="max-w-6xl mx-auto">
                  <div className="flex items-end justify-between mb-10">
                    <div>
                      <h2 className={`text-3xl font-bold tracking-tighter mb-2 ${theme === 'light' ? 'text-zinc-900' : 'text-white'}`}>Portfolio Overview</h2>
                      <p className="text-zinc-500 font-mono text-xs uppercase tracking-widest">Real-time valuation</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <button
                        onClick={exportPortfolioCSV}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all text-xs font-mono uppercase tracking-wider ${
                          theme === 'light'
                            ? 'bg-zinc-100 border-zinc-200 text-zinc-600 hover:bg-[#00FF41]/10 hover:border-[#00FF41]/30 hover:text-[#00FF41]'
                            : 'border-white/10 bg-white/5 text-zinc-400 hover:bg-[#00FF41]/10 hover:border-[#00FF41]/30 hover:text-[#00FF41]'
                        }`}
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV
                      </button>
                      <div className="text-right">
                        <div className={`text-[10px] font-mono uppercase tracking-widest mb-1 ${theme === 'light' ? 'text-black' : 'text-zinc-500'}`}>Total Portfolio Value</div>
                        <div className={`text-4xl font-mono font-light glow-text tracking-tight ${theme === 'light' ? 'text-black' : 'text-white'}`}>₹{totalPortfolioValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                        <div className={`text-[10px] font-mono uppercase tracking-widest mt-2 ${theme === 'light' ? 'text-zinc-600' : 'text-zinc-500'}`}>
                          Cash: ₹{portfolio.cash.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} + Positions: ₹{(totalPortfolioValue - portfolio.cash).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Summary Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                    <div className={`rounded-2xl p-6 relative overflow-hidden group transition-colors border ${
                      theme === 'light' ? 'bg-white border-zinc-200 shadow-sm hover:border-zinc-300' : 'bg-black/40 border-white/5 hover:border-white/10'
                    }`}>
                      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <Briefcase className={`w-16 h-16 ${theme === 'light' ? 'text-zinc-900' : 'text-white'}`} />
                      </div>
                      <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest mb-3">Invested Value</div>
                      <div className={`text-2xl font-mono ${theme === 'light' ? 'text-zinc-900' : 'text-white'}`}>₹{(totalPortfolioValue - portfolio.cash).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                    </div>
                    <div className={`rounded-2xl p-6 relative overflow-hidden group transition-colors border ${
                      theme === 'light' ? 'bg-white border-zinc-200 shadow-sm hover:border-zinc-300' : 'bg-black/40 border-white/5 hover:border-white/10'
                    }`}>
                      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <DollarSign className={`w-16 h-16 ${theme === 'light' ? 'text-zinc-900' : 'text-white'}`} />
                      </div>
                      <div className="text-[10px] text-zinc-500 font-mono uppercase tracking-widest mb-3">Available Cash</div>
                      <div className={`text-2xl font-mono ${theme === 'light' ? 'text-zinc-900' : 'text-white'}`}>₹{portfolio.cash.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                    </div>
                    <div className={`rounded-2xl p-6 relative overflow-hidden group border ${
                      totalPnL >= 0 
                        ? (theme === 'light' ? 'bg-emerald-50 border-emerald-200' : 'bg-[#00FF41]/10 border-[#00FF41]/20') 
                        : (theme === 'light' ? 'bg-rose-50 border-rose-200' : 'bg-rose-500/10 border-rose-500/20')
                    }`}>
                      <div className="absolute top-0 right-0 p-4 opacity-20">
                        {totalPnL >= 0 ? <TrendingUp className="w-16 h-16 text-[#00FF41]" /> : <TrendingDown className="w-16 h-16 text-rose-500" />}
                      </div>
                      <div className={`text-[10px] ${totalPnL >= 0 ? 'text-[#00FF41]/70' : 'text-rose-500/70'} font-mono uppercase tracking-widest mb-3`}>Total P&L</div>
                      <div className={`text-2xl font-mono ${totalPnL >= 0 ? 'text-[#00FF41] glow-accent' : 'text-rose-500 drop-shadow-[0_0_8px_rgba(244,63,94,0.5)]'} flex items-center gap-2`}>
                        {totalPnL >= 0 ? '+' : ''}₹{totalPnL.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        <span className={`text-sm opacity-80 ${theme === 'light' ? 'text-black' : ''}`}>({totalPnL >= 0 ? '+' : ''}{totalPnLPercent.toFixed(2)}%)</span>
                      </div>
                    </div>
                  </div>

                  {/* Positions Table */}
                  {/* Positions Table */}
                  <div className={`rounded-2xl overflow-hidden backdrop-blur-md border ${
                    theme === 'light' ? 'bg-white border-zinc-200 shadow-sm' : 'bg-black/40 border-white/5'
                  }`}>
                    <div className={`p-5 border-b ${
                      theme === 'light' ? 'border-zinc-200 bg-zinc-50/50' : 'border-white/5 bg-white/[0.02]'
                    }`}>
                      <h3 className={`font-mono text-sm uppercase tracking-widest ${theme === 'light' ? 'text-zinc-800' : 'text-zinc-300'}`}>Active Positions</h3>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[800px]">
                        <thead>
                          <tr className={`text-[10px] uppercase tracking-widest border-b ${
                            theme === 'light' ? 'text-zinc-500 border-zinc-200 bg-zinc-50' : 'text-zinc-500 border-white/5 bg-black/20'
                          }`}>
                            <th className="py-4 px-6 font-mono font-normal">Asset</th>
                            <th className="py-4 px-6 font-mono font-normal text-right">Shares</th>
                            <th className="py-4 px-6 font-mono font-normal text-right">Avg Cost</th>
                            <th className="py-4 px-6 font-mono font-normal text-right">MKT Price</th>
                            <th className="py-4 px-6 font-mono font-normal text-right">Total Value</th>
                            <th className="py-4 px-6 font-mono font-normal text-right">Unrealized P&L</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.entries(portfolio.positions).length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-12 text-center text-zinc-500 text-sm font-mono uppercase tracking-widest">
                                No open positions
                              </td>
                            </tr>
                          ) : (
                            Object.entries(portfolio.positions).map(([sym, pos]) => {
                              const stock = stocks.find(s => s.symbol === sym);
                              const currentPrice = stock?.price || 0;
                              const totalValue = pos.shares * currentPrice;
                              const totalCost = pos.shares * pos.avgCost;
                              const returnPct = ((totalValue - totalCost) / totalCost) * 100;
                              const returnAbs = totalValue - totalCost;

                              return (
                                <tr key={sym} className={`transition-colors border-b last:border-0 data-row ${
                                  theme === 'light' ? 'hover:bg-zinc-50 border-zinc-100' : 'hover:bg-white/[0.02] border-white/5'
                                }`}>
                                  <td className="py-5 px-6">
                                    <div className={`font-mono font-medium text-base ${theme === 'light' ? 'text-black' : 'text-white'}`}>{sym}</div>
                                    <div className={`text-[10px] uppercase tracking-widest mt-1 ${theme === 'light' ? 'text-zinc-500' : 'text-zinc-500'}`}>{stock?.name}</div>
                                  </td>
                                  <td className={`py-5 px-6 text-right font-mono text-base ${theme === 'light' ? 'text-black' : 'text-zinc-300'}`}>{pos.shares}</td>
                                  <td className={`py-5 px-6 text-right font-mono ${theme === 'light' ? 'text-black' : 'text-zinc-400'}`}>₹{pos.avgCost.toFixed(2)}</td>
                                  <td className={`py-5 px-6 text-right font-mono ${theme === 'light' ? 'text-black' : 'text-white'}`}>₹{currentPrice.toFixed(2)}</td>
                                  <td className={`py-5 px-6 text-right font-mono glow-text ${theme === 'light' ? 'text-black' : 'text-white'}`}>₹{totalValue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                  <td className="py-5 px-6 text-right">
                                    <div className={`font-mono text-base ${returnAbs >= 0 ? 'text-[#00FF41]' : 'text-rose-500'}`}>
                                      {returnAbs >= 0 ? '+' : ''}₹{returnAbs.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </div>
                                    <div className={`text-[10px] font-mono mt-1 ${returnPct >= 0 ? 'text-[#00FF41]/80' : 'text-rose-500/80'}`}>
                                      {returnPct >= 0 ? '+' : ''}{returnPct.toFixed(2)}%
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.main>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {isConfirmModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              transition={{ type: "spring", bounce: 0.3, duration: 0.5 }}
              className="bg-[#111111] border border-white/10 rounded-2xl p-8 max-w-md w-full shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>

              <div className="flex items-center gap-4 mb-6">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center ${orderSide === 'Buy' ? 'bg-[#00FF41]/20 text-[#00FF41]' : 'bg-rose-500/20 text-rose-500'}`}>
                  {orderSide === 'Buy' ? <TrendingUp className="w-6 h-6" /> : <TrendingDown className="w-6 h-6" />}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Confirm {orderSide} Order</h3>
                  <p className="text-zinc-500 font-mono text-xs uppercase tracking-widest">{orderType} Order</p>
                </div>
              </div>

              <div className="space-y-4 mb-8">
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                  <span className="text-zinc-400 font-mono text-xs uppercase tracking-widest">Asset</span>
                  <span className="font-mono text-white font-bold">{selectedStock.symbol}</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                  <span className="text-zinc-400 font-mono text-xs uppercase tracking-widest">Quantity</span>
                  <span className="font-mono text-white">{quantity} Shares</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-white/5">
                  <span className="text-zinc-400 font-mono text-xs uppercase tracking-widest">Price</span>
                  <span className="font-mono text-white">₹{selectedStock.price.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center py-3">
                  <span className="text-zinc-400 font-mono text-xs uppercase tracking-widest">Estimated {orderSide === 'Buy' ? 'Cost' : 'Credit'}</span>
                  <span className={`font-mono text-xl font-bold ${orderSide === 'Buy' ? 'text-[#00FF41]' : 'text-rose-400'}`}>
                    ₹{(parseFloat(quantity || '0') * selectedStock.price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setIsConfirmModalOpen(false)}
                  className="flex-1 py-3 rounded-xl font-mono uppercase tracking-widest text-sm text-zinc-400 hover:text-white hover:bg-white/5 transition-colors border border-white/10"
                >
                  Cancel
                </button>
                <button
                  onClick={executeTrade}
                  className={`flex-1 py-3 rounded-xl font-mono uppercase tracking-widest text-sm font-bold transition-all shadow-lg ${orderSide === 'Buy'
                    ? 'bg-[#00FF41] hover:bg-[#00FF41]/90 text-black shadow-[0_0_20px_rgba(0,255,65,0.3)]'
                    : 'bg-rose-500 hover:bg-rose-400 text-white shadow-[0_0_20px_rgba(244,63,94,0.3)]'
                    }`}
                >
                  Confirm
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========== SMART ADVISOR PANEL ========== */}
      <AnimatePresence>
        {activeTab === 'advisor' && (
          <motion.div
            key="advisor"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
            className="absolute inset-0 top-16 overflow-y-auto z-10 rounded-b-2xl"
            style={{ background: theme === 'light' ? 'rgba(255,255,255,0.97)' : 'rgba(10,10,10,0.97)' }}
          >
            <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">

              {/* Header card */}
              <div className="relative rounded-2xl overflow-hidden p-6" style={{ background: 'linear-gradient(135deg, #0a0a0a 0%, #111827 50%, #0a0a0a 100%)', border: '1px solid rgba(255,215,0,0.2)' }}>
                <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 70% 50%, rgba(255,215,0,0.08) 0%, transparent 70%)' }} />
                <div className="relative flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #FFD700, #FF8C00)' }}>
                        <Sparkles className="w-5 h-5 text-black" />
                      </div>
                      <div>
                        <h3 className="text-white text-xl font-bold">Smart Invest Advisor</h3>
                        <p className="text-zinc-400 text-sm">AI-powered stock recommendations for maximum returns</p>
                      </div>
                    </div>
                  </div>
                  <div className="text-right hidden sm:block">
                    <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-600">Powered by</div>
                    <div className="text-xs font-mono text-[#FFD700]/70">Technical Analysis + AI Scoring</div>
                  </div>
                </div>
              </div>

              {/* Input Section */}
              <div className={`rounded-2xl p-6 space-y-6 ${theme === 'light' ? 'bg-zinc-50 border border-zinc-200' : 'bg-white/[0.03] border border-white/[0.08]'}`}>

                {/* Amount + Timeline row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Amount */}
                  <div className="space-y-2">
                    <label className={`text-xs font-mono uppercase tracking-widest flex items-center gap-2 ${theme === 'light' ? 'text-zinc-500' : 'text-zinc-500'}`}>
                      <IndianRupee className="w-3 h-3" /> Investment Amount
                    </label>
                    <div className="relative">
                      <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-sm ${theme === 'light' ? 'text-zinc-400' : 'text-zinc-500'}`}>₹</span>
                      <input
                        type="number"
                        min="1000"
                        step="1000"
                        value={advisorAmount}
                        onChange={e => setAdvisorAmount(e.target.value)}
                        className={`w-full pl-8 pr-4 py-3 rounded-xl text-sm font-mono focus:outline-none transition-all border ${theme === 'light'
                          ? 'bg-white border-zinc-300 text-zinc-900 focus:border-[#FFD700] focus:shadow-[0_0_15px_rgba(255,215,0,0.1)]'
                          : 'bg-black/40 border-white/10 text-zinc-100 focus:border-[#FFD700]/50 focus:shadow-[0_0_15px_rgba(255,215,0,0.08)]'
                          }`}
                        placeholder="50000"
                      />
                    </div>
                    {parseFloat(advisorAmount) >= 1000 && (
                      <p className="text-[11px] text-zinc-500 font-mono">
                        ₹{parseFloat(advisorAmount).toLocaleString('en-IN')} available to invest
                      </p>
                    )}
                  </div>

                  {/* Timeline */}
                  <div className="space-y-2">
                    <label className={`text-xs font-mono uppercase tracking-widest flex items-center gap-2 ${theme === 'light' ? 'text-zinc-500' : 'text-zinc-500'}`}>
                      <Clock className="w-3 h-3" /> Investment Timeline
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {['1M', '3M', '6M', '1Y', '3Y', '5Y'].map(t => (
                        <button
                          key={t}
                          onClick={() => setAdvisorTimeline(t)}
                          className={`px-3 py-2 rounded-lg text-xs font-mono font-bold transition-all border ${advisorTimeline === t
                            ? 'bg-[#FFD700] text-black border-[#FFD700] shadow-[0_0_15px_rgba(255,215,0,0.3)]'
                            : theme === 'light'
                              ? 'bg-white border-zinc-200 text-zinc-500 hover:border-zinc-400'
                              : 'bg-white/5 border-white/10 text-zinc-400 hover:border-white/20 hover:text-zinc-200'
                            }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Risk Level */}
                <div className="space-y-2">
                  <label className={`text-xs font-mono uppercase tracking-widest flex items-center gap-2 ${theme === 'light' ? 'text-zinc-500' : 'text-zinc-500'}`}>
                    <Shield className="w-3 h-3" /> Risk Appetite
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { key: 'low', label: 'Low Risk', color: '#10B981' },
                      { key: 'medium', label: 'Medium Risk', color: '#3B82F6' },
                      { key: 'high', label: 'High Risk', color: '#F59E0B' },
                    ].map(r => (
                      <button
                        key={r.key}
                        onClick={() => setAdvisorRisk(r.key)}
                        className={`p-3 rounded-xl text-center flex items-center justify-center transition-all border ${advisorRisk === r.key
                          ? 'border-opacity-100 shadow-lg'
                          : theme === 'light' ? 'bg-white border-zinc-200 hover:border-zinc-300' : 'bg-white/[0.03] border-white/[0.06] hover:border-white/15'
                          }`}
                        style={advisorRisk === r.key ? { borderColor: r.color, boxShadow: `0 0 20px ${r.color}20`, background: `${r.color}10` } : {}}
                      >
                        <div className={`text-xs font-bold ${advisorRisk === r.key ? '' : theme === 'light' ? 'text-zinc-700' : 'text-zinc-300'}`} style={advisorRisk === r.key ? { color: r.color } : {}}>{r.label}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* CTA Button */}
                <button
                  onClick={fetchRecommendations}
                  disabled={isAnalyzing}
                  className="w-full py-4 rounded-xl font-bold text-sm uppercase tracking-widest transition-all flex items-center justify-center gap-3 relative overflow-hidden disabled:opacity-70"
                  style={{ background: isAnalyzing ? '#333' : 'linear-gradient(135deg, #FFD700, #FF8C00)', color: 'black', boxShadow: isAnalyzing ? 'none' : '0 0 30px rgba(255,215,0,0.3)' }}
                >
                  {isAnalyzing ? (
                    <><Loader2 className="w-5 h-5 animate-spin text-white" /><span className="text-white">Analyzing 100+ stocks across all sectorsâ€¦</span></>
                  ) : (
                    <><Sparkles className="w-5 h-5" />Analyze &amp; Recommend Best Stocks</>
                  )}
                </button>

                {advisorError && (
                  <div className="flex items-center gap-2 text-rose-400 text-sm bg-rose-500/10 border border-rose-500/20 rounded-xl px-4 py-3">
                    <AlertCircle className="w-4 h-4 shrink-0" />{advisorError}
                  </div>
                )}
              </div>

              {/* Results */}
              <AnimatePresence>
                {recommendations.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="space-y-4"
                  >
                    <div className="flex items-center gap-3">
                      <Trophy className={`w-5 h-5 text-[#FFD700]`} />
                      <h3 className={`font-bold text-lg ${theme === 'light' ? 'text-zinc-900' : 'text-white'}`}>Top 20 Picks for You</h3>
                      <span className="text-xs font-mono text-zinc-500 ml-auto">{advisorTimeline} timeline Â· {advisorRisk} risk</span>
                    </div>

                    <div className="grid gap-4">
                      {recommendations.map((rec, i) => {
                        const predColor = rec.prediction === 'Bullish' ? '#10B981' : rec.prediction === 'Bearish' ? '#F43F5E' : '#94A3B8';
                        const rankColors = ['#FFD700', '#C0C0C0', '#CD7F32', '#60A5FA', '#60A5FA', '#818CF8', '#818CF8', '#34D399', '#34D399', '#F472B6', '#F472B6', '#FB923C', '#FB923C', '#A78BFA', '#A78BFA', '#6EE7B7', '#6EE7B7', '#FCD34D', '#FCD34D', '#94A3B8'];
                        const estimatedProfit = rec.unitsToBuy * rec.currentPrice * (rec.estimatedReturn / 100);
                        const isPositive = rec.estimatedReturn >= 0;
                        return (
                          <motion.div
                            key={rec.symbol}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.08, duration: 0.4 }}
                            className={`rounded-2xl p-5 border transition-all hover:scale-[1.01] ${theme === 'light'
                              ? 'bg-white border-zinc-200 shadow-sm hover:shadow-md'
                              : 'bg-white/[0.03] border-white/[0.08] hover:border-white/15'
                              }`}
                          >
                            <div className="flex items-start gap-4">
                              {/* Rank badge */}
                              <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold text-sm"
                                style={{ background: `${rankColors[i]}20`, color: rankColors[i], border: `1px solid ${rankColors[i]}40` }}
                              >
                                #{i + 1}
                              </div>

                              {/* Main info */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-4 flex-wrap">
                                  <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className={`font-bold text-base ${theme === 'light' ? 'text-zinc-900' : 'text-white'}`}>{rec.name}</span>
                                      <span className="text-xs font-mono text-zinc-500 bg-zinc-500/10 px-2 py-0.5 rounded">{rec.symbol.replace('.NS', '')}</span>
                                      <span className="text-[10px] font-mono px-2 py-0.5 rounded" style={{ background: `${predColor}15`, color: predColor, border: `1px solid ${predColor}30` }}>
                                        {rec.prediction}
                                      </span>
                                    </div>
                                    <div className={`text-xs mt-0.5 ${theme === 'light' ? 'text-zinc-500' : 'text-zinc-500'}`}>{rec.sector} Â· NSE</div>
                                  </div>

                                  <div className="text-right shrink-0">
                                    <div className={`font-bold text-lg font-mono ${theme === 'light' ? 'text-zinc-900' : 'text-white'}`}>
                                      ₹{rec.currentPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                    </div>
                                    <div className={`text-xs font-mono ${rec.changePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                      {rec.changePercent >= 0 ? '+' : ''}{rec.changePercent.toFixed(2)}% today
                                    </div>
                                  </div>
                                </div>

                                {/* Stats row */}
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                                  <div className={`rounded-xl p-3 ${theme === 'light' ? 'bg-zinc-50 border border-zinc-100' : 'bg-white/[0.04] border border-white/[0.06]'}`}>
                                    <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-1">Est. Return</div>
                                    <div className={`font-bold text-sm font-mono ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                                      {isPositive ? '+' : ''}{rec.estimatedReturn.toFixed(1)}%
                                    </div>
                                  </div>
                                  <div className={`rounded-xl p-3 ${theme === 'light' ? 'bg-zinc-50 border border-zinc-100' : 'bg-white/[0.04] border border-white/[0.06]'}`}>
                                    <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-1">Units</div>
                                    <div className={`font-bold text-sm font-mono ${theme === 'light' ? 'text-zinc-800' : 'text-zinc-200'}`}>
                                      {rec.unitsToBuy > 0 ? rec.unitsToBuy : '<1'} shares
                                    </div>
                                  </div>
                                  <div className={`rounded-xl p-3 ${theme === 'light' ? 'bg-zinc-50 border border-zinc-100' : 'bg-white/[0.04] border border-white/[0.06]'}`}>
                                    <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-1">Confidence</div>
                                    <div className="flex items-center gap-2 mt-1">
                                      <div className="flex-1 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                                        <div className="h-full rounded-full" style={{ width: `${rec.confidence}%`, background: predColor }} />
                                      </div>
                                      <span className={`text-xs font-mono ${theme === 'light' ? 'text-zinc-700' : 'text-zinc-300'}`}>{rec.confidence}%</span>
                                    </div>
                                  </div>
                                  <div className={`rounded-xl p-3 ${isPositive ? 'bg-emerald-500/5 border border-emerald-500/15' : 'bg-rose-500/5 border border-rose-500/15'}`}>
                                    <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mb-1">Est. Profit</div>
                                    <div className={`font-bold text-sm font-mono ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                                      {isPositive ? '+' : ''}₹{Math.abs(estimatedProfit).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                                    </div>
                                  </div>
                                </div>

                                {/* Action button */}
                                <div className="flex justify-end mt-4">
                                  <button
                                    onClick={() => {
                                      setSelectedSymbol(rec.symbol);
                                      setActiveTab('trade');
                                    }}
                                    className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all border hover:scale-105"
                                    style={{ borderColor: predColor + '40', color: predColor, background: predColor + '10' }}
                                  >
                                    <Eye className="w-3.5 h-3.5" /> View Chart
                                  </button>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>

                    {/* Disclaimer */}
                    <div className={`text-[11px] font-mono rounded-xl px-4 py-3 ${theme === 'light' ? 'bg-amber-50 border border-amber-200 text-amber-700' : 'bg-amber-500/5 border border-amber-500/15 text-amber-500/70'}`}>
                      âš ï¸ Recommendations are based on technical analysis only. Past performance does not guarantee future results. Please consult a SEBI-registered advisor before investing.
                    </div>
                  </motion.div>
                )}

                {hasAnalyzed && recommendations.length === 0 && !isAnalyzing && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={`rounded-2xl p-8 text-center border ${theme === 'light' ? 'bg-zinc-50 border-zinc-200' : 'bg-white/[0.02] border-white/[0.06]'}`}
                  >
                    <AlertCircle className="w-10 h-10 text-zinc-500 mx-auto mb-3" />
                    <p className={`text-sm ${theme === 'light' ? 'text-zinc-500' : 'text-zinc-500'}`}>No stocks matched your risk criteria. Try selecting a higher risk level.</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

