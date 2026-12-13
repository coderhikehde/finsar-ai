const IST_TIME_ZONE = "Asia/Kolkata";
const IST_OFFSET = "+05:30";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
});

const inrDecimalFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const numberFormatter = new Intl.NumberFormat("en-IN");

/**
 * Format a rupee amount with the Indian digit grouping (lakh/crore) using one
 * shared formatter for the whole app.
 */
export function formatInr(value: number | string | null | undefined, decimals = false): string {
  const amount = toNumber(value);
  const formatter = decimals ? inrDecimalFormatter : inrFormatter;
  return formatter.format(amount).replace(/\u00a0/g, " ");
}

/**
 * Compact Indian notation: ₹2.47L, ₹1.20Cr, ₹49,500.
 */
export function formatInrCompact(value: number | string | null | undefined): string {
  const amount = toNumber(value);
  const absolute = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (absolute >= 1_00_00_000) {
    return `${sign}₹${trim(absolute / 1_00_00_000)}Cr`;
  }
  if (absolute >= 1_00_000) {
    return `${sign}₹${trim(absolute / 1_00_000)}L`;
  }
  if (absolute >= 1_000) {
    return `${sign}₹${numberFormatter.format(Math.round(absolute))}`;
  }
  return `${sign}₹${Math.round(absolute)}`;
}

export function formatNumber(value: number | string | null | undefined, digits = 0): string {
  const amount = toNumber(value);
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits
  }).format(amount);
}

export function formatPercent(value: number | string | null | undefined, digits = 1): string {
  return `${formatNumber(value, digits)}%`;
}

/**
 * Parse backend timestamps. The API serialises LocalDateTime without an offset
 * and the JVM runs in IST, so naive values are anchored to +05:30.
 */
export function parseTimestamp(value: string | null | undefined): Date | null {
  if (!value) {
    return null;
  }
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/.test(value);
  const normalised = value.includes("T") ? value : value.replace(" ", "T");
  const parsed = new Date(hasZone ? normalised : `${normalised}${IST_OFFSET}`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatDateTimeIst(value: string | null | undefined): string {
  const date = parseTimestamp(value);
  if (!date) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date).replace(",", " ·") + " IST";
}

export function formatDateIst(value: string | null | undefined): string {
  const date = parseTimestamp(value);
  if (!date) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);
}

export function formatTimeIst(value: string | null | undefined): string {
  const date = parseTimestamp(value);
  if (!date) {
    return "—";
  }
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date) + " IST";
}

/** Date key (YYYY-MM-DD) in IST, used for day-bucketed grouping. */
export function istDateKey(value: string | Date | null | undefined): string {
  const date = value instanceof Date ? value : parseTimestamp(value);
  if (!date) {
    return "";
  }
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}

export function formatRelative(value: string | null | undefined): string {
  const date = parseTimestamp(value);
  if (!date) {
    return "—";
  }
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.round(diffMs / 60_000);
  if (Math.abs(minutes) < 1) {
    return "just now";
  }
  if (Math.abs(minutes) < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) {
    return `${hours}h ago`;
  }
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) {
    return `${days}d ago`;
  }
  return formatDateIst(value);
}

export function formatDuration(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms)) {
    return "—";
  }
  if (ms < 1_000) {
    return `${Math.round(ms)} ms`;
  }
  const seconds = ms / 1_000;
  if (seconds < 60) {
    return `${seconds.toFixed(seconds < 10 ? 1 : 0)} s`;
  }
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.round(seconds % 60);
  return `${minutes}m ${remaining}s`;
}

export function formatMinutes(minutes: number | null | undefined): string {
  if (minutes == null || !Number.isFinite(minutes)) {
    return "—";
  }
  if (minutes < 60) {
    return `${Math.round(minutes)} min`;
  }
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  return `${hours}h ${rest}m`;
}

export function shortAddress(value: string | null | undefined, max = 18): string {
  if (!value) {
    return "UNKNOWN";
  }
  return value.length <= max ? value : `${value.slice(0, max - 1)}…`;
}

export function typologyLabel(typology: string | null | undefined): string {
  switch (typology) {
    case "SMURFING_STRUCTURING":
      return "Structuring / Smurfing";
    case "RAPID_LAYERING":
      return "Rapid Layering";
    case "MULE_ACCOUNT":
      return "Mule Account";
    default:
      return (typology ?? "Unclassified").replaceAll("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
  }
}

export function riskLevel(score: number): "low" | "medium" | "high" | "critical" {
  if (score >= 90) return "critical";
  if (score >= 70) return "high";
  if (score >= 40) return "medium";
  return "low";
}

export function toNumber(value: number | string | null | undefined): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function trim(value: number): string {
  return value >= 10 ? value.toFixed(1).replace(/\.0$/, "") : value.toFixed(2).replace(/0$/, "").replace(/\.$/, "");
}
