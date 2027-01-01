// src/components/Travel/Budget/BudgetTab.jsx
// 여행 상세의 예산 탭 — 남는 돈 요약 + 분류별·날짜별·정산. 창은 전부 주소(?modal=expense|pay|rate|limits)에서 열림.
import React, { useState } from 'react';
import { MdChevronRight } from 'react-icons/md';
import { toast } from 'react-toastify';
import { CategoryList, DayList } from './BudgetLists';
import SettleView from './SettleView';
import ExpenseSheet from './ExpenseSheet';
import PaySheet from './PaySheet';
import { LimitSheet, RateSheet } from './BudgetSettingSheets';
import { useBudgetPeople } from './useBudgetPeople';
import { perDayLeft, rateOf } from './budgetLogic';
import { getPaySkip, setPaySkip } from './budgetPrefs';
import TravelTabSkeleton from '../TravelTabSkeleton';
import './Budget.css';
import { isOffline } from '../../../services/offlineWrite';
import {
  addExpense, addSettlement, deleteExpense, deleteSettlement, setSchedulePayment, updateExpense, updateTripBudget,
} from '../../../services/tripBudgetService';
import { getFriendlyErrorMessage } from '../../../utils/errorMessages';
import { formatRate, formatWon, isForeign } from '../../../utils/currency';

const VIEWS = [['category', '분류별'], ['day', '날짜별'], ['settle', '정산']];
const width = (part, whole) => `${whole > 0 ? Math.min(100, (part / whole) * 100) : 0}%`;

// 저장하고 결과를 알림 — 성공하면 true
const run = async (action, success) => {
  try {
    await action();
    if (success) toast.success(success);
    return true;
  } catch (error) {
    console.error('예산 저장 실패:', error);
    toast.error(getFriendlyErrorMessage(error, '저장하지 못했어요. 잠시 후 다시 시도해 주세요.'));
    return false;
  }
};

