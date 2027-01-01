// src/services/tripBudgetService.js
// 여행 예산 저장 — 일정에 없는 지출(trips/{id}/expenses), 정산 기록(trips/{id}/settlements), 여행 문서의 예산·한도·환율.
// 일정 비용의 결제 표시는 일정 항목의 payment 필드(mutateTripSchedule 트랜잭션).
//  payment: null(아직) | { payer: uid|'shared', rate: 낼 때 환율, billKrw: 카드 청구 원화(0=없음), split: 정산 대상인지, atMs }
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { safeAddDoc, safeDeleteDoc, safeUpdateDoc } from './offlineWrite';
import { reportSubscribeError } from './subscribeError';
import { mutateTripSchedule } from './tripService';

const subscribeList = (name) => (tripId, callback, onError) => onSnapshot(collection(db, 'trips', tripId, name), (snap) => {
  callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0)));
}, (error) => reportSubscribeError(name, error, onError));

export const subscribeExpenses = subscribeList('expenses');
export const subscribeSettlements = subscribeList('settlements');

export const addExpense = (tripId, data, uid) => safeAddDoc(collection(db, 'trips', tripId, 'expenses'), {
  ...data, createdBy: uid, createdAtMs: Date.now(),
});
export const updateExpense = (tripId, expenseId, data) => safeUpdateDoc(doc(db, 'trips', tripId, 'expenses', expenseId), data);
export const deleteExpense = (tripId, expenseId) => safeDeleteDoc(doc(db, 'trips', tripId, 'expenses', expenseId));

// { items: [{ ref, title, amount, payer, share }], from, to, amount } — from/to는 uid, 주고받을 돈이 없으면 amount 0
export const addSettlement = (tripId, data, uid) => safeAddDoc(collection(db, 'trips', tripId, 'settlements'), {
  ...data, createdBy: uid, createdAtMs: Date.now(),
});
export const deleteSettlement = (tripId, settlementId) => safeDeleteDoc(doc(db, 'trips', tripId, 'settlements', settlementId));

/** 여행 문서의 예산 관련 값만 — { budget, categoryLimits, manualRate } */
export const updateTripBudget = (tripId, patch) => safeUpdateDoc(doc(db, 'trips', tripId), patch);

/** 일정 비용의 결제 표시(금액을 실제 낸 값으로 같이 고칠 수 있음) */
export const setSchedulePayment = (tripId, day, scheduleId, patch) => mutateTripSchedule(tripId, day, (current) => (
  current.map((s) => (s.id === scheduleId ? { ...s, ...patch } : s))
));
