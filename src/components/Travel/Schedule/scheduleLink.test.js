import { describe, expect, it } from 'vitest';
import { normalizeScheduleLink, splitScheduleLink } from './scheduleLink';

describe('splitScheduleLink', () => {
  it('링크 칸이 있으면 설명은 그대로', () => {
    expect(splitScheduleLink({ url: 'https://a.com', description: '메모\nhttps://b.com' }))
      .toEqual({ url: 'https://a.com', description: '메모\nhttps://b.com' });
  });
  it('예전 일정은 설명 끝 줄의 링크를 떼어냄', () => {
    expect(splitScheduleLink({ description: '메모\nhttps://naver.me/x' })).toEqual({ url: 'https://naver.me/x', description: '메모' });
    expect(splitScheduleLink({ description: 'https://naver.me/x' })).toEqual({ url: 'https://naver.me/x', description: '' });
  });
  it('문장 속 링크나 빈 일정은 건드리지 않음', () => {
    expect(splitScheduleLink({ description: '예약 https://a.com' })).toEqual({ url: '', description: '예약 https://a.com' });
    expect(splitScheduleLink(null)).toEqual({ url: '', description: '' });
  });
});

describe('normalizeScheduleLink', () => {
  it('공유 문구·앞이 빠진 주소·빈 칸·잘못된 값', () => {
    expect(normalizeScheduleLink('[네이버지도] 카페 https://naver.me/x')).toBe('https://naver.me/x');
    expect(normalizeScheduleLink('naver.me/x')).toBe('https://naver.me/x');
    expect(normalizeScheduleLink(' ')).toBe('');
    expect(normalizeScheduleLink('안목해변')).toBeNull();
    expect(normalizeScheduleLink('javascript:alert(1)')).toBeNull();
  });
});
