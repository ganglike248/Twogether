// 환율 — 하루 한 번 받아 exchangeRates/latest에 저장(앱은 이 문서만 읽음, 오프라인이면 기기에 남은 마지막 값).
// 출처: Frankfurter(https://frankfurter.dev) — 키 불필요, 상업 이용·저장 가능(2027-01 확인). 여러 기관 고시 환율의 혼합값이라 실제 환전·카드 환율과는 조금 다름.
const axios = require('axios');

// 앱의 utils/currency.js CURRENCIES와 같아야 함(functions/exchangeRates.test.js가 확인)
const CODES = ['JPY', 'USD', 'EUR', 'CNY', 'TWD', 'HKD', 'THB', 'VND', 'SGD', 'PHP', 'GBP', 'AUD'];
const URL = `https://api.frankfurter.dev/v2/rates?base=USD&quotes=${['KRW', ...CODES.filter((c) => c !== 'USD')].join(',')}`;
const REFRESH_MS = 20 * 60 * 60 * 1000; // 하루 한 번(시간이 조금 밀려도 매일 갱신되게 20시간)

// [{ quote, rate, date }](1달러 기준) → { rates: { JPY: 1엔당 원 }, date }. 원화 값이 없으면 오류
const toKrwRates = (rows) => {
  const perUsd = { USD: 1 };
  (Array.isArray(rows) ? rows : []).forEach((r) => { if (r?.quote && r.rate > 0) perUsd[r.quote] = r.rate; });
  if (!perUsd.KRW) throw new Error('no KRW rate');
  const rates = {};
  CODES.forEach((code) => { if (perUsd[code]) rates[code] = Number((perUsd.KRW / perUsd[code]).toPrecision(6)); });
  return { rates, date: rows.find((r) => r.quote === 'KRW').date || '' };
};

const isFresh = (data, nowMs) => !!data?.fetchedAtMs && nowMs - data.fetchedAtMs < REFRESH_MS;

// 저장된 값이 오래됐을 때만 새로 받음. 실패하면 예전 값을 그대로 둠
const refreshExchangeRates = async (db, nowMs = Date.now()) => {
  const ref = db.collection('exchangeRates').doc('latest');
  const snap = await ref.get();
  if (snap.exists && isFresh(snap.data(), nowMs)) return { updated: false };
  const { data } = await axios.get(URL, { timeout: 8000, maxContentLength: 200 * 1024 });
  await ref.set({ ...toKrwRates(data), fetchedAtMs: nowMs });
  return { updated: true };
};

module.exports = { refreshExchangeRates, toKrwRates, isFresh, CODES };
