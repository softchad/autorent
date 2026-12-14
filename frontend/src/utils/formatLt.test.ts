import { describe, expect, it } from 'vitest';
import { defaultDateRange } from './formatLt';

describe('defaultDateRange', () => {
  it('prieš paskutinę paėmimo valandą siūlo šiandieną', () => {
    expect(defaultDateRange(Date.parse('2026-12-12T17:59:00+02:00'))).toEqual({ dateFrom: '2026-12-12', dateTo: '2026-12-13' });
  });

  it('nuo paskutinės paėmimo valandos siūlo rytojų', () => {
    expect(defaultDateRange(Date.parse('2026-12-12T18:00:00+02:00'))).toEqual({ dateFrom: '2026-12-13', dateTo: '2026-12-14' });
    expect(defaultDateRange(Date.parse('2026-12-31T20:00:00+02:00'))).toEqual({ dateFrom: '2027-01-01', dateTo: '2027-01-02' });
  });

  it('naudoja Vilniaus dieną ir vasaros laiką', () => {
    expect(defaultDateRange(Date.parse('2026-07-01T22:30:00Z'))).toEqual({ dateFrom: '2026-07-02', dateTo: '2026-07-03' });
    expect(defaultDateRange(Date.parse('2026-07-01T15:00:00Z'))).toEqual({ dateFrom: '2026-07-02', dateTo: '2026-07-03' });
  });
});
