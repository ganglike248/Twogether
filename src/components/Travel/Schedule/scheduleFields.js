// src/components/Travel/Schedule/scheduleFields.js
// 일정 창의 칸 구성(종류별로 자동으로 열리는 칸)과 영업시간·여러 날 일정 계산 — 순수 함수(scheduleFields.test.js).
// 모든 일정은 같은 칸을 쓰고, 종류는 "처음에 어떤 칸을 열어 둘지"만 정함. 값이 있는 칸은 종류를 바꿔도 항상 열려 있음.
import { formatAmountInput, parseAmount } from '../../../utils/currency';
import { normalizeScheduleLink, splitScheduleLink } from './scheduleLink';

// 옵션 칸 — 화면 순서와 같음. fields: 이 칸에 들어가는 폼 값
export const SECTIONS = [
  { key: 'link', label: '링크', fields: ['url'] },
  { key: 'hours', label: '영업시간', fields: [] },
  { key: 'flight', label: '항공편', fields: ['flightNo', 'seat'] },
  { key: 'booking', label: '예약 정보', fields: ['bookingCode', 'bookingSite'] },
  { key: 'photo', label: '사진', fields: [] },
  { key: 'cost', label: '비용', fields: ['cost'] },
  { key: 'memo', label: '메모', fields: ['description'] },
];

const AUTO_OPEN = {
  food: ['link', 'hours', 'cost'],
  cafe: ['link', 'hours', 'cost'],
  sight: ['link', 'hours', 'booking', 'cost'],
  activity: ['link', 'hours', 'booking', 'cost'],
  shopping: ['hours', 'cost'],
  stay: ['booking', 'photo', 'cost'],
  flight: ['flight', 'booking', 'photo', 'cost'],
  transit: ['booking', 'photo', 'cost'],
};

// 체크아웃·도착처럼 끝나는 날이 따로 있는 종류 / 위치 대신 출발·도착을 적는 종류
export const isSpanCategory = (category) => category === 'stay' || category === 'flight';
export const isMoveCategory = (category) => category === 'flight' || category === 'transit';

export const WEEKDAYS = ['월', '화', '수', '목', '금', '토', '일'];
export const weekdayIndex = (date) => (date.getDay() + 6) % 7; // 월=0

// ===== 영업시간: { mode: 'daily'|'weekly', daily: '11:00–21:00', week: [{ text, off }] × 7 } =====
export const emptyHours = () => ({ mode: 'daily', daily: '', week: [] });
const normalizeWeek = (week) => WEEKDAYS.map((_, i) => ({ text: week?.[i]?.text || '', off: !!week?.[i]?.off }));

export const hasHours = (hours) => {
  if (!hours) return false;
  if (hours.mode === 'weekly') return (hours.week || []).some((d) => d.off || (d.text || '').trim());
  return !!(hours.daily || '').trim();
};

// 매일 ↔ 요일마다 전환 — 적어 둔 값을 버리지 않음(처음 요일별로 바꿀 땐 '매일' 시간을 모든 요일에 채움)
export const toggleHoursMode = (hours) => {
  const current = hours || emptyHours();
  if (current.mode === 'weekly') return { ...current, mode: 'daily' };
  const week = current.week?.length ? normalizeWeek(current.week) : WEEKDAYS.map(() => ({ text: current.daily || '', off: false }));
  return { ...current, mode: 'weekly', week };
};

// 그 요일의 영업시간 { text: '목 10:00–15:00', off } — 적은 게 없으면 null
export const hoursOn = (hours, weekday) => {
  if (!hasHours(hours)) return null;
  if (hours.mode !== 'weekly') return { text: `매일 ${hours.daily.trim()}`, off: false };
  const day = hours.week?.[weekday];
  if (day?.off) return { text: `${WEEKDAYS[weekday]}요일은 쉬어요`, off: true };
  const text = (day?.text || '').trim();
  return text ? { text: `${WEEKDAYS[weekday]} ${text}`, off: false } : null;
};

