import { describe, it, expect } from 'vitest';
import { monthRange, addMonths, dayDiff, overlaps, eachDay, anniversariesInRange } from './recapDates';

describe('recapDates', () => {
  it('monthRange: 2월 윤년', () => {
    expect(monthRange(2024, 2)).toEqual({ fromStr: '2024-02-01', toStr: '2024-02-29', days: 29 });
  });
  it('addMonths: 해 넘김', () => {
    expect(addMonths(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(addMonths(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
  });
  it('dayDiff·overlaps·eachDay', () => {
    expect(dayDiff('2026-02-27', '2026-03-01')).toBe(2);
    expect(overlaps('2026-01-30', '2026-02-02', '2026-02-01', '2026-02-28')).toBe(true);
    expect(eachDay('2026-12-30', '2027-01-01')).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
  });
  it('anniversariesInRange: 100일은 시작일=1일째, 주년', () => {
    expect(anniversariesInRange('2024-01-01', '2024-04-01', '2024-04-30')).toEqual([{ dateStr: '2024-04-09', label: '100일' }]);
    expect(anniversariesInRange('2024-01-01', '2025-01-01', '2025-01-01')).toEqual([{ dateStr: '2025-01-01', label: '1주년' }]);
    expect(anniversariesInRange(null, '2025-01-01', '2025-12-31')).toEqual([]);
  });
});

describe('함께한 일정 / 각자 일정 구분', () => {
  it('커플 일정과 종류 없는 예전 일정만 함께한 일정으로 봄', async () => {
    const { isDateEvent } = await import('./recapDates');
    expect(isDateEvent({ eventType: 'couple' })).toBe(true);
    expect(isDateEvent({})).toBe(true);
    expect(isDateEvent({ eventType: 'boyfriend' })).toBe(false);
    expect(isDateEvent({ eventType: 'girlfriend' })).toBe(false);
  });

  it('각자 일정은 사람별로 세고 0개인 사람은 뺌', async () => {
    const { soloCounts } = await import('./recapDates');
    const events = [{ eventType: 'couple' }, { eventType: 'boyfriend' }, { eventType: 'boyfriend' }];
    const out = soloCounts(events, ['a', 'b'], (uid) => ({ a: '철수', b: '영희' })[uid]);
    expect(out).toEqual([{ role: 'boyfriend', name: '철수', count: 2 }]);
  });
});
