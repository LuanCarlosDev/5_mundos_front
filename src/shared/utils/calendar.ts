import type { CalendarConfig } from '@/shared/api/types';

export function formatWorldYear(calendar: CalendarConfig | undefined, year: number): string {
  const before = calendar?.beforeZeroSuffix || 'A.C.';
  const after = calendar?.afterZeroSuffix || 'D.C.';
  const zeroLabel = calendar?.yearZeroLabel || 'Ano Zero';

  if (year === 0) {
    return `0 (${zeroLabel})`;
  }
  if (year < 0) {
    return `${Math.abs(year)} ${before}`;
  }
  return `${year} ${after}`;
}

export function formatWorldDate(
  calendar: CalendarConfig | undefined,
  year: number | null | undefined,
  month?: number | null,
  day?: number | null,
): string {
  if (year === null || year === undefined) return '—';
  const yearPart = formatWorldYear(calendar, year);

  if (!month) {
    return yearPart;
  }

  const monthDef = calendar?.months?.[month - 1];
  const monthName = monthDef?.name ?? `Mês ${month}`;

  if (day) {
    return `${day} de ${monthName}, ${yearPart}`;
  }
  return `${monthName}, ${yearPart}`;
}
