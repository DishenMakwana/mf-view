import * as XLSX from "xlsx";

import { xirrFromHolding } from "@/features/portfolio/helpers/xirr";
import type {
  PortfolioAggregate,
  PortfolioData,
  PortfolioGrandTotal,
  PortfolioHolding,
  PortfolioOwner,
} from "@/features/portfolio/types/portfolio";

type CellValue = string | number | boolean | Date | null | undefined;
type SheetRow = CellValue[];

const categories = new Set(["Equity", "Hybrid", "Debt", "Share", "Bond", "Other"]);

function clean(value: CellValue): string | number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
  }
  if (typeof value === "number") return value;
  if (value instanceof Date) return value.toLocaleDateString("en-GB");
  return String(value);
}

function text(value: CellValue): string {
  const cleaned = clean(value);
  return cleaned === null ? "" : String(cleaned);
}

function numeric(value: CellValue): number {
  const cleaned = clean(value);
  if (cleaned === null) return 0;
  if (typeof cleaned === "number") return cleaned;
  const parsed = Number(cleaned.toString().replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function round(value: number, digits = 2): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function normalizeOwner(raw: string): PortfolioOwner {
  const match = raw.match(/\(([A-Z0-9]+)\)$/);
  return {
    name: match ? raw.slice(0, match.index).trim() : raw.trim(),
    pan: "",
  };
}

function redactPan(raw: string): string {
  return raw.replace(/\s*\([A-Z]{5}[0-9]{4}[A-Z]\)/g, "").trim();
}

function weightedAverage(items: PortfolioHolding[], key: keyof PortfolioHolding): number {
  const totalWeight = items.reduce((sum, item) => sum + item.currentValue, 0);
  if (!totalWeight) return 0;
  const weighted = items.reduce((sum, item) => {
    const value = item[key];
    return sum + (typeof value === "number" ? value * item.currentValue : 0);
  }, 0);
  return round(weighted / totalWeight);
}

type TotalOverride = Omit<PortfolioAggregate, "name" | "count" | "portfolioWeight" | "gainWeight">;

function totalFromRow(row: SheetRow): TotalOverride {
  return {
    purchaseValue: round(numeric(row[4])),
    currentValue: round(numeric(row[6])),
    gain: round(numeric(row[8])),
    absoluteReturn: round(numeric(row[10])),
    cagr: round(numeric(row[11])),
    holdingDays: Math.round(numeric(row[9])),
  };
}

function aggregateBy(
  holdings: PortfolioHolding[],
  key: keyof PortfolioHolding,
  totalOverrides = new Map<string, TotalOverride>(),
): PortfolioAggregate[] {
  const grouped = new Map<string, PortfolioHolding[]>();
  holdings.forEach((holding) => {
    const groupKey = String(holding[key]);
    grouped.set(groupKey, [...(grouped.get(groupKey) ?? []), holding]);
  });

  return Array.from(grouped.entries())
    .map(([name, items]) => {
      const purchaseValue = round(items.reduce((sum, item) => sum + item.purchaseValue, 0));
      const currentValue = round(items.reduce((sum, item) => sum + item.currentValue, 0));
      const gain = round(items.reduce((sum, item) => sum + item.gain, 0));
      const override = totalOverrides.get(name);

      return {
        name,
        count: items.length,
        purchaseValue: override?.purchaseValue ?? purchaseValue,
        currentValue: override?.currentValue ?? currentValue,
        gain: override?.gain ?? gain,
        absoluteReturn: override?.absoluteReturn ?? (purchaseValue ? round((gain / purchaseValue) * 100) : 0),
        cagr: override?.cagr ?? weightedAverage(items, "cagr"),
        xirr: weightedAverage(items, "xirr"),
        holdingDays: override?.holdingDays ?? (currentValue
          ? Math.round(items.reduce((sum, item) => sum + item.holdingDays * item.currentValue, 0) / currentValue)
          : 0),
        portfolioWeight: 0,
        gainWeight: 0,
      };
    })
    .sort((a, b) => b.currentValue - a.currentValue);
}

function holdingFromRow(row: SheetRow, owner: PortfolioOwner, category: string): PortfolioHolding {
  return {
    owner: owner.name,
    pan: owner.pan,
    category,
    scheme: text(row[0]),
    folioNo: text(row[1]),
    balanceUnits: round(numeric(row[2]), 3),
    purchaseNav: round(numeric(row[3]), 4),
    purchaseValue: round(numeric(row[4])),
    currentNav: round(numeric(row[5]), 4),
    currentValue: round(numeric(row[6])),
    dividend: round(numeric(row[7])),
    gain: round(numeric(row[8])),
    holdingDays: Math.round(numeric(row[9])),
    absoluteReturn: round(numeric(row[10])),
    cagr: round(numeric(row[11])),
    xirr: xirrFromHolding(
      round(numeric(row[4])),   // purchaseValue
      round(numeric(row[6])),   // currentValue
      Math.round(numeric(row[9])), // holdingDays
    ),
    comments: text(row[12]),
    portfolioWeight: 0,
    gainWeight: 0,
  };
}

function parseRows(rows: SheetRow[], sourceFile: string): PortfolioData {
  const metaRow = rows[2] ?? [];
  const reportTitle = text(rows[1]?.[0]) || "Portfolio Valuation Report";
  const client = redactPan(text(metaRow[0]).replace(/^Client:\s*/, "")) || "Uploaded portfolio";
  const relationshipManager = text(metaRow[2]).replace(/^Relationship Manager:\s*/, "") || "Uploaded file";
  const printedOn = text(metaRow[5]).replace(/^Report printed on:\s*/, "") || "Live upload";
  const holdings: PortfolioHolding[] = [];
  const owners = new Map<string, PortfolioOwner>();
  const ownerTotalRows = new Map<string, TotalOverride>();
  let currentOwner: PortfolioOwner | null = null;
  let currentCategory = "";
  let grandTotal: PortfolioGrandTotal | null = null;

  rows.slice(4).forEach((row) => {
    const label = text(row[0]);
    if (!label) return;

    if (label === "Grand Total") {
      grandTotal = {
        ...totalFromRow(row),
        dividend: round(numeric(row[7])),
      };
      return;
    }

    if (categories.has(label)) {
      currentCategory = label;
      return;
    }

    if (label.endsWith("Total")) {
      if (label !== `${currentCategory} Total` && currentOwner) {
        ownerTotalRows.set(currentOwner.name, totalFromRow(row));
      }
      return;
    }

    const hasOnlyFirstCell = row.slice(1).every((value) => clean(value) === null);
    if (hasOnlyFirstCell) {
      currentOwner = normalizeOwner(label);
      owners.set(currentOwner.name, currentOwner);
      return;
    }

    if (currentOwner && currentCategory && clean(row[1]) !== null) {
      holdings.push(holdingFromRow(row, currentOwner, currentCategory));
    }
  });

  if (!holdings.length) {
    throw new Error("No holdings found. Upload the Portfolio Valuation XLSX with the Mutual Fund sheet.");
  }

  const calculatedTotal: PortfolioGrandTotal = {
    purchaseValue: round(holdings.reduce((sum, item) => sum + item.purchaseValue, 0)),
    currentValue: round(holdings.reduce((sum, item) => sum + item.currentValue, 0)),
    dividend: round(holdings.reduce((sum, item) => sum + item.dividend, 0)),
    gain: round(holdings.reduce((sum, item) => sum + item.gain, 0)),
    holdingDays: Math.round(weightedAverage(holdings, "holdingDays")),
    absoluteReturn: 0,
    cagr: weightedAverage(holdings, "cagr"),
  };
  calculatedTotal.absoluteReturn = calculatedTotal.purchaseValue
    ? round((calculatedTotal.gain / calculatedTotal.purchaseValue) * 100)
    : 0;

  const total = grandTotal ?? calculatedTotal;

  holdings.forEach((holding) => {
    holding.portfolioWeight = total.currentValue ? round((holding.currentValue / total.currentValue) * 100) : 0;
    holding.gainWeight = total.gain ? round((holding.gain / total.gain) * 100) : 0;
  });

  const ownerTotals = aggregateBy(holdings, "owner", ownerTotalRows);
  const categoryTotals = aggregateBy(holdings, "category");
  const schemeTotals = aggregateBy(holdings, "scheme");

  [ownerTotals, categoryTotals, schemeTotals].forEach((collection) => {
    collection.forEach((item) => {
      item.portfolioWeight = total.currentValue ? round((item.currentValue / total.currentValue) * 100) : 0;
      item.gainWeight = total.gain ? round((item.gain / total.gain) * 100) : 0;
    });
  });

  return {
    sourceFile,
    reportTitle,
    client,
    relationshipManager,
    printedOn,
    grandTotal: total,
    owners: Array.from(owners.values()).sort((a, b) => a.name.localeCompare(b.name)),
    holdings: holdings.sort((a, b) => b.currentValue - a.currentValue),
    ownerTotals,
    categoryTotals,
    schemeTotals,
  };
}

export async function parsePortfolioWorkbook(file: File): Promise<PortfolioData> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetName = workbook.SheetNames.find((name) => name.toLowerCase().includes("mutual fund")) ?? workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];

  if (!worksheet) {
    throw new Error("No worksheet found in uploaded XLSX.");
  }

  const rows = XLSX.utils.sheet_to_json<SheetRow>(worksheet, {
    header: 1,
    blankrows: false,
    defval: null,
    raw: true,
  });

  return parseRows(rows, file.name);
}