const cleanHours = (hours) => {
  if (!hasHours(hours)) return null;
  if (hours.mode !== 'weekly') return { mode: 'daily', daily: hours.daily.trim(), week: [] };
  return { mode: 'weekly', daily: '', week: normalizeWeek(hours.week).map((d) => ({ text: d.off ? '' : d.text.trim(), off: d.off })) };
};

// ===== 폼 ↔ 저장 값 =====
// defaultCurrency: 새 비용의 통화(여행의 현지 통화)
export const toForm = (schedule, defaultCurrency = 'KRW') => {
  const s = schedule || {};
  const { url, description } = splitScheduleLink(s);
  return {
    title: s.title || '', category: s.category || '', time: s.time || '', endTime: s.endTime || '', endDay: s.endDay || null,
    location: s.location || '', from: s.from || '', to: s.to || '', url, hours: s.hours || emptyHours(),
    flightNo: s.flightNo || '', seat: s.seat || '', bookingCode: s.bookingCode || '', bookingSite: s.bookingSite || '',
    currency: s.currency || (s.cost ? 'KRW' : defaultCurrency),
    cost: s.cost ? formatAmountInput(s.cost, s.currency) : '', payer: s.payment?.payer || null, photos: s.photos || [], description,
  };
};

const TRIMMED = ['title', 'location', 'from', 'to', 'flightNo', 'seat', 'bookingCode', 'bookingSite', 'description'];

// before: 고치기 전 일정, rate: 지금 환율 — 이미 낸 비용은 낼 때 환율·청구 금액을 그대로 둠(통화를 바꿨으면 지금 환율)
export const toScheduleData = (form, day, { before = null, rate = null } = {}) => {
  const { payer, ...data } = form;
  const cost = parseAmount(form.cost);
  const kept = before?.payment && (before.currency || 'KRW') === form.currency ? before.payment : null;
  TRIMMED.forEach((key) => { data[key] = (form[key] || '').trim(); });
  return {
    ...data,
    url: normalizeScheduleLink(form.url) || '',
    hours: cleanHours(form.hours),
    cost,
    payment: cost > 0 && payer ? {
      payer,
      rate: kept?.rate || rate,
      billKrw: kept && before.cost === cost ? kept.billKrw || 0 : 0,
      split: kept?.split ?? true,
      atMs: kept?.atMs || Date.now(),
    } : null,
    endDay: isSpanCategory(form.category) ? Math.max(form.endDay || day, day) : null,
  };
};

export const isSectionFilled = (form, key) => {
  if (key === 'hours') return hasHours(form.hours);
  if (key === 'photo') return form.photos.length > 0;
  return SECTIONS.find((s) => s.key === key).fields.some((f) => String(form[f] || '').trim());
};

// opened: 사용자가 직접 열거나(true) 접은(false) 칸
export const isSectionOpen = (form, key, opened = {}) => (
  isSectionFilled(form, key) || (opened[key] ?? (AUTO_OPEN[form.category] || []).includes(key))
);

// ===== 여러 날에 걸친 일정 =====
// 이 날에 이어지는 일정(숙박 중·체크아웃·다음 날 도착) — 시작한 날에 한 번만 저장하고 다른 날엔 계산해서 보여줌
export const getSpanEntries = (daySchedules, day) => {
  const entries = [];
  Object.entries(daySchedules).forEach(([key, list]) => {
    const startDay = Number(key);
    if (startDay >= day) return;
    (list || []).forEach((schedule) => {
      if (!isSpanCategory(schedule.category) || !(schedule.endDay >= day)) return;
      const last = schedule.endDay === day;
      if (schedule.category === 'flight' && !last) return;
      const label = schedule.category === 'flight' ? '도착' : last ? '체크아웃' : '숙박 중';
      entries.push({ schedule, startDay, label, time: last ? schedule.endTime || '' : '' });
    });
  });
  return entries.sort((a, b) => a.time.localeCompare(b.time));
};
