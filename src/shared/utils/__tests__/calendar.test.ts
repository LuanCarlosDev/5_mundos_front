import { describe, expect, it } from 'vitest';
import type { CalendarConfig } from '@/shared/api/types';
import { formatWorldDate, formatWorldYear } from '../calendar';

const sampleCalendar: CalendarConfig = {
  yearZeroLabel: 'Ano da Convergência',
  beforeZeroSuffix: 'A.C.',
  afterZeroSuffix: 'D.C.',
  months: [
    { name: 'Alvorada', days: 30 },
    { name: 'Brasa', days: 30 },
  ],
};

describe('Utilitário de calendário customizado', () => {
  it('formata anos negativos, ano zero e anos positivos', () => {
    expect(formatWorldYear(sampleCalendar, -412)).toBe('412 A.C.');
    expect(formatWorldYear(sampleCalendar, 0)).toBe('0 (Ano da Convergência)');
    expect(formatWorldYear(sampleCalendar, 1024)).toBe('1024 D.C.');
  });

  it('formata datas completas com mês e dia do calendário do mundo', () => {
    expect(formatWorldDate(sampleCalendar, -250, 1, 14)).toBe('14 de Alvorada, 250 A.C.');
    expect(formatWorldDate(sampleCalendar, 300, 2)).toBe('Brasa, 300 D.C.');
    expect(formatWorldDate(sampleCalendar, null)).toBe('—');
  });
});
