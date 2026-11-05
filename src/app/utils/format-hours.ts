export function formatHours(seconds: number | null | undefined): string {
  if (seconds === null || seconds === undefined) return '—';
  const hours = seconds / 3600;
  if (hours < 1) return `${Math.max(1, Math.round(seconds / 60))} min`;
  const rounded = hours < 10 ? Math.round(hours * 2) / 2 : Math.round(hours);
  return `${rounded} h`;
}
