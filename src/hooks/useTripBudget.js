// src/hooks/useTripBudget.js
// 여행 상세의 예산 데이터 — 지출·정산·환율 구독 + 일정 비용까지 합친 목록(entries). 계산은 Travel/Budget/budgetLogic.js
import { useEffect, useMemo, useState } from 'react';
import { subscribeExpenses, subscribeSettlements } from '../services/tripBudgetService';
import { subscribeExchangeRates } from '../services/exchangeRateService';
import { subscribeWithPermissionRetry } from '../services/subscribeError';
import { buildEntries, summarize } from '../components/Travel/Budget/budgetLogic';
import { isForeign } from '../utils/currency';

const useTripList = (subscribe, tripId) => {
  const [state, setState] = useState({ tripId: null, items: [] });
  useEffect(() => subscribeWithPermissionRetry((onErr) => subscribe(tripId, (items) => setState({ tripId, items }), (err) => {
    const result = onErr(err);
    if (result !== 'retry') setState({ tripId, items: [] });
    return result;
  })), [subscribe, tripId]);
  return { items: state.tripId === tripId ? state.items : [], loading: state.tripId !== tripId };
};

export const useTripBudget = (trip, scheduleDocs, tripDays) => {
  const { items: expenses, loading } = useTripList(subscribeExpenses, trip.id);
  const { items: settlements } = useTripList(subscribeSettlements, trip.id);
  const [exchange, setExchange] = useState(null);

  // 외화를 쓰는 여행에서만 환율을 읽음
  const needsRate = isForeign(trip.currency)
    || expenses.some((e) => isForeign(e.currency))
    || scheduleDocs.some((d) => (d.schedules || []).some((s) => isForeign(s.currency)));
  useEffect(() => (needsRate ? subscribeExchangeRates(setExchange) : undefined), [needsRate]);

  const entries = useMemo(
    () => buildEntries({ trip, scheduleDocs, expenses, rates: exchange?.rates, tripDays }),
    [trip, scheduleDocs, expenses, exchange, tripDays],
  );
  const summary = useMemo(() => summarize(entries, trip.budget || 0), [entries, trip.budget]);
  return { entries, expenses, settlements, summary, exchange, loading };
};
