'use client';

import {
  ComposedChart,
  Line,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface StockChartProps {
  chartData: any[];
  showIndicators?: boolean;
  compareData?: any[] | null;
  compareSymbol?: string | null;
  theme?: 'dark' | 'light';
}

export default function StockChart({ chartData, showIndicators = false, compareData, compareSymbol, theme = 'dark' }: StockChartProps) {
  // Calculate volume max for scaling
  const maxVolume = Math.max(...chartData.map(d => d.volume || 0), 1);

  // Merge comparison data into chart data (normalized %)
  let mergedData = chartData;
  if (compareData && compareData.length > 0) {
    const basePrice = chartData.find(d => d.price !== null)?.price || 1;
    const compareBasePrice = compareData[0]?.price || 1;

    mergedData = chartData.map((d, i) => {
      const comparePoint = compareData[Math.min(i, compareData.length - 1)];
      return {
        ...d,
        comparePrice: comparePoint ? comparePoint.price : null,
        // For normalized overlay - show % change from start
        priceNorm: d.price ? ((d.price / basePrice) - 1) * 100 : null,
        compareNorm: comparePoint?.price ? ((comparePoint.price / compareBasePrice) - 1) * 100 : null,
      };
    });
  }

  // If comparison active, use normalized Y axis
  const isComparing = compareData && compareData.length > 0;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={mergedData} margin={{ top: 40, right: 0, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="colorCone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#00FF41" stopOpacity={0.2} />
            <stop offset="95%" stopColor="#00FF41" stopOpacity={0.01} />
          </linearGradient>
          <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#00FF41" />
            <stop offset="100%" stopColor="#0096FF" />
          </linearGradient>
          <linearGradient id="volumeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0096FF" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#0096FF" stopOpacity={0.05} />
          </linearGradient>
          <linearGradient id="compareGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="2 2" stroke={theme === 'light' ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'} vertical={false} />
        <XAxis dataKey="time" stroke={theme === 'light' ? '#000000' : 'rgba(255,255,255,0.3)'} fontSize={11} tickLine={false} axisLine={false} minTickGap={30} fontFamily="var(--font-mono)" />

        {isComparing ? (
          // Normalized % change Y axis for comparison mode
          <YAxis
            yAxisId="price"
            domain={['auto', 'auto']}
            stroke={theme === 'light' ? '#000000' : 'rgba(255,255,255,0.3)'}
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(val) => `${val > 0 ? '+' : ''}${val.toFixed(1)}%`}
            fontFamily="var(--font-mono)"
          />
        ) : (
          <YAxis
            yAxisId="price"
            domain={['auto', 'auto']}
            stroke={theme === 'light' ? '#000000' : 'rgba(255,255,255,0.3)'}
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(val) => `₹${val}`}
            fontFamily="var(--font-mono)"
          />
        )}

        <YAxis
          yAxisId="volume"
          orientation="right"
          domain={[0, maxVolume * 5]}
          hide={true}
        />
        <Tooltip
          contentStyle={theme === 'light' ? { backgroundColor: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(10px)', border: '1px solid rgba(0,0,0,0.1)', borderRadius: '8px', color: '#000', fontSize: '12px', fontFamily: 'var(--font-mono)' } : { backgroundColor: 'rgba(10,10,10,0.9)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff', fontSize: '12px', fontFamily: 'var(--font-mono)' }}
          itemStyle={theme === 'light' ? { color: '#000' } : { color: '#fff' }}
          labelStyle={theme === 'light' ? { color: 'rgba(0,0,0,0.5)', marginBottom: '4px' } : { color: 'rgba(255,255,255,0.5)', marginBottom: '4px' }}
          formatter={(value: any, name: any) => {
            if (name === 'volume') return [(value / 1000).toFixed(0) + 'K', 'Volume'];
            if (name === 'price') return ['₹' + value, 'Price'];
            if (name === 'priceNorm') return [value?.toFixed(2) + '%', 'Primary'];
            if (name === 'compareNorm') return [value?.toFixed(2) + '%', compareSymbol || 'Compare'];
            if (name === 'comparePrice') return ['₹' + value, compareSymbol || 'Compare'];
            if (name === 'ai_mean') return ['₹' + value, 'AI Forecast'];
            if (name === 'sma20') return ['₹' + value, 'SMA 20'];
            if (name === 'ema20') return ['₹' + value, 'EMA 20'];
            return [value, name];
          }}
        />
        {/* Volume Bars */}
        <Bar
          yAxisId="volume"
          dataKey="volume"
          fill="url(#volumeGrad)"
          isAnimationActive={true}
          animationDuration={800}
          radius={[2, 2, 0, 0]}
        />

        {isComparing ? (
          <>
            {/* Normalized comparison lines */}
            <Line yAxisId="price" type="monotone" dataKey="priceNorm" stroke="url(#lineGrad)" strokeWidth={2.5} dot={false} isAnimationActive={true} animationDuration={1000} />
            <Line yAxisId="price" type="monotone" dataKey="compareNorm" stroke="url(#compareGrad)" strokeWidth={2.5} dot={false} isAnimationActive={true} animationDuration={1000} />
          </>
        ) : (
          <>
            {/* Confidence Cone */}
            <Area yAxisId="price" type="monotone" dataKey="ai_range" stroke="none" fill="url(#colorCone)" isAnimationActive={true} animationDuration={1000} />
            {/* Actual Price */}
            <Line yAxisId="price" type="monotone" dataKey="price" stroke="url(#lineGrad)" strokeWidth={2.5} dot={false} isAnimationActive={true} animationDuration={1000} />
            {/* AI Mean Prediction */}
            <Line yAxisId="price" type="monotone" dataKey="ai_mean" stroke="#00FF41" strokeWidth={2} strokeDasharray="4 4" dot={false} isAnimationActive={true} animationDuration={1000} />
            {/* Technical Indicators */}
            {showIndicators && (
              <>
                <Line yAxisId="price" type="monotone" dataKey="sma20" stroke="#f59e0b" strokeWidth={1.5} dot={false} isAnimationActive={true} animationDuration={800} strokeOpacity={0.8} />
                <Line yAxisId="price" type="monotone" dataKey="ema20" stroke="#a855f7" strokeWidth={1.5} dot={false} isAnimationActive={true} animationDuration={800} strokeOpacity={0.8} />
              </>
            )}
          </>
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
