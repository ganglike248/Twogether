// src/services/exchangeRateService.js
// 환율 — 서버가 하루 한 번 받아 둔 exchangeRates/latest를 구독. 값이 없거나 오래됐으면 콜러블로 갱신을 부탁함(앱 실행당 한 번).
import { doc, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functionsInstance } from '../firebase';

const STALE_MS = 24 * 60 * 60 * 1000;
let asked = false;

const askRefresh = () => {
  if (asked) return;
  asked = true;
  httpsCallable(functionsInstance, 'refreshExchangeRates')().catch((error) => {
    asked = false; // 다음에 화면을 열 때 다시 시도
    console.warn('환율 갱신 실패:', error?.code || error);
  });
};

/** callback({ rates: { JPY: 1엔당 원 }, date } | null) — 실패해도 화면은 막지 않음(직접 적기로 계속 쓸 수 있음) */
export const subscribeExchangeRates = (callback) => onSnapshot(doc(db, 'exchangeRates', 'latest'), (snap) => {
  const data = snap.exists() ? snap.data() : null;
  callback(data);
  if (!snap.metadata.fromCache && (!data || Date.now() - (data.fetchedAtMs || 0) > STALE_MS)) askRefresh();
}, (error) => {
  console.warn('[subscribe:exchangeRates]', error?.code || error);
  callback(null);
});