const BudgetTab = ({ trip, tripDays, data, qm, phase, todayDay, dayOptions, getDayDate, onOpenSchedule }) => {
  const { entries, expenses, settlements, summary, exchange, loading } = data;
  const people = useBudgetPeople();
  const { myUid, payers, nameOf } = people;
  const [view, setView] = useState('category');
  const budget = trip.budget || 0;
  const foreign = isForeign(trip.currency);
  const rate = rateOf(trip.currency, trip, exchange?.rates);
  const base = Math.max(budget, summary.total);

  // 결제 표시 저장 — 일정 비용은 일정 항목에, 그 밖엔 지출 문서에
  const savePayment = (entry, amount, payment) => (entry.kind === 'schedule'
    ? setSchedulePayment(trip.id, entry.scheduleDay, entry.id, { cost: amount, payment })
    : updateExpense(trip.id, entry.id, { amount, payment }));

  const markPaid = async (entry, { amount, payer }) => {
    // 일정은 트랜잭션이라 오프라인이면 저장할 수 없음
    if (entry.kind === 'schedule' && isOffline()) {
      toast.info('오프라인이에요. 연결되면 다시 눌러 주세요.', { toastId: 'budget-offline' });
      return false;
    }
    const payment = { payer, rate: rateOf(entry.currency, trip, exchange?.rates), billKrw: 0, split: true, atMs: Date.now() };
    const ok = await run(() => savePayment(entry, amount, payment));
    if (ok) {
      toast.success(({ closeToast }) => (
        <span className="bg-toast">
          쓴 돈으로 옮겼어요
          <button type="button" onClick={() => { closeToast(); run(() => savePayment(entry, entry.amount, null), '되돌렸어요.'); }}>되돌리기</button>
        </span>
      ));
    }
    return ok;
  };

  const handlePay = (entry) => {
    const skip = getPaySkip(trip.id);
    if (skip) markPaid(entry, { amount: entry.amount, payer: skip.payer });
    else qm.open('pay', { ref: entry.ref });
  };
  const handlePaySubmit = async (entry, { amount, payer, skip }) => {
    if (!(await markPaid(entry, { amount, payer }))) return;
    if (skip) setPaySkip(trip.id, payer);
    qm.close();
  };
  const handleOpen = (entry) => (entry.kind === 'schedule' ? onOpenSchedule(entry) : qm.open('expense', { e: entry.id }));
  const closeAfter = async (promise) => { if (await promise) qm.close(); };

  const editing = qm.modal === 'expense' ? expenses.find((e) => e.id === qm.get('e')) : null;
  const paying = qm.modal === 'pay' ? entries.find((e) => e.ref === qm.get('ref') && !e.paid) : null;
  const rowProps = { nameOf, onOpen: handleOpen, onPay: handlePay };

  return (
    <div className="bg-tab">
      <div className="bg-summary">
        <div className="bg-summary-top">
          <span>{!budget ? '이번 여행에 드는 돈' : summary.left < 0 ? '예산을 넘었어요' : '남는 돈'}</span>
          {foreign && (
            <button type="button" className="tl-chip" onClick={() => qm.open('rate')}>
              {rate ? formatRate(rate, trip.currency) : '환율 적기'}<MdChevronRight className="tl-chip-arrow" aria-hidden="true" />
            </button>
          )}
        </div>
        <strong className={`bg-left ${budget && summary.left < 0 ? 'over' : ''}`}>{formatWon(budget ? Math.abs(summary.left) : summary.total)}</strong>
        {base > 0 && (
          <div className="bg-bar" aria-hidden="true">
            <span className="spent" style={{ width: width(summary.spent, base) }} />
            <span className="plan" style={{ width: width(summary.planned, base) }} />
          </div>
        )}
        <div className="bg-totals">
          <span><b className="bg-spent-text">쓴 돈</b>{formatWon(summary.spent)}</span>
          <span><b className="bg-plan-text">쓸 예정</b>{formatWon(summary.planned)}</span>
          <button type="button" onClick={() => qm.open('limits')}>
            <b>총예산</b>{budget ? formatWon(budget) : '정하기'}<MdChevronRight aria-hidden="true" />
          </button>
        </div>
        {entries.some((e) => e.unknownRate) && (
          <p className="bg-hint bad">환율을 아직 몰라서 외화 금액은 합계에 빠져 있어요.</p>
        )}
      </div>

      <div className="bg-views" role="group" aria-label="예산 보기">
        {VIEWS.map(([key, label]) => (
          <button key={key} type="button" className={view === key ? 'on' : ''} aria-pressed={view === key} onClick={() => setView(key)}>{label}</button>
        ))}
      </div>

      <div className="bg-list">
        {loading ? <TravelTabSkeleton rows={4} /> : (
          <>
            {view !== 'settle' && entries.length === 0 && (
              <p className="bg-empty">아직 적은 비용이 없어요.<br />일정에 비용을 적거나 아래 + 버튼으로 지출을 추가해 보세요.</p>
            )}
            {view === 'category' && entries.length > 0 && <CategoryList entries={entries} limits={trip.categoryLimits} {...rowProps} />}
            {view === 'day' && entries.length > 0 && (
              <DayList entries={entries} tripDays={tripDays} perDay={perDayLeft({ left: summary.left, budget, tripDays, phase, todayDay })} getDayDate={getDayDate} {...rowProps} />
            )}
            {view === 'settle' && (
              <SettleView
                trip={trip} entries={entries} settlements={settlements} people={people}
                onSettle={(s) => run(() => addSettlement(trip.id, s, myUid), '정산을 기록했어요.')}
                onUndo={(id) => run(() => deleteSettlement(trip.id, id), '정산을 취소했어요.')}
              />
            )}
          </>
        )}
      </div>

      {qm.modal === 'expense' && (!qm.get('e') || editing) && (
        <ExpenseSheet
          key={editing?.id || 'new'}
          trip={trip} expense={editing} rates={exchange?.rates} payers={payers} myUid={myUid}
          defaultDay={todayDay || (phase === 'upcoming' ? 0 : 1)} dayOptions={dayOptions} onClose={qm.close}
          onSave={(d) => closeAfter(run(() => (editing ? updateExpense(trip.id, editing.id, d) : addExpense(trip.id, d, myUid)), editing ? '지출을 고쳤어요.' : '지출을 추가했어요.'))}
          onDelete={() => closeAfter(run(() => deleteExpense(trip.id, editing.id), '지출을 삭제했어요.'))}
        />
      )}
      {paying && (
        <PaySheet key={paying.ref} trip={trip} entry={paying} rates={exchange?.rates} payers={payers} defaultPayer={myUid} nameOf={nameOf} onPay={handlePaySubmit} onClose={qm.close} />
      )}
      {qm.modal === 'rate' && foreign && (
        <RateSheet trip={trip} exchange={exchange} onClose={qm.close} onSave={(p) => closeAfter(run(() => updateTripBudget(trip.id, p), '환율을 저장했어요.'))} />
      )}
      {qm.modal === 'limits' && (
        <LimitSheet trip={trip} onClose={qm.close} onSave={(p) => closeAfter(run(() => updateTripBudget(trip.id, p), '예산을 저장했어요.'))} />
      )}
    </div>
  );
};

export default BudgetTab;
