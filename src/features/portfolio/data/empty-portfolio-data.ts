import type { PortfolioData } from "@/features/portfolio/types/portfolio";

export const emptyPortfolioData: PortfolioData = {
  sourceFile: "",
  reportTitle: "Portfolio Valuation Report",
  client: "Upload an XLSX file",
  relationshipManager: "",
  printedOn: "",
  grandTotal: {
    purchaseValue: 0,
    currentValue: 0,
    dividend: 0,
    gain: 0,
    holdingDays: 0,
    absoluteReturn: 0,
    cagr: 0,
  },
  owners: [],
  holdings: [],
  ownerTotals: [],
  categoryTotals: [],
  schemeTotals: [],
};
