export interface PortfolioHolding {
  owner: string;
  pan: string;
  category: string;
  scheme: string;
  folioNo: string;
  balanceUnits: number;
  purchaseNav: number;
  purchaseValue: number;
  currentNav: number;
  currentValue: number;
  dividend: number;
  gain: number;
  holdingDays: number;
  absoluteReturn: number;
  cagr: number;
  xirr: number;
  comments: string;
  portfolioWeight: number;
  gainWeight: number;
}

export interface PortfolioOwner {
  name: string;
  pan: string;
}

export interface PortfolioAggregate {
  name: string;
  count: number;
  purchaseValue: number;
  currentValue: number;
  gain: number;
  absoluteReturn: number;
  cagr: number;
  xirr: number;
  holdingDays: number;
  portfolioWeight: number;
  gainWeight: number;
}

export interface PortfolioGrandTotal {
  purchaseValue: number;
  currentValue: number;
  dividend: number;
  gain: number;
  holdingDays: number;
  absoluteReturn: number;
  cagr: number;
}

export interface PortfolioData {
  sourceFile: string;
  reportTitle: string;
  client: string;
  relationshipManager: string;
  printedOn: string;
  grandTotal: PortfolioGrandTotal;
  owners: PortfolioOwner[];
  holdings: PortfolioHolding[];
  ownerTotals: PortfolioAggregate[];
  categoryTotals: PortfolioAggregate[];
  schemeTotals: PortfolioAggregate[];
}
