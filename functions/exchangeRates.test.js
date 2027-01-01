import { describe, expect, it } from 'vitest';
import { CODES, isFresh, toKrwRates } from './exchangeRates';
import { CURRENCIES } from '../src/utils/currency';

describe('환율', () => {
  it('1단위당 원으로 바꿈', () => {
    const rows = [{ date: '2027-01-02', quote: 'KRW', rate: 1331.49 }, { date: '2027-01-02', quote: 'JPY', rate: 162.62 }];
    expect(toKrwRates(rows)).toEqual({ rates: { USD: 1331.49, JPY: 8.18774 }, date: '2027-01-02' });
    expect(() => toKrwRates([])).toThrow();
    expect(() => toKrwRates({ message: 'error' })).toThrow();
  });
  it('하루 안에는 다시 받지 않음', () => {
    expect(isFresh({ fetchedAtMs: 1000 }, 1000 + 3600e3)).toBe(true);
    expect(isFresh({ fetchedAtMs: 1000 }, 1000 + 24 * 3600e3)).toBe(false);
    expect(isFresh(undefined, 0)).toBe(false);
  });
  it('앱의 통화 목록과 같음', () => {
    expect([...CODES].sort()).toEqual(CURRENCIES.map((c) => c.code).filter((c) => c !== 'KRW').sort());
  });
});
