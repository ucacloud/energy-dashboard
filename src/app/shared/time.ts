/** SPP operates on Central Prevailing Time; show market times in America/Chicago. */
const CPT = 'America/Chicago';

export function formatCpt(value: string | Date | null | undefined, withDate = true): string {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  if (isNaN(d.getTime())) return '';
  const opts: Intl.DateTimeFormatOptions = {
    timeZone: CPT,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    ...(withDate ? { month: 'short', day: 'numeric', year: 'numeric' } : {}),
  };
  return `${new Intl.DateTimeFormat('en-US', opts).format(d)} CPT`;
}
