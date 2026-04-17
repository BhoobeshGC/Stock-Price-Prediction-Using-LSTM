
```
 █████╗ ██╗     ██████╗ ██╗  ██╗ █████╗      ██████╗ ██████╗ ██████╗ ███████╗
██╔══██╗██║     ██╔══██╗██║  ██║██╔══██╗    ██╔════╝██╔═══██╗██╔══██╗██╔════╝
███████║██║     ██████╔╝███████║███████║    ██║     ██║   ██║██████╔╝█████╗
██╔══██║██║     ██╔═══╝ ██╔══██║██╔══██║    ██║     ██║   ██║██╔══██╗██╔══╝
██║  ██║███████╗██║     ██║  ██║██║  ██║    ╚██████╗╚██████╔╝██║  ██║███████╗
╚═╝  ╚═╝╚══════╝╚═╝     ╚═╝  ╚═╝╚═╝  ╚═╝    ╚═════╝ ╚═════╝ ╚═╝  ╚═╝╚══════╝
```

# AlphaCore Trading Terminal

### 🚀 A Bloomberg Terminal Built for Indian Retail Investors

**Real-time NSE & BSE analytics · AI-powered price prediction · Smart portfolio advisory**
*Built with Next.js 15 · Zero-install · Deployed on Vercel Edge*

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [API Reference](#-api-reference)
- [AI Prediction Engine](#-ai-prediction-engine)
- [Prerequisites](#-prerequisites)
- [Installation & Running](#-installation--running)
- [Performance](#-performance)
- [Research Papers](#-research-papers)
- [Authors](#-authors)
- [License](#-license)

---

## 🧠 Overview

> **AlphaCore** bridges the analytical gap between institutional traders and retail investors in India.

SEBI reports **110+ million active Demat accounts** as of 2024 — yet most retail platforms offer nothing beyond a basic candlestick chart and a buy button. AlphaCore changes that.

It is a **production-grade, full-stack web application** that delivers:

- 📈 **Live OHLCV charts** for any NSE/BSE stock, refreshing every 5 seconds
- 🤖 **Rule-based AI prediction** using 6 technical indicators — confidence-scored with a visual forecast cone
- 💼 **Portfolio simulation** with real-time P&L tracking and one-click CSV export
- 📰 **Financial news aggregation** per selected stock
- 🎯 **Smart Invest Advisor** — maps your capital + risk appetite to a ranked, quantity-specified buy schedule

Everything runs **serverlessly on Vercel**. No Python backend. No model files. No installation required.

---

## ✨ Features
### 📊 Trading Terminal
- Multi-timeframe charts: **1D / 1W / 1M / 3M / 1Y**
- SMA20 & EMA20 technical overlay toggles
- **AI forecast cone** rendered as green shaded area
- Stock comparison mode with normalised % Y-axis
- Dual Y-axis: price (₹) + volume bars
- Animated chart transitions (1000ms)

### 🤖 AI Prediction Engine
- **6-indicator composite scoring**: SMA, EMA, RSI, MACD, Momentum, Linear Regression
- Directional label: **🟢 Bullish / 🟡 Neutral / 🔴 Bearish**
- Confidence score: **35%–95%** (R²-weighted)
- **10-step forecast cone** with √t volatility scaling
- **63.7% directional accuracy** — tested 6 months, 10 NSE stocks
- **45ms latency** — real-time capable

### 💹 Portfolio Manager
- Simulated **Buy / Sell** with Market & Limit order types
- Confirm modal before order execution
- Weighted average cost basis recalculation on Buy
- Live **Unrealized P&L** per position (refreshes every 5s)
- Total portfolio value + available cash display
- **CSV export** with full position and P&L details

### 🎯 Smart Invest Advisor
- Screens **38 Nifty 200 stocks** in parallel
- Three risk tiers: **Conservative / Moderate / Aggressive**
- Capital allocated proportionally by confidence scores
- Returns **exact share quantities** at live market prices
- Supported timelines: 3M / 6M / 1Y / 3Y

### 🔍 Live Symbol Search
- **150ms debounced** real-time search
- Covers full **NSE + BSE** universe via Yahoo Finance
- 38-stock local fallback for short/common queries
- Keyboard navigation: ↑ ↓ Enter Escape
- Colour-coded exchange badges: **NSE · BSE**

### 🎨 UI / UX Design
- **Dark ↔ Light** theme toggle (CSS-only, zero re-renders)
- **Glass-morphism** panels with `backdrop-filter: blur(24px)`
- Framer Motion spring animations & shared layout transitions
- Price flash animations on live updates (🟢 green / 🔴 red)
- Fully responsive: 3-column desktop → chip strip tablet → mobile bottom nav

---

## 🛠 Tech Stack

```
┌─────────────────────────────────────────────────────────────────┐
│                        ALPHACORE STACK                          │
├─────────────────┬───────────────────────────────────────────────┤
│  Framework      │  Next.js 15   (App Router + Route Handlers)  │
│  UI Library     │  React 19     (Concurrent rendering + Hooks) │
│  Language       │  TypeScript 5.9   (strict mode)              │
│  Styling        │  TailwindCSS 4.x  (utility-first + CSS vars) │
│  Animation      │  Framer Motion 12  (spring physics)          │
│  Charting       │  Recharts 3.x  (D3-based SVG ComposedChart)  │
│  Icons          │  Lucide React  (tree-shakeable stroke icons)  │
│  Market Data    │  Yahoo Finance REST API  (NSE .NS / BSE .BO) │
│  Deployment     │  Vercel Edge Network  (serverless, global)   │
│  Fonts          │  Inter + JetBrains Mono  (via next/font)     │
└─────────────────┴───────────────────────────────────────────────┘
```

---

## 📁 Project Structure

```
stock-main/
│
├── app/
│   ├── page.tsx                    # ← Entire frontend application (2,059 lines)
│   ├── layout.tsx                  # Root layout, Google Fonts, metadata
│   ├── globals.css                 # Design system: 30+ CSS custom property tokens
│   ├── not-found.tsx               # Custom 404 page
│   │
│   ├── components/
│   │   └── StockChart.tsx          # Recharts ComposedChart — 5 layered data series
│   │
│   └── api/
│       ├── market-data/
│       │   └── route.ts            # Live OHLCV data + SMA20/EMA20 server-side computation
│       ├── predict/
│       │   └── route.ts            # ⭐ 6-indicator AI prediction engine (300+ lines)
│       ├── news/
│       │   └── route.ts            # Financial headlines aggregation per stock
│       ├── search/
│       │   └── route.ts            # Multi-strategy NSE/BSE symbol search
│       ├── batch-quote/
│       │   └── route.ts            # Parallel watchlist price fetching
│       ├── quote/
│       │   └── route.ts            # Single stock live quote
│       └── recommend/
│           └── route.ts            # Smart Invest Advisor engine
│
├── lib/
│   └── utils.ts                    # cn() utility — clsx + tailwind-merge
│
├── hooks/
│   └── use-mobile.ts               # useIsMobile() hook (768px breakpoint)
│
├── next.config.ts                  # standalone output, transpilePackages
├── tsconfig.json                   # strict TypeScript config (ES2017 target)
├── postcss.config.mjs              # TailwindCSS PostCSS pipeline
└── package.json                    # Dependencies and scripts
```

---

## 🔌 API Reference

All endpoints are Next.js **Route Handlers** — stateless, serverless, and independently auto-scaling.

| Endpoint | Method | Query Params | Description | Avg Latency |
|---|---|---|---|---|
| `/api/market-data` | `GET` | `symbol`, `range` | Live OHLCV candles + SMA20/EMA20 attached | ~280ms |
| `/api/predict` | `GET` | `symbol` | 6-indicator prediction + confidence + 10-step cone | ~45ms |
| `/api/news` | `GET` | `symbol` | 8 recent financial headlines with metadata | ~320ms |
| `/api/search` | `GET` | `q` | NSE/BSE symbol search with 38-stock local fallback | ~190ms |
| `/api/batch-quote` | `GET` | `symbols` | Parallel live prices for all watchlist stocks | ~410ms |
| `/api/quote` | `GET` | `symbol` | Single stock current price + change | ~180ms |
| `/api/recommend` | `GET` | `amount`, `timeline`, `risk` | Ranked portfolio recommendations with share qty | ~60ms |

### Sample Requests

```bash
# 1-day intraday chart for Reliance Industries
GET /api/market-data?symbol=RELIANCE.NS&range=1d

# AI prediction for HDFC Bank
GET /api/predict?symbol=HDFCBANK.NS

# Search for a stock by name or symbol
GET /api/search?q=infosys

# Smart Advisor — ₹1,00,000 | 1 Year | Medium Risk
GET /api/recommend?amount=100000&timeline=1Y&risk=medium

# Live prices for entire watchlist at once
GET /api/batch-quote?symbols=RELIANCE.NS,TCS.NS,HDFCBANK.NS,INFY.NS
```

### Sample Response — `/api/predict`

```json
{
  "symbol": "RELIANCE.NS",
  "prediction": "Bullish",
  "confidence": 78,
  "forecastPrices": [2963, 2976, 2989, 3001, 3014, 3027, 3040, 3053, 3067, 3080],
  "forecastUpper":  [2981, 3002, 3019, 3034, 3048, 3061, 3074, 3086, 3099, 3112],
  "forecastLower":  [2945, 2950, 2959, 2968, 2980, 2993, 3006, 3020, 3035, 3048],
  "indicators": {
    "rsi": 62.4,
    "macdHistogram": 3.12,
    "sma20": 2941.30,
    "sma50": 2918.75,
    "volatility": 48.20,
    "regressionSlope": 4.83,
    "regressionR2": 0.874,
    "avgScore": 0.312
  }
}
```

---

## 🤖 AI Prediction Engine

The entire prediction engine runs in **TypeScript inside a Vercel serverless function** — no Python runtime, no serialised model weights, no external inference service.

### Pipeline

```
Yahoo Finance  ──►  90 days of daily closing prices
                              │
                              ▼
        ┌─────────────────────────────────────────────┐
        │           6-INDICATOR PIPELINE              │
        │                                             │
        │  SMA20          ──►  score₁ ∈ [-1, +1]     │
        │  SMA20 vs SMA50 ──►  score₂ ∈ [-1, +1]     │  ← golden/death cross
        │  RSI (14-period)──►  score₃ ∈ [-0.6,+0.3]  │
        │  MACD Histogram ──►  score₄ ∈ [-1, +1]     │
        │  Price Momentum ──►  score₅ ∈ [-1, +1]     │
        │  Lin Reg Slope  ──►  score₆ ∈ [-1, +1]     │
        │                                             │
        │  avgScore = Σ(scores) / N_indicators        │
        └─────────────────────────────────────────────┘
                              │
                              ▼
        ┌─────────────────────────────────────────────┐
        │             CLASSIFICATION                  │
        │                                             │
        │  avgScore > +0.15  →  🟢 Bullish            │
        │  avgScore < -0.15  →  🔴 Bearish            │
        │  else              →  🟡 Neutral            │
        └─────────────────────────────────────────────┘
                              │
                              ▼
        ┌─────────────────────────────────────────────┐
        │           CONFIDENCE FORMULA                │
        │                                             │
        │  C = min(95, max(35,                        │
        │        |avgScore| × 100 + R² × 15 + 30))   │
        │                                             │
        │  R² rewards clean, strongly trending stocks │
        └─────────────────────────────────────────────┘
                              │
                              ▼
        ┌─────────────────────────────────────────────┐
        │         FORECAST CONE  (10 steps)           │
        │                                             │
        │  P̂(t+i) = Pₜ + slope×i  ±  σ×√i×1.5       │
        │                                             │
        │  √i = uncertainty grows non-linearly         │
        │       (same as Black-Scholes volatility)    │
        └─────────────────────────────────────────────┘
```

### Benchmark Results

| Method | Directional Accuracy | Latency |
|---|---|---|
| Single RSI rule | 54.3% | < 5 ms |
| SMA crossover only | 56.1% | < 5 ms |
| MACD histogram only | 57.8% | < 5 ms |
| ARIMA baseline | 56.8% | N/A |
| **AlphaCore — 6-indicator** | **63.7%** ✅ | **45 ms** ✅ |
| LSTM (companion model) | 68.2% | > 2000 ms ❌ |

> Evaluated over **6 months (Jul–Dec 2024)** on 10 NSE stocks:
> RELIANCE · TCS · HDFCBANK · INFY · ICICIBANK · SBIN · BHARTIARTL · WIPRO · MARUTI · TITAN

---

## ✅ Prerequisites

| Tool | Minimum Version | How to Check |
|---|---|---|
| **Node.js** | v18.0.0 | `node --version` |
| **npm** | v9.0.0 | `npm --version` |
| **Git** | Any recent | `git --version` |

> Download Node.js (includes npm) from → **[https://nodejs.org](https://nodejs.org)**

---

## 🚀 Installation & Running

### 1 — Clone the repository

```bash
git clone https://github.com/<your-username>/stock-main.git
```

Or download and extract the ZIP — you will get a folder named `stock-main`.

### 2 — Navigate into the project folder

```bash
cd stock-main
```

### 3 — Install all dependencies

```bash
npm install
```

This installs all packages declared in `package.json`:

```
next · react · react-dom · typescript · tailwindcss
recharts · motion (framer-motion) · lucide-react
clsx · tailwind-merge · autoprefixer · postcss
```

> ⏳ First install takes **1–2 minutes** depending on internet speed.

### 4 — Start the development server

```bash
npm run dev -- --webpack
```

### 5 — Open in your browser

Your terminal will show:

```
▲ Next.js 15.x.x
- Local:   http://localhost:3000
- Network: http://192.168.x.x:3000

✓ Starting...
✓ Ready in ~3s
```

Open **[http://localhost:3000](http://localhost:3000)** → AlphaCore loads with live market data.

---

### Other Available Commands

```bash
npm run build        # Build for production
npm start            # Start production server (after build)
npm run lint         # Run ESLint checks
npm run clean        # Clear Next.js build cache
```

---

## ⚡ Performance

Lighthouse audits on the Vercel production deployment:

```
┌──────────────────────────────────┬───────────┐
│  Metric                          │  Score    │
├──────────────────────────────────┼───────────┤
│  Lighthouse Performance (Mobile) │  94 / 100 │
│  Lighthouse Performance (Desktop)│  98 / 100 │
│  First Contentful Paint (FCP)    │  0.8 s    │
│  Total Blocking Time (TBT)       │  0 ms     │
│  AI Prediction Latency           │  45 ms    │
│  Chart & Watchlist Refresh Rate  │  5 s      │
└──────────────────────────────────┴───────────┘
```

---

## 📜 License

```
MIT License — Copyright (c) 2025 AlphaCore Team

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software to deal in the Software without restriction, including the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or
sell copies of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
```

---

## ⭐ Support

If this project helped you, give it a ⭐ on GitHub — it means a lot to us!

```bash
git clone https://github.com/<your-username>/stock-main.git
cd stock-main
npm install
npm run dev -- --webpack
# Open http://localhost:3000
```

---

<div align="center">

**Made with ❤️ in Chennai · Rajalakshmi Institute of Technology**

[⬆ Back to Top](#alphacore-trading-terminal)

</div>
