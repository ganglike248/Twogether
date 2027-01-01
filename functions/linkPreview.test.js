import { describe, expect, it } from 'vitest';
import { buildHours } from './linkPreview';

const d = (day, start, end, extra = {}) => ({ day, businessHours: start ? { start, end } : null, ...extra });
const wrap = (...businessHours) => [{ businessHours }];

describe('buildHours — 네이버 영업시간을 요일별 칸으로', () => {
  it('매일 같으면 한 줄', () => {
    expect(buildHours(wrap(d('매일', '12:00', '24:00'))).hours).toEqual({ mode: 'daily', daily: '12:00–24:00', week: [] });
    expect(buildHours(wrap(...['월', '화', '수', '목', '금', '토', '일'].map((w) => d(w, '10:00', '20:00')))).hours.mode).toBe('daily');
  });
  it('요일마다 다르면 월~일 순서, 휴무와 브레이크타임', () => {
    const { hours, notes } = buildHours(wrap(
      d('목(1/7)', '11:00', '21:00', { breakHours: [{ start: '15:00', end: '17:00' }], lastOrderTimes: [{ time: '20:30' }] }),
      d('월', null, null, { description: '정기휴무 (매주 월요일)' }),
    ));
    expect(hours.week[0]).toEqual({ text: '', off: true });
    expect(hours.week[3]).toEqual({ text: '11:00–21:00', off: false });
    expect(notes).toEqual(['브레이크타임 15:00–17:00', '라스트오더 20:30']);
  });
  it('정보가 없으면 null', () => {
    expect(buildHours(undefined)).toEqual({ hours: null, notes: [] });
  });
});
