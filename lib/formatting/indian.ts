import type { CurrencyScale } from '../types';

export const INDIAN_FY_MONTHS = [
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
  'Jan',
  'Feb',
  'Mar',
] as const;

/**
 * Formats an Indian Financial Year label. Example: 2026 => "FY 2026-27"
 */
export function formatFYLabel(startYear: number): string {
  const nextShort = String((startYear + 1) % 100).padStart(2, '0');
  return `FY ${startYear}-${nextShort}`;
}

/**
 * Returns the date span for an Indian Financial Year (1 April to 31 March).
 */
export function getFYDateSpan(startYear: number): { start: string; end: string; days: number } {
  const endYear = startYear + 1;
  const isLeap = (endYear % 4 === 0 && endYear % 100 !== 0) || endYear % 400 === 0;
  return {
    start: `01 Apr ${startYear}`,
    end: `31 Mar ${endYear}`,
    days: isLeap ? 366 : 365,
  };
}

/**
 * Returns the calendar month/year label for an Indian FY month index (1 = Apr .. 12 = Mar).
 */
export function formatFYMonth(startYear: number, monthIndexInFY: number): string {
  const clamped = Math.min(12, Math.max(1, Math.round(monthIndexInFY)));
  const monthName = INDIAN_FY_MONTHS[clamped - 1];
  const calYear = clamped <= 9 ? startYear : startYear + 1;
  return `${monthName} ${calYear}`;
}

/**
 * Formats a number in the Indian numbering system (1,23,45,678.00) without rounding stored state.
 */
export function formatIndianNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '0';
  const isNeg = value < 0;
  const abs = Math.abs(value);
  const fixed = abs.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  let formattedInt = intPart;
  if (intPart.length > 3) {
    const lastThree = intPart.slice(-3);
    const rest = intPart.slice(0, -3);
    const grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    formattedInt = `${grouped},${lastThree}`;
  }
  const withDec = decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
  return isNeg ? `-${withDec}` : withDec;
}

export function getScaleDivisor(scale: CurrencyScale): number {
  switch (scale) {
    case 'THOUSANDS':
      return 1_000;
    case 'LAKHS':
      return 100_000;
    case 'CRORES':
      return 10_000_000;
    case 'RUPEES':
    default:
      return 1;
  }
}

export function getScaleLabel(scale: CurrencyScale): string {
  switch (scale) {
    case 'THOUSANDS':
      return '₹ in Thousands';
    case 'LAKHS':
      return '₹ in Lakhs';
    case 'CRORES':
      return '₹ in Crores';
    case 'RUPEES':
    default:
      return 'Actual ₹';
  }
}

/**
 * Formats an INR amount using Indian grouping and selected display scale.
 * Underlying values remain exact INR; rounding happens strictly at display time.
 */
export function formatINR(
  valueInRupees: number,
  options: {
    scale?: CurrencyScale;
    decimals?: number;
    symbol?: string;
    showParensForNegative?: boolean;
  } = {}
): string {
  const { scale = 'RUPEES', symbol = '₹', showParensForNegative = false } = options;
  const divisor = getScaleDivisor(scale);
  const defaultDecimals = scale === 'RUPEES' ? 0 : 2;
  const decimals = options.decimals ?? defaultDecimals;
  const scaled = Number.isFinite(valueInRupees) ? valueInRupees / divisor : 0;
  // Normalize -0
  const normalized = Math.abs(scaled) < Math.pow(10, -(decimals + 2)) ? 0 : scaled;
  const absFormatted = formatIndianNumber(Math.abs(normalized), decimals);
  if (normalized < 0) {
    return showParensForNegative ? `(${symbol}${absFormatted})` : `-${symbol}${absFormatted}`;
  }
  return `${symbol}${absFormatted}`;
}

export function formatPercent(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0.00%';
  return `${value.toFixed(decimals)}%`;
}

export function formatDSCR(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'N/A';
  return `${value.toFixed(2)}x`;
}

/**
 * Safe round helper for reconciliation tolerances.
 */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Sanitises plain text to prevent script/HTML injection in exported HTML/PDF templates.
 */
export function escapeHtml(input: string): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
