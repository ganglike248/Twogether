import { describe, it, expect } from 'vitest';
import { getActiveTheme, themeEndLabel, THEME_SCHEDULE } from './themeSchedule';

describe('이벤트 테마 기간', () => {
  it('크리스마스는 12월 1일 00:00부터 12월 31일 23:59까지', () => {
    expect(getActiveTheme(new Date(2026, 10, 30, 23, 59))).toBeNull();
    expect(getActiveTheme(new Date(2026, 11, 1, 0, 0))?.id).toBe('xmas');
    expect(getActiveTheme(new Date(2026, 11, 31, 23, 59))?.id).toBe('xmas');
    expect(getActiveTheme(new Date(2027, 0, 1, 0, 0))).toBeNull();
  });

  it('끝나는 날 문구', () => {
    expect(themeEndLabel(THEME_SCHEDULE[0])).toBe('12월 31일까지');
  });

  it('테마 id는 겹치지 않음', () => {
    const ids = THEME_SCHEDULE.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
