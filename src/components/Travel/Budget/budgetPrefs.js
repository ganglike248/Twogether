// src/components/Travel/Budget/budgetPrefs.js
// 이 기기에만 기억하는 예산 화면 설정 — [냈어요] 창 건너뛰기(여행별, 마지막에 고른 낸 사람), 정산 나누기 초안(여행별)
const PAY_SKIP_KEY = 'twogether_trip_pay_skip';
const DRAFT_KEY = 'twogether_trip_settle_draft';

const read = (key) => { try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { return {}; } };
const write = (key, tripId, value) => {
  try {
    const map = read(key);
    if (value) map[tripId] = value; else delete map[tripId];
    localStorage.setItem(key, JSON.stringify(map));
  } catch { /* 기억만 못 함 */ }
};

export const getPaySkip = (tripId) => read(PAY_SKIP_KEY)[tripId] || null; // { payer } | null
export const setPaySkip = (tripId, payer) => write(PAY_SKIP_KEY, tripId, payer ? { payer } : null);
export const getSettleDraft = (tripId) => read(DRAFT_KEY)[tripId] || {};
export const setSettleDraft = (tripId, drafts) => write(DRAFT_KEY, tripId, Object.keys(drafts).length ? drafts : null);
