function addIndianSeparators(value: string): string {
  const [integerPart, decimalPart] = value.split(".");
  const lastThree = integerPart.slice(-3);
  const rest = integerPart.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  const grouped = rest ? `${groupedRest},${lastThree}` : lastThree;

  return decimalPart ? `${grouped}.${decimalPart}` : grouped;
}

function trimDecimals(value: number, digits = 2): string {
  return value
    .toFixed(digits)
    .replace(/\.0+$/, "")
    .replace(/(\.\d*[1-9])0+$/, "$1");
}

export function formatCurrency(value: number): string {
  return `₹${addIndianSeparators(Math.round(value).toString())}`;
}

export function formatCompactCurrency(value: number): string {
  const absolute = Math.abs(value);
  const sign = value < 0 ? "-" : "";

  if (absolute >= 10000000) {
    return `${sign}₹${trimDecimals(absolute / 10000000)}Cr`;
  }

  if (absolute >= 100000) {
    return `${sign}₹${trimDecimals(absolute / 100000)}L`;
  }

  if (absolute >= 1000) {
    return `${sign}₹${trimDecimals(absolute / 1000)}K`;
  }

  return `${sign}₹${trimDecimals(absolute, 0)}`;
}

export function formatPercent(value: number): string {
  if (value == null || isNaN(value)) return '—';
  return `${value.toFixed(2)}%`;
}

export function formatNumber(value: number): string {
  return addIndianSeparators(trimDecimals(value));
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
}
