export function formatNumber(value: number | null | undefined): string {
  if (value == null) return "0";
  try {
    return new Intl.NumberFormat(undefined, { useGrouping: true, maximumFractionDigits: 0 }).format(value);
  } catch {
    return String(value);
  }
}

export interface DurationUnits { s: string; min: string; h: string; }
export function formatDuration(value: number | null | undefined, units: DurationUnits = { s: "s", min: "min", h: "h" }): string {
  const total = Math.max(0, Math.round(value ?? 0));
  if (total < 60) return `${total} ${units.s}`;
  if (total < 3600) {
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m} ${units.min} ${s} ${units.s}`;
  }
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h} ${units.h} ${m} ${units.min} ${s} ${units.s}`;
}

export interface ByteUnits { b: string; kb: string; mb: string; gb: string; }
export function formatBytes(value: number | null | undefined, units: ByteUnits = { b: "o", kb: "Ko", mb: "Mo", gb: "Go" }): string {
  if (value == null) return `0 ${units.b}`;
  if (value < 1024) return `${value} ${units.b}`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} ${units.kb}`;
  if (value < 1024 * 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} ${units.mb}`;
  return `${(value / (1024 * 1024 * 1024)).toFixed(2)} ${units.gb}`;
}