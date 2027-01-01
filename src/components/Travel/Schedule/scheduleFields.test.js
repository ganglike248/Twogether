import { describe, expect, it } from 'vitest';
import { getSpanEntries, hoursOn, isSectionOpen, toForm, toggleHoursMode, toScheduleData, weekdayIndex } from './scheduleFields';

const weekly = (week) => ({ mode: 'weekly', daily: '', week });
const WEEK = [{ text: '', off: true }, ...Array.from({ length: 6 }, () => ({ text: '11:00–21:00', off: false }))];

describe('영업시간', () => {
  it('월요일이 0', () => {
    expect(weekdayIndex(new Date(2027, 1, 8))).toBe(0);
    expect(weekdayIndex(new Date(2027, 1, 14))).toBe(6);
  });
  it('가는 날 요일의 시간·휴무', () => {
    expect(hoursOn(weekly(WEEK), 0)).toEqual({ text: '월요일은 쉬어요', off: true });
    expect(hoursOn(weekly(WEEK), 3)).toEqual({ text: '목 11:00–21:00', off: false });
    expect(hoursOn({ mode: 'daily', daily: ' 09:00–18:00 ', week: [] }, 3).text).toBe('매일 09:00–18:00');
    expect(hoursOn(weekly([]), 3)).toBeNull();
    expect(hoursOn(undefined, 3)).toBeNull();
  });
  it('요일별로 바꿀 때 매일 시간을 채우고, 되돌려도 남음', () => {
    const w = toggleHoursMode({ mode: 'daily', daily: '10:00–20:00', week: [] });
    expect(w.week).toHaveLength(7);
    expect(w.week[6].text).toBe('10:00–20:00');
    expect(toggleHoursMode(w)).toMatchObject({ mode: 'daily', daily: '10:00–20:00' });
  });
});

describe('칸 열림', () => {
  it('종류에 맞는 칸만 열고, 직접 연 칸·값이 있는 칸은 유지', () => {
    const form = toForm({ category: 'food' });
    expect(isSectionOpen(form, 'hours')).toBe(true);
    expect(isSectionOpen(form, 'booking')).toBe(false);
    expect(isSectionOpen(form, 'booking', { booking: true })).toBe(true);
    expect(isSectionOpen(form, 'hours', { hours: false })).toBe(false);
    expect(isSectionOpen(toForm({ category: 'etc', bookingCode: 'A1' }), 'booking', { booking: false })).toBe(true);
  });
});

describe('폼 ↔ 저장 값', () => {
  it('예전 일정도 그대로 열리고, 저장 값에 undefined가 없음', () => {
    const form = toForm({ title: '카페', description: '메모\nhttps://a.com/x', cost: 12000 });
    expect(form).toMatchObject({ url: 'https://a.com/x', description: '메모', cost: '12,000' });
    const data = toScheduleData(form, 2);
    expect(data).toMatchObject({ url: 'https://a.com/x', cost: 12000, hours: null, endDay: null });
    expect(Object.values(data)).not.toContain(undefined);
  });
  it('끝나는 날은 숙소·항공만 저장하고 시작일보다 앞설 수 없음', () => {
    expect(toScheduleData({ ...toForm({ category: 'stay' }), endDay: 1 }, 3).endDay).toBe(3);
    expect(toScheduleData({ ...toForm({ category: 'food' }), endDay: 4 }, 1).endDay).toBeNull();
  });
});

describe('비용 — 통화와 결제', () => {
  it('새 비용은 여행 통화, 예전 비용은 원화', () => {
    expect(toForm(null, 'JPY').currency).toBe('JPY');
    expect(toForm({ cost: 12000 }, 'JPY')).toMatchObject({ currency: 'KRW', cost: '12,000', payer: null });
  });
  it('아직이면 payment 없음, 냈으면 지금 환율', () => {
    const form = { ...toForm(null, 'JPY'), cost: '3,800' };
    expect(toScheduleData(form, 1, { rate: 9.5 })).toMatchObject({ cost: 3800, currency: 'JPY', payment: null });
    expect(toScheduleData({ ...form, payer: 'me' }, 1, { rate: 9.5 }).payment).toMatchObject({ payer: 'me', rate: 9.5, split: true });
    expect(toScheduleData({ ...form, cost: '', payer: 'me' }, 1, { rate: 9.5 }).payment).toBeNull();
  });
  it('이미 낸 비용은 낼 때 환율을 지키고, 금액을 고치면 청구 금액만 지움', () => {
    const before = { cost: 1000, currency: 'JPY', payment: { payer: 'me', rate: 9, billKrw: 9300, split: false, atMs: 1 } };
    expect(toScheduleData(toForm(before), 1, { before, rate: 10 }).payment).toEqual(before.payment);
    expect(toScheduleData({ ...toForm(before), cost: '2,000' }, 1, { before, rate: 10 }).payment).toMatchObject({ rate: 9, billKrw: 0 });
    expect(toScheduleData({ ...toForm(before), currency: 'KRW' }, 1, { before, rate: 1 }).payment).toMatchObject({ rate: 1, billKrw: 0 });
  });
});

describe('getSpanEntries', () => {
  const days = { 1: [
    { id: 'h', category: 'stay', endDay: 4, endTime: '11:00' }, { id: 'f', category: 'flight', endDay: 2, endTime: '06:10' },
    { id: 'x', category: 'food', endDay: 3 },
  ] };
  const at = (day) => getSpanEntries(days, day).map((e) => [e.schedule.id, e.label, e.time]);
  it('숙박 중·체크아웃·다음 날 도착', () => {
    expect(at(1)).toEqual([]);
    expect(at(2)).toEqual([['h', '숙박 중', ''], ['f', '도착', '06:10']]);
    expect(at(3)).toEqual([['h', '숙박 중', '']]);
    expect(at(4)).toEqual([['h', '체크아웃', '11:00']]);
  });
});
