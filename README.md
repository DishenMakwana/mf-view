# 📊 MF View — Portfolio Valuation Explorer

A client-side web application for exploring and analyzing mutual fund portfolio valuations with interactive visualizations, filtering, and XLSX file upload capabilities.

> **No backend, no database, no secrets.** Everything runs in your browser.

---

## ✨ Features

- **Upload & Parse** — Drop in an XLSX Portfolio Valuation Report; data is parsed entirely in the browser
- **Auto-calculated metrics** — XIRR (Newton-Raphson), CAGR, Absolute Return %, Portfolio Weight %, Gain Weight %
- **Interactive Dashboard**
  - Hero panel: total value, invested amount, total gain
  - Allocation pie chart (Equity / Hybrid / Debt)
  - Return map scatter plot (weight vs CAGR, bubble size = value)
  - Top schemes bar chart (sort by value or gain)
  - Family portfolio ribbons per owner
  - Fully searchable & sortable holdings table
- **Real-time filters** — by owner, category (Equity/Hybrid/Debt), and full-text search
- **Indian currency formatting** — ₹Cr / ₹L / ₹K
- **Graceful empty state** — upload prompt shown when no data is loaded

---

## 🗂️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| UI | React 19 |
| Language | TypeScript 6 (strict) |
| Charts | Recharts 3 |
| File Parsing | xlsx 0.18 |
| Icons | lucide-react |
| Fonts | Fraunces (serif) + Spline Sans |
| Styling | Plain CSS with CSS variables |

---

## 🚀 Local Setup

### Prerequisites

- **Node.js** 18 or later — [download](https://nodejs.org)
- **npm** (bundled with Node.js)

Verify your versions:

```bash
node -v   # v18.0.0 or higher
npm -v    # 9.0.0 or higher
```

### Installation

```bash
# 1. Clone the repository
git clone git@github.com:DishenMakwana/mf-view.git
cd mf-view

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> No `.env` file needed — the app has zero external dependencies.

---

## 📜 Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with hot reload |
| `npm run build` | Create an optimised production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint checks |

---

## 📁 Project Structure

```
├── app/
│   ├── layout.tsx          # Root HTML layout & metadata
│   ├── page.tsx            # Home page entry point
│   └── globals.css         # Global styles & CSS variables
└── src/
    ├── components/
    │   └── SuspenseLoader/ # Skeleton while page hydrates
    └── features/
        └── portfolio/
            ├── components/
            │   └── PortfolioExplorer.tsx  # Main dashboard UI
            ├── data/
            │   └── empty-portfolio-data.ts
            ├── helpers/
            │   ├── format.ts        # Currency / percent formatters
            │   ├── parseWorkbook.ts # XLSX parsing & data extraction
            │   └── xirr.ts          # XIRR via Newton-Raphson
            ├── types/
            │   └── portfolio.ts     # TypeScript interfaces
            └── index.ts             # Barrel export
```

### Path Aliases

| Alias | Resolves to |
|-------|-------------|
| `@/*` | `src/*` |
| `~types/*` | `src/types/*` |
| `~components/*` | `src/components/*` |
| `~features/*` | `src/features/*` |

---

## 🧮 How It Works

1. **Upload** — Select an XLSX file (Portfolio Valuation Report format)
2. **Parse** — The `parseWorkbook` helper extracts holdings, owners, NAVs, and transaction dates
3. **Calculate** — XIRR, CAGR, absolute return, and weight percentages are computed in-browser
4. **Explore** — Filter by owner/category, search, sort columns, and read the charts

All data lives in React component state and is cleared on page refresh.

---

## 🚢 Deployment

### Vercel (recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

### Any Node.js host

```bash
npm run build
npm start          # Listens on port 3000 by default
```

### Static Export *(optional — requires Next.js config change)*

The project is not currently configured for static export, but can be enabled by adding `output: 'export'` to `next.config.ts`.

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/my-change`
3. Commit your changes: `git commit -m "feat: my change"`
4. Push and open a Pull Request

---

## 📄 License

MIT
