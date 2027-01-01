// src/components/Travel/Budget/budgetLogic.js
// 여행 예산 계산(순수 함수, budgetLogic.test.js) — 일정 비용 + 일정에 없는 지출(expenses)을 한 목록으로 보고
// 쓴 돈·쓸 예정·분류별·날짜별·정산을 계산. 화면·저장은 BudgetTab / services/tripBudgetService.js.
import { isForeign } from '../../../utils/currency';

export const SHARED = 'shared'; // 낸 사람 값 — 같이 모은 돈(정산 대상 아님), 그 밖엔 uid

// 예산 분류 — icon은 scheduleCategories의 키(같은 아이콘·색 사용)
export const BUDGET_CATEGORIES = [
  { key: 'flight', label: '항공', icon: 'flight' },
  { key: 'stay', label: '숙소', icon: 'stay' },
  { key: 'food', label: '식비', icon: 'food' },
  { key: 'transit', label: '교통', icon: 'transit' },
  { key: 'sight', label: '관광', icon: 'sight' },
  { key: 'shopping', label: '쇼핑', icon: 'shopping' },
  { key: 'etc', label: '기타', icon: 'etc' },
];
const FROM_SCHEDULE = { cafe: 'food', activity: 'sight' };
export const toBudgetCategory = (category) => {
  const key = FROM_SCHEDULE[category] || category;
  return BUDGET_CATEGORIES.some((c) => c.key === key) ? key : 'etc';
};

// 그 통화의 환율(1단위당 원). 여행에서 직접 적은 환율(trip.manualRate)은 그 여행의 통화에만 씀. 모르면 null
export const rateOf = (currency, trip, rates) => {
  if (!isForeign(currency)) return 1;
  if (trip?.manualRate > 0 && trip.currency === currency) return trip.manualRate;
  return rates?.[currency] || null;
};

// 원화 금액 — 카드 청구 금액이 있으면 그 금액, 낸 돈은 낼 때 환율, 아직이면 지금 환율. 환율을 모르면 null
const toKrw = ({ amount, payment }, rate) => {
  if (payment?.billKrw > 0) return payment.billKrw;
  const used = payment?.rate || rate;
  return used ? Math.round(amount * used) : null;
};

const entryOf = (base, trip, rates) => {
  const rate = rateOf(base.currency, trip, rates);
  const krw = toKrw(base, rate);
  return { ...base, paid: !!base.payment, payer: base.payment?.payer || null, krw: krw ?? 0, unknownRate: krw === null };
};

// scheduleDocs: tripSchedules 문서들 [{ day, schedules }], expenses: trips/{id}/expenses
export const buildEntries = ({ trip, scheduleDocs, expenses, rates, tripDays }) => {
  const fromSchedules = (scheduleDocs || []).filter((d) => d.day <= tripDays).flatMap((d) => (d.schedules || [])
    .filter((s) => s.cost > 0)
    .map((s) => ({
      ref: `s:${s.id}`, kind: 'schedule', id: s.id, scheduleDay: d.day, day: d.day, time: s.time || '', title: s.title,
      category: toBudgetCategory(s.category), iconKey: s.category || 'etc', amount: s.cost, currency: s.currency || 'KRW', payment: s.payment || null,
    })));
  const fromExpenses = (expenses || []).map((e) => ({
    ref: `e:${e.id}`, kind: 'expense', id: e.id, day: Math.min(e.day || 0, tripDays), time: '', title: e.title, createdAtMs: e.createdAtMs || 0,
    category: toBudgetCategory(e.category), iconKey: toBudgetCategory(e.category), amount: e.amount, currency: e.currency || 'KRW', payment: e.payment || null,
  }));
  return [...fromSchedules, ...fromExpenses]
    .map((e) => entryOf(e, trip, rates))
    .sort((a, b) => a.day - b.day || (a.kind === b.kind ? 0 : a.kind === 'schedule' ? -1 : 1) || a.time.localeCompare(b.time) || (a.createdAtMs || 0) - (b.createdAtMs || 0));
};

export const sumKrw = (entries) => entries.reduce((total, e) => total + e.krw, 0);

export const summarize = (entries, budget = 0) => {
  const spent = sumKrw(entries.filter((e) => e.paid));
  const planned = sumKrw(entries.filter((e) => !e.paid));
  return { spent, planned, total: spent + planned, left: budget - spent - planned };
};

export const groupByCategory = (entries, limits = {}) => BUDGET_CATEGORIES.map((category) => {
  const items = entries.filter((e) => e.category === category.key);
  const { spent, planned, total } = summarize(items);
  const limit = limits?.[category.key] || 0;
  return { ...category, items, spent, planned, total, limit, over: limit > 0 ? Math.max(0, total - limit) : 0 };
});

// day 0 = 출발 전
export const groupByDay = (entries, tripDays) => Array.from({ length: tripDays + 1 }, (_, day) => {
  const items = entries.filter((e) => e.day === day);
  return { day, items, total: sumKrw(items) };
}).filter((g) => g.day > 0 || g.items.length > 0);

// 남은 날 하루에 더 쓸 수 있는 돈(천 원 단위로 내림) — 예산이 없거나 지난 여행이면 null
export const perDayLeft = ({ left, budget, tripDays, phase, todayDay }) => {
  if (!budget || phase === 'past') return null;
  const days = phase === 'ongoing' && todayDay ? tripDays - todayDay + 1 : tripDays;
  return { days, amount: Math.max(0, Math.floor(left / days / 1000) * 1000) };
};

// ===== 정산 =====
export const settledRefs = (settlements) => new Set((settlements || []).flatMap((s) => (s.items || []).map((i) => i.ref)));

// 정산할 수 있는 항목 — 개인이 냈고 아직 정산 안 한 것
export const getDueEntries = (entries, settlements) => {
  const done = settledRefs(settlements);
  return entries.filter((e) => e.paid && e.payer !== SHARED && !done.has(e.ref));
};

// 나누는 방법 draft: { on, mode: 'ratio'|'won', myPct, won } — 기본은 반반, '정산 안 함'으로 적은 지출은 꺼진 채 시작
export const draftOf = (entry, drafts = {}) => ({
  on: entry.payment?.split !== false, mode: 'ratio', myPct: 50, won: 0, ...(drafts[entry.ref] || {}),
});

// 낸 사람이 아닌 쪽이 부담할 금액
export const shareOf = (entry, draft, myUid) => {
  if (draft.mode === 'won') return Math.min(entry.krw, Math.max(0, Math.round(draft.won || 0)));
  const otherPct = entry.payer === myUid ? 100 - draft.myPct : draft.myPct;
  return Math.round((entry.krw * otherPct) / 100);
};

// 고른 항목의 결과 — net > 0: 상대가 나에게, < 0: 내가 상대에게
export const calcSettlement = (dueEntries, drafts, myUid) => {
  const items = dueEntries
    .map((entry) => ({ entry, draft: draftOf(entry, drafts) }))
    .filter(({ draft }) => draft.on)
    .map(({ entry, draft }) => ({ ref: entry.ref, title: entry.title, amount: entry.krw, payer: entry.payer, share: shareOf(entry, draft, myUid) }));
  const net = items.reduce((total, i) => total + (i.payer === myUid ? i.share : -i.share), 0);
  return { items, net };
};

export const paidTotals = (entries) => {
  const totals = {};
  entries.filter((e) => e.paid).forEach((e) => { totals[e.payer] = (totals[e.payer] || 0) + e.krw; });
  return totals;
};
