"use client";

import {
  ArrowDownUp,
  AlertCircle,
  BarChart3,
  CircleDollarSign,
  Filter,
  Gauge,
  Layers3,
  LineChart,
  RotateCcw,
  Search,
  Sparkles,
  TrendingUp,
  UploadCloud,
  Users,
  WalletCards,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import React, { useCallback, useMemo, useState } from "react";

import {
  formatCompactCurrency,
  formatCurrency,
  formatNumber,
  formatPercent,
  initials,
} from "@/features/portfolio/helpers/format";
import { parsePortfolioWorkbook } from "@/features/portfolio/helpers/parseWorkbook";
import type {
  PortfolioAggregate,
  PortfolioData,
  PortfolioHolding,
} from "@/features/portfolio/types/portfolio";

interface PortfolioExplorerProps {
  data: PortfolioData;
}

type SortKey = "currentValue" | "gain" | "cagr" | "xirr" | "absoluteReturn" | "holdingDays";
type RankMode = "value" | "gain";

const categoryColors: Record<string, string> = {
  Equity: "var(--sage-700)",
  Hybrid: "var(--melon-600)",
  Debt: "var(--ink)",
  Other: "var(--lilac-600)",
};

const ownerPalette = [
  "var(--sage-700)",
  "var(--melon-600)",
  "var(--lilac-600)",
  "var(--clay-700)",
  "var(--aqua-700)",
  "var(--rose-700)",
  "var(--olive-700)",
  "var(--ink-soft)",
  "var(--sand-800)",
];

const emptyAggregate: PortfolioAggregate = {
  name: "No data",
  count: 0,
  purchaseValue: 0,
  currentValue: 0,
  gain: 0,
  absoluteReturn: 0,
  cagr: 0,
  xirr: 0,
  holdingDays: 0,
  portfolioWeight: 0,
  gainWeight: 0,
};

const emptyHolding: PortfolioHolding = {
  owner: "No data",
  pan: "",
  category: "Other",
  scheme: "Upload XLSX to view holdings",
  folioNo: "",
  balanceUnits: 0,
  purchaseNav: 0,
  purchaseValue: 0,
  currentNav: 0,
  currentValue: 0,
  dividend: 0,
  gain: 0,
  holdingDays: 0,
  absoluteReturn: 0,
  cagr: 0,
  xirr: 0,
  comments: "",
  portfolioWeight: 0,
  gainWeight: 0,
};

function uniqueValues(items: PortfolioHolding[], key: keyof PortfolioHolding): string[] {
  return Array.from(new Set(items.map((item) => String(item[key])))).sort();
}

function insightLabel(holding: PortfolioHolding): string {
  if (holding.absoluteReturn >= 120) return "multibagger";
  if (holding.cagr >= 20) return "fast compounding";
  if (holding.holdingDays <= 180) return "new position";
  if (holding.absoluteReturn <= 5) return "watch closely";
  return "steady";
}

function chartTooltipValue(value: unknown): string {
  return typeof value === "number" ? formatCompactCurrency(value) : String(value ?? "");
}

function ReturnMapTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload?: PortfolioAggregate }>;
}) {
  const owner = payload?.[0]?.payload;

  if (!active || !owner) return null;

  return (
    <div className="map-tooltip">
      <strong>{owner.name}</strong>
      <span>CAGR: {formatPercent(owner.cagr)}</span>
      <span>Weight: {formatPercent(owner.portfolioWeight)}</span>
      <span>Current value: {formatCompactCurrency(owner.currentValue)}</span>
    </div>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <article className="stat-tile">
      <Icon aria-hidden="true" size={18} />
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

function OwnerRibbon({ owner, index }: { owner: PortfolioAggregate; index: number }) {
  return (
    <article className="owner-ribbon" style={{ "--ribbon": ownerPalette[index % ownerPalette.length] } as React.CSSProperties}>
      <div>
        <span className="avatar">{initials(owner.name)}</span>
        <div>
          <h3>{owner.name}</h3>
          <p>{owner.count} holdings</p>
        </div>
      </div>
      <div className="ribbon-track" aria-label={`${owner.name} portfolio weight`}>
        <span style={{ width: `${Math.max(owner.portfolioWeight, 1)}%` }} />
      </div>
      <dl>
        <div>
          <dt>Current</dt>
          <dd>{formatCompactCurrency(owner.currentValue)}</dd>
        </div>
        <div>
          <dt>Gain</dt>
          <dd>{formatCompactCurrency(owner.gain)}</dd>
        </div>
        <div>
          <dt>CAGR</dt>
          <dd>{formatPercent(owner.cagr)}</dd>
        </div>
        <div>
          <dt>XIRR</dt>
          <dd>{formatPercent(owner.xirr)}</dd>
        </div>
      </dl>
    </article>
  );
}

function HoldingRow({ holding, maxValue }: { holding: PortfolioHolding; maxValue: number }) {
  const valueWidth = Math.max((holding.currentValue / maxValue) * 100, 4);

  return (
    <article className="holding-row">
      <div className="holding-main">
        <span className="category-dot" style={{ background: categoryColors[holding.category] ?? "var(--ink)" }} />
        <div>
          <h3>{holding.scheme}</h3>
          <p>{holding.owner} · Folio {holding.folioNo}</p>
        </div>
      </div>
      <span className="tag">{insightLabel(holding)}</span>
      <div className="value-lane" aria-label={`${holding.scheme} current value`}>
        <span style={{ width: `${valueWidth}%` }} />
      </div>
      <dl>
        <div>
          <dt>Current</dt>
          <dd>{formatCompactCurrency(holding.currentValue)}</dd>
        </div>
        <div>
          <dt>Gain</dt>
          <dd>{formatCompactCurrency(holding.gain)}</dd>
        </div>
        <div>
          <dt>Abs</dt>
          <dd>{formatPercent(holding.absoluteReturn)}</dd>
        </div>
        <div>
          <dt>CAGR</dt>
          <dd>{formatPercent(holding.cagr)}</dd>
        </div>
        <div>
          <dt>XIRR</dt>
          <dd>{formatPercent(holding.xirr)}</dd>
        </div>
        <div>
          <dt>Days</dt>
          <dd>{formatNumber(holding.holdingDays)}</dd>
        </div>
      </dl>
    </article>
  );
}

const PortfolioExplorer: React.FC<PortfolioExplorerProps> = ({ data }) => {
  const [activeData, setActiveData] = useState<PortfolioData>(data);
  const [selectedOwner, setSelectedOwner] = useState("All owners");
  const [selectedCategory, setSelectedCategory] = useState("All categories");
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("currentValue");
  const [rankMode, setRankMode] = useState<RankMode>("value");
  const [uploadStatus, setUploadStatus] = useState("Upload an XLSX file to load portfolio data");
  const [uploadError, setUploadError] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const hasData = activeData.holdings.length > 0;

  const owners = useMemo(() => ["All owners", ...uniqueValues(activeData.holdings, "owner")], [activeData.holdings]);
  const categories = useMemo(
    () => ["All categories", ...uniqueValues(activeData.holdings, "category")],
    [activeData.holdings],
  );

  const filteredHoldings = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return activeData.holdings
      .filter((holding) => selectedOwner === "All owners" || holding.owner === selectedOwner)
      .filter((holding) => selectedCategory === "All categories" || holding.category === selectedCategory)
      .filter((holding) => {
        if (!needle) return true;
        return `${holding.scheme} ${holding.owner} ${holding.folioNo} ${holding.category}`
          .toLowerCase()
          .includes(needle);
      })
      .sort((a, b) => b[sortKey] - a[sortKey]);
  }, [activeData.holdings, query, selectedCategory, selectedOwner, sortKey]);

  const filteredTotal = useMemo(
    () => ({
      currentValue: filteredHoldings.reduce((total, holding) => total + holding.currentValue, 0),
      purchaseValue: filteredHoldings.reduce((total, holding) => total + holding.purchaseValue, 0),
      gain: filteredHoldings.reduce((total, holding) => total + holding.gain, 0),
    }),
    [filteredHoldings],
  );

  const filteredReturn = filteredTotal.purchaseValue
    ? (filteredTotal.gain / filteredTotal.purchaseValue) * 100
    : 0;

  const topHoldings = useMemo(
    () =>
      [...activeData.holdings]
        .sort((a, b) => (rankMode === "value" ? b.currentValue - a.currentValue : b.gain - a.gain))
        .slice(0, 8),
    [activeData.holdings, rankMode],
  );

  const topOwner = activeData.ownerTotals[0] ?? emptyAggregate;
  const highCagr = useMemo(
    () => [...activeData.holdings].sort((a, b) => b.cagr - a.cagr)[0] ?? emptyHolding,
    [activeData.holdings],
  );
  const concentration = activeData.schemeTotals
    .slice(0, 5)
    .reduce((total, item) => total + item.portfolioWeight, 0);

  const maxHoldingValue = filteredHoldings[0]?.currentValue ?? 1;

  const handleOwnerChange = useCallback((event: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedOwner(event.target.value);
  }, []);

  const handleCategoryChange = useCallback((event: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedCategory(event.target.value);
  }, []);

  const handleQueryChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value);
  }, []);

  const handleSortChange = useCallback((event: React.ChangeEvent<HTMLSelectElement>) => {
    setSortKey(event.target.value as SortKey);
  }, []);

  const handleRankModeChange = useCallback((mode: RankMode) => {
    setRankMode(mode);
  }, []);

  const resetExplorationState = useCallback(() => {
    setSelectedOwner("All owners");
    setSelectedCategory("All categories");
    setQuery("");
    setSortKey("currentValue");
  }, []);

  const handleUploadChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      setIsParsing(true);
      setUploadError("");
      setUploadStatus(`Reading ${file.name}`);

      try {
        const parsedData = await parsePortfolioWorkbook(file);
        setActiveData(parsedData);
        resetExplorationState();
        setUploadStatus(
          `Loaded ${parsedData.holdings.length} holdings from ${parsedData.sourceFile}`,
        );
      } catch (error) {
        setUploadError(error instanceof Error ? error.message : "Could not parse this workbook.");
        setUploadStatus("Upload failed");
      } finally {
        setIsParsing(false);
        event.target.value = "";
      }
    },
    [resetExplorationState],
  );

  const handleResetData = useCallback(() => {
    setActiveData(data);
    resetExplorationState();
    setUploadError("");
    setUploadStatus("Upload an XLSX file to load portfolio data");
  }, [data, resetExplorationState]);

  return (
    <main className="portfolio-shell">
      <section className="hero-panel" aria-labelledby="portfolio-title">
        <div className="hero-copy">
          <p className="eyebrow">{hasData ? "Portfolio Valuation · Live XLSX" : "Portfolio Valuation · Empty state"}</p>
          <h1 id="portfolio-title">Pastel ledger for deep fund understanding</h1>
          <p>
            {hasData
              ? `${activeData.client}. ${activeData.holdings.length} mutual fund holdings across ${activeData.owners.length} family portfolios, shaped into value, gain, risk, and concentration views.`
              : "All values start at zero. Upload a portfolio valuation XLSX to populate every card, chart, filter, and holding row in real time."}
          </p>
          <div className="upload-console" aria-live="polite">
            <label className="upload-control">
              <UploadCloud aria-hidden="true" size={18} />
              <span>{isParsing ? "Parsing..." : "Upload XLSX"}</span>
              <input
                accept=".xlsx,.xls"
                aria-label="Upload portfolio valuation XLSX"
                disabled={isParsing}
                onChange={handleUploadChange}
                type="file"
              />
            </label>
            <button className="reset-data-button" onClick={handleResetData} type="button">
              <RotateCcw aria-hidden="true" size={16} />
              Reset
            </button>
            <div className="upload-status">
              {uploadError ? <AlertCircle aria-hidden="true" size={16} /> : <Sparkles aria-hidden="true" size={16} />}
              <span>{uploadError || uploadStatus}</span>
            </div>
          </div>
          <div className="hero-meta">
            <span>{activeData.relationshipManager}</span>
            <span>Printed {activeData.printedOn}</span>
            <span>{activeData.sourceFile || "No file loaded"}</span>
          </div>
        </div>

        <div className="ledger-card" aria-label="Portfolio headline values">
          <span className="ledger-pin">₹</span>
          <p>Total current value</p>
          <strong>{formatCurrency(activeData.grandTotal.currentValue)}</strong>
          <div className="ledger-split">
            <span>Invested {formatCompactCurrency(activeData.grandTotal.purchaseValue)}</span>
            <span>Gain {formatCompactCurrency(activeData.grandTotal.gain)}</span>
          </div>
        </div>
      </section>

      <section className="stat-grid" aria-label="Portfolio metrics">
        <StatTile
          icon={TrendingUp}
          label="Absolute return"
          value={formatPercent(activeData.grandTotal.absoluteReturn)}
          note="Portfolio-wide gain over invested value"
        />
        <StatTile
          icon={Gauge}
          label="CAGR"
          value={formatPercent(activeData.grandTotal.cagr)}
          note={`${formatNumber(activeData.grandTotal.holdingDays)} weighted holding days`}
        />
        <StatTile
          icon={Users}
          label="Largest owner"
          value={formatPercent(topOwner.portfolioWeight)}
          note={topOwner.name}
        />
        <StatTile
          icon={Layers3}
          label="Top 5 schemes"
          value={formatPercent(concentration)}
          note="Concentration by current value"
        />
      </section>

      <section className="insight-strip" aria-label="Key insights">
        <article>
          <Sparkles aria-hidden="true" size={18} />
          <span>Highest CAGR</span>
          <strong>{highCagr.scheme}</strong>
          <small>
            {formatPercent(highCagr.cagr)} CAGR · {formatCompactCurrency(highCagr.currentValue)}
          </small>
        </article>
        <article>
          <CircleDollarSign aria-hidden="true" size={18} />
          <span>Equity engine</span>
          <strong>{formatPercent(activeData.categoryTotals[0]?.portfolioWeight ?? 0)}</strong>
          <small>
            {activeData.categoryTotals[0]?.count ?? 0} holdings generate {formatPercent(activeData.categoryTotals[0]?.gainWeight ?? 0)} of gain
          </small>
        </article>
        <article>
          <WalletCards aria-hidden="true" size={18} />
          <span>Filtered view</span>
          <strong>{formatCompactCurrency(filteredTotal.currentValue)}</strong>
          <small>{filteredHoldings.length} holdings · {formatPercent(filteredReturn)} absolute return</small>
        </article>
      </section>

      <section className="dashboard-grid">
        <div className="analysis-panel owner-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Ownership</p>
              <h2>Family portfolios by weight</h2>
            </div>
            <Users aria-hidden="true" />
          </div>
          <div className="owner-list">
            {activeData.ownerTotals.map((owner, index) => (
              <OwnerRibbon key={owner.name} owner={owner} index={index} />
            ))}
          </div>
        </div>

        <div className="right-analysis-stack">
          <div className="analysis-panel chart-panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Allocation</p>
                <h2>Equity vs hybrid</h2>
              </div>
              <BarChart3 aria-hidden="true" />
            </div>
            <div className="pie-wrap">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={activeData.categoryTotals}
                    dataKey="currentValue"
                    nameKey="name"
                    innerRadius={68}
                    outerRadius={112}
                    paddingAngle={4}
                  >
                    {activeData.categoryTotals.map((entry) => (
                      <Cell key={entry.name} fill={categoryColors[entry.name] ?? "var(--ink)"} />
                    ))}
                  </Pie>
                  <Tooltip formatter={chartTooltipValue} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="category-legend">
              {activeData.categoryTotals.map((item) => (
                <span key={item.name}>
                  <i style={{ background: categoryColors[item.name] ?? "var(--ink)" }} />
                  {item.name}: {formatPercent(item.portfolioWeight)}
                </span>
              ))}
            </div>
          </div>

          <div className="analysis-panel map-panel">
            <div className="section-heading compact-heading">
              <div>
                <p className="eyebrow">Return map</p>
                <h2>Owner weight vs CAGR</h2>
              </div>
              <Gauge aria-hidden="true" />
            </div>
            <div className="map-wrap">
              <ResponsiveContainer width="100%" height={320}>
                <ScatterChart margin={{ left: 4, right: 18, top: 18, bottom: 14 }}>
                  <CartesianGrid stroke="var(--line)" />
                  <XAxis
                    dataKey="portfolioWeight"
                    name="Weight"
                    tickFormatter={(value: number) => `${value}%`}
                    stroke="var(--muted)"
                    type="number"
                    unit="%"
                  />
                  <YAxis
                    dataKey="cagr"
                    name="CAGR"
                    tickFormatter={(value: number) => `${value}%`}
                    stroke="var(--muted)"
                    type="number"
                    unit="%"
                  />
                  <ZAxis dataKey="currentValue" range={[80, 680]} />
                  <Tooltip
                    content={<ReturnMapTooltip />}
                    cursor={{ stroke: "var(--ink-soft)", strokeDasharray: "4 4" }}
                  />
                  <Scatter data={activeData.ownerTotals} fill="var(--sage-700)">
                    {activeData.ownerTotals.map((entry, index) => (
                      <Cell key={entry.name} fill={ownerPalette[index % ownerPalette.length]} />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            </div>
            <div className="map-notes">
              <span>Right = more portfolio weight</span>
              <span>Higher = stronger CAGR</span>
              <span>Bigger bubble = larger current value</span>
            </div>
          </div>
        </div>

        <div className="analysis-panel wide-panel">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Top schemes</p>
              <h2>Value and gain ranking</h2>
            </div>
            <div className="segmented" aria-label="Rank by">
              <button
                className={rankMode === "value" ? "active" : ""}
                type="button"
                onClick={() => handleRankModeChange("value")}
              >
                Value
              </button>
              <button
                className={rankMode === "gain" ? "active" : ""}
                type="button"
                onClick={() => handleRankModeChange("gain")}
              >
                Gain
              </button>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={340}>
            <BarChart data={topHoldings} layout="vertical" margin={{ left: 16, right: 24, top: 12, bottom: 12 }}>
              <CartesianGrid stroke="var(--line)" horizontal={false} />
              <XAxis type="number" tickFormatter={formatCompactCurrency} stroke="var(--muted)" />
              <YAxis
                type="category"
                dataKey="scheme"
                width={150}
                tick={{ fill: "var(--ink-soft)", fontSize: 11 }}
                tickFormatter={(value: string) => (value.length > 21 ? `${value.slice(0, 21)}...` : value)}
              />
              <Tooltip formatter={chartTooltipValue} />
              <Bar dataKey={rankMode === "value" ? "currentValue" : "gain"} radius={[0, 8, 8, 0]}>
                {topHoldings.map((entry, index) => (
                  <Cell key={`${entry.scheme}-${entry.folioNo}`} fill={ownerPalette[index % ownerPalette.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="holdings-section" aria-labelledby="holdings-title">
        <div className="section-heading sticky-heading">
          <div>
            <p className="eyebrow">Explore</p>
            <h2 id="holdings-title">All holdings, searchable</h2>
          </div>
          <LineChart aria-hidden="true" />
        </div>

        <div className="filter-bar" aria-label="Portfolio filters">
          <label>
            <Filter aria-hidden="true" size={16} />
            <select value={selectedOwner} onChange={handleOwnerChange} aria-label="Filter by owner">
              {owners.map((owner) => (
                <option key={owner} value={owner}>
                  {owner}
                </option>
              ))}
            </select>
          </label>
          <label>
            <Layers3 aria-hidden="true" size={16} />
            <select value={selectedCategory} onChange={handleCategoryChange} aria-label="Filter by category">
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label>
            <ArrowDownUp aria-hidden="true" size={16} />
            <select value={sortKey} onChange={handleSortChange} aria-label="Sort holdings">
              <option value="currentValue">Current value</option>
              <option value="gain">Gain</option>
              <option value="cagr">CAGR</option>
              <option value="xirr">XIRR</option>
              <option value="absoluteReturn">Absolute return</option>
              <option value="holdingDays">Holding days</option>
            </select>
          </label>
          <label className="search-field">
            <Search aria-hidden="true" size={16} />
            <input
              aria-label="Search holdings"
              onChange={handleQueryChange}
              placeholder="Search scheme, owner, folio"
              type="search"
              value={query}
            />
          </label>
        </div>

        <div className="holding-list">
          {filteredHoldings.map((holding) => (
            <HoldingRow key={`${holding.owner}-${holding.scheme}-${holding.folioNo}`} holding={holding} maxValue={maxHoldingValue} />
          ))}
        </div>
      </section>
    </main>
  );
};

export default PortfolioExplorer;
