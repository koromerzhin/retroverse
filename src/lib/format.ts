export function formatNumber(value: number | null | undefined): string {
  if (value == null) return "0";
  try {
    return new Intl.NumberFormat(undefined, { useGrouping: true, maximumFractionDigits: 0 }).format(value);
  } catch {
    return String(value);
  }
}

export function formatDuration(value: number | null | undefined): string {
  const total = Math.max(0, Math.round(value ?? 0));
  if (total < 60) return `${total} s`;
  if (total < 3600) {
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m} min ${s} s`;
  }
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h} h ${m} min ${s} s`;
}

export function formatBytes(value: number | null | undefined): string {
  if (value == null) return "0";
  if (value < 1024) return `${value} o`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} Ko`;
  if (value < 1024 * 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} Mo`;
  return `${(value / (1024 * 1024 * 1024)).toFixed(2)} Go`;
}