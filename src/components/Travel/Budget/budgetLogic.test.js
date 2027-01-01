import { describe, expect, it } from 'vitest';
import {
  SHARED, buildEntries, calcSettlement, getDueEntries, groupByCategory, groupByDay, paidTotals, perDayLeft, summarize,
} from './budgetLogic';
import { formatAmountInput, formatMoney, formatRate, parseAmount } from '../../../utils/currency';

const ME = 'me'; const YOU = 'you';
const trip = { currency: 'JPY' };
const rates = { JPY: 9.5, USD: 1300 };
const scheduleDocs = [
  { day: 1, schedules: [
    { id: 'lunch', title: '초밥', category: 'food', time: '12:30', cost: 3800, currency: 'JPY' },
    { id: 'hotel', title: '호텔', category: 'stay', time: '15:00', cost: 48000, currency: 'JPY', payment: { payer: ME, rate: 9, split: true } },
    { id: 'free', title: '산책', category: 'sight', cost: 0 },
    { id: 'old', title: '예전 일정', cost: 12000 }, // 통화·결제 정보가 없던 일정
  ] },
  { day: 9, schedules: [{ id: 'out', title: '기간 밖', cost: 99999 }] },
];
const expenses = [
  { id: 'air', title: '항공권', category: 'flight', day: 0, amount: 412000, currency: 'KRW', payment: { payer: SHARED, rate: 1 } },
  { id: 'snack', title: '간식', category: 'food', day: 1, amount: 1240, currency: 'JPY', payment: { payer: YOU, rate: 9.5, split: true } },
  { id: 'gift', title: '선물', category: 'shopping', day: 2, amount: 4000, currency: 'JPY', payment: { payer: YOU, rate: 9.5, split: false, billKrw: 39000 } },
];
const entries = buildEntries({ trip, scheduleDocs, expenses, rates, tripDays: 3 });
const krw = Object.fromEntries(entries.map((e) => [e.id, e.krw]));

describe('원화 계산', () => {
  it('예정은 지금 환율, 낸 돈은 낼 때 환율, 청구 금액이 있으면 그 금액', () => {
    expect(krw).toEqual({ lunch: 36100, hotel: 432000, old: 12000, air: 412000, snack: 11780, gift: 39000 });
  });
  it('직접 적은 환율은 예정인 돈만 바꿈', () => {
    const changed = buildEntries({ trip: { ...trip, manualRate: 10 }, scheduleDocs, expenses, rates, tripDays: 3 });
    expect(changed.find((e) => e.id === 'lunch').krw).toBe(38000);
    expect(changed.find((e) => e.id === 'hotel').krw).toBe(432000);
  });
  it('환율을 모르면 0원으로 세되 표시함', () => {
    const e = buildEntries({ trip, scheduleDocs, expenses: [], rates: null, tripDays: 3 }).find((x) => x.id === 'lunch');
    expect(e).toMatchObject({ krw: 0, unknownRate: true });
  });
});

describe('합계', () => {
  it('쓴 돈·쓸 예정·남는 돈', () => {
    expect(summarize(entries, 1000000)).toEqual({ spent: 894780, planned: 48100, total: 942880, left: 57120 });
  });
  it('분류별 한도 초과, 한도가 없으면 초과 없음', () => {
    const g = Object.fromEntries(groupByCategory(entries, { food: 40000 }).map((c) => [c.key, c]));
    expect(g.food).toMatchObject({ total: 47880, over: 7880 });
    expect(g.stay.over).toBe(0);
    expect(g.etc.total).toBe(12000);
  });
  it('날짜별 — 출발 전은 지출이 있을 때만', () => {
    expect(groupByDay(entries, 3).map((d) => [d.day, d.total])).toEqual([[0, 412000], [1, 491880], [2, 39000], [3, 0]]);
    expect(groupByDay([], 2).map((d) => d.day)).toEqual([1, 2]);
  });
  it('하루에 더 쓸 수 있는 돈', () => {
    expect(perDayLeft({ left: 293920, budget: 1, tripDays: 4, phase: 'ongoing', todayDay: 1 })).toEqual({ days: 4, amount: 73000 });
    expect(perDayLeft({ left: 50000, budget: 1, tripDays: 4, phase: 'ongoing', todayDay: 4 })).toEqual({ days: 1, amount: 50000 });
    expect(perDayLeft({ left: -5, budget: 1, tripDays: 4, phase: 'upcoming' }).amount).toBe(0);
    expect(perDayLeft({ left: 1, budget: 0, tripDays: 4, phase: 'upcoming' })).toBeNull();
  });
});

describe('정산', () => {
  const due = getDueEntries(entries, []);
  it('모은 돈은 빠지고, 정산 안 함은 꺼진 채 시작, 기본은 반반', () => {
    expect(due.map((e) => e.id)).toEqual(['hotel', 'snack', 'gift']);
    const { items, net } = calcSettlement(due, {}, ME);
    expect(items.map((i) => [i.ref, i.share])).toEqual([['s:hotel', 216000], ['e:snack', 5890]]);
    expect(net).toBe(216000 - 5890);
  });
  it('두 사람이 각자 계산해도 같은 금액(방향만 반대)', () => {
    expect(calcSettlement(due, {}, YOU).net).toBe(-calcSettlement(due, {}, ME).net);
  });
  it('비율과 금액', () => {
    const drafts = { 's:hotel': { myPct: 100 }, 'e:snack': { mode: 'won', won: 999999 }, 'e:gift': { on: true, myPct: 30 } };
    const { items, net } = calcSettlement(due, drafts, ME);
    expect(items.map((i) => i.share)).toEqual([0, 11780, 11700]);
    expect(net).toBe(-(11780 + 11700));
  });
  it('정산한 항목은 목록에서 빠짐', () => {
    expect(getDueEntries(entries, [{ items: [{ ref: 's:hotel' }] }]).map((e) => e.id)).toEqual(['snack', 'gift']);
  });
  it('낸 사람별 합계', () => {
    expect(paidTotals(entries)).toEqual({ me: 432000, you: 50780, shared: 412000 });
  });
});

describe('금액 글자', () => {
  it('통화별 입력·표시', () => {
    expect(formatAmountInput('1234567', 'JPY')).toBe('1,234,567');
    expect(formatAmountInput('12.505', 'USD')).toBe('12.50');
    expect(formatAmountInput('12.5', 'KRW')).toBe('125');
    expect(formatAmountInput('.5', 'USD')).toBe('0.5');
    expect(parseAmount('1,234.5')).toBe(1234.5);
    expect(formatMoney(3800, 'JPY')).toBe('¥3,800');
    expect(formatMoney(3800)).toBe('3,800원');
    expect(formatRate(9.5, 'JPY')).toBe('100엔 950원');
  });
});
