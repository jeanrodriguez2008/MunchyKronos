export function formatNumber(n: number, maxDigits = 1): string {
  return n.toLocaleString('es-VE', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDigits,
  });
}

export function formatPct(n: number): string {
  return `${n.toFixed(1)}%`;
}

export function formatDays(n: number): string {
  return n.toLocaleString('es-VE', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export function formatHours(n: number): string {
  return n.toLocaleString('es-VE', { maximumFractionDigits: 1 });
}

export function formatRange(from: string, to: string): string {
  const f = new Date(from);
  const t = new Date(to);
  const fmt = (d: Date) =>
    d.toLocaleDateString('es-VE', { day: '2-digit', month: 'short', year: 'numeric' });
  return `${fmt(f)} — ${fmt(t)}`;
}
