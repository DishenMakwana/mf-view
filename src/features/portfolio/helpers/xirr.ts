/**
 * Compute XIRR (Extended Internal Rate of Return) via Newton-Raphson iteration.
 *
 * @param cashFlows - Signed cash flows: negative = outflow, positive = inflow
 * @param dates     - Dates corresponding to each cash flow (same length)
 * @param guess     - Initial rate guess (default 0.1 = 10%)
 * @returns Annualised IRR as a decimal (e.g. 0.1234 = 12.34%), or NaN if no solution
 */
export function xirr(cashFlows: number[], dates: Date[], guess = 0.1): number {
  if (cashFlows.length !== dates.length || cashFlows.length < 2) return NaN;

  const t0 = dates[0].getTime();
  // Year fractions relative to first date
  const years = dates.map((d) => (d.getTime() - t0) / (365.25 * 24 * 60 * 60 * 1000));

  const npv = (r: number) =>
    cashFlows.reduce((sum, cf, i) => sum + cf / (1 + r) ** years[i], 0);

  const dnpv = (r: number) =>
    cashFlows.reduce(
      (sum, cf, i) => sum - (years[i] * cf) / (1 + r) ** (years[i] + 1),
      0,
    );

  let rate = guess;
  for (let i = 0; i < 100; i++) {
    const f = npv(rate);
    const df = dnpv(rate);
    if (Math.abs(df) < 1e-12) break;
    const next = rate - f / df;
    if (Math.abs(next - rate) < 1e-8) return next;
    rate = next;
  }
  return NaN;
}

/**
 * Compute XIRR from a single lump-sum holding.
 * With only two cash flows (purchase + current value), this equals CAGR.
 * The function exists so callers can swap in per-transaction data later.
 *
 * @returns Annualised return as a percentage (e.g. 12.34), or 0 if not calculable
 */
export function xirrFromHolding(
  purchaseValue: number,
  currentValue: number,
  holdingDays: number,
): number {
  if (purchaseValue <= 0 || currentValue <= 0 || holdingDays <= 0) return 0;

  const today = new Date();
  const purchaseDate = new Date(today.getTime() - holdingDays * 24 * 60 * 60 * 1000);

  const rate = xirr([-purchaseValue, currentValue], [purchaseDate, today]);
  if (!Number.isFinite(rate)) return 0;

  return Math.round(rate * 10000) / 100; // → percent, 2 dp
}
