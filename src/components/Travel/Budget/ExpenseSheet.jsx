// src/components/Travel/Budget/ExpenseSheet.jsx
// 일정에 없는 지출 추가·수정 — 금액과 분류만 있으면 저장됨(내용을 비우면 분류 이름)
import React, { useState } from 'react';
import { MdPayments } from 'react-icons/md';
import { AmountRow, BudgetSheet, TextChoices } from './BudgetParts';
import { BUDGET_CATEGORIES, SHARED, rateOf } from './budgetLogic';
import { getScheduleCategory } from '../Schedule/scheduleCategories';
import { formatAmountInput, isForeign, parseAmount } from '../../../utils/currency';

const NOT_YET = 'none';

const ExpenseSheet = ({ trip, expense, rates, payers, myUid, defaultDay, dayOptions, onSave, onDelete, onClose }) => {
  const [form, setForm] = useState(() => {
    const currency = expense?.currency || trip.currency || 'KRW';
    const payment = expense?.payment;
    return {
      currency,
      amount: expense ? formatAmountInput(expense.amount, currency) : '',
      category: expense?.category || '',
      title: expense?.title || '',
      day: expense?.day ?? defaultDay,
      payer: expense ? payment?.payer || NOT_YET : myUid,
      split: payment?.split !== false,
      bill: payment?.billKrw ? formatAmountInput(payment.billKrw) : '',
    };
  });
  const [billOpen, setBillOpen] = useState(!!form.bill);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (patch) => { setForm((prev) => ({ ...prev, ...patch })); setError(''); };

  const paid = form.payer !== NOT_YET;
  const rate = rateOf(form.currency, trip, rates);
  const canBill = paid && isForeign(form.currency);

  const submit = async () => {
    const amount = parseAmount(form.amount);
    if (!amount) { setError('금액을 입력해 주세요'); return; }
    if (!form.category) { setError('분류를 골라 주세요'); return; }
    setSaving(true);
    const before = expense?.payment;
    try {
      await onSave({
        title: form.title.trim() || BUDGET_CATEGORIES.find((c) => c.key === form.category).label,
        category: form.category, day: form.day, amount, currency: form.currency,
        payment: paid ? {
          payer: form.payer,
          // 이미 낸 지출을 고칠 때는 낼 때 환율을 그대로 둠(통화를 바꿨을 때만 지금 환율)
          rate: before?.rate && expense.currency === form.currency ? before.rate : rate,
          billKrw: canBill && billOpen ? parseAmount(form.bill) : 0,
          split: form.payer === SHARED ? true : form.split,
          atMs: before?.atMs || Date.now(),
        } : null,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <BudgetSheet
      title={expense ? '지출 수정' : '지출 추가'}
      onClose={onClose}
      onSubmit={submit}
      footer={(
        <>
          {expense && <button type="button" className="schedule-modal-btn schedule-modal-btn-delete" onClick={onDelete} disabled={saving}>삭제</button>}
          <button type="submit" className="schedule-modal-btn schedule-modal-btn-primary" disabled={saving}>{saving ? '저장 중...' : '저장'}</button>
        </>
      )}
    >
      <AmountRow
        id="expense-amount" big placeholder="금액을 입력하세요."
        amount={form.amount} currency={form.currency} tripCurrency={trip.currency} rate={rate}
        onAmount={(amount) => set({ amount })} onCurrency={(currency) => set({ currency })}
      />
      <span className="smf-heading" id="expense-category-label">분류</span>
      <div className="smf-categories bg-categories" role="group" aria-labelledby="expense-category-label">
        {BUDGET_CATEGORIES.map(({ key, label, icon }) => {
          const { Icon, color } = getScheduleCategory(icon);
          const on = form.category === key;
          return (
            <button key={key} type="button" className={`smf-category ${on ? 'on' : ''} ${form.category && !on ? 'dim' : ''}`} style={{ '--cat': color }} aria-pressed={on} onClick={() => set({ category: key })}>
              {React.createElement(Icon, { 'aria-hidden': true })}
              <span>{label}</span>
            </button>
          );
        })}
      </div>
      <div className="smf-row">
        <label className="smf-label" htmlFor="expense-title">내용</label>
        <input id="expense-title" type="text" className="smf-input" value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="비워 두면 분류 이름으로 저장돼요" />
      </div>
      <div className="smf-row">
        <label className="smf-label" htmlFor="expense-day">날짜</label>
        <select id="expense-day" className="smf-input smf-select" value={form.day} onChange={(e) => set({ day: Number(e.target.value) })}>
          <option value={0}>출발 전</option>
          {dayOptions.map((o) => <option key={o.day} value={o.day}>{o.label}</option>)}
        </select>
      </div>
      <div className="smf-row">
        <span className="smf-label">낸 사람</span>
        <TextChoices label="낸 사람" options={[{ key: NOT_YET, label: '아직' }, ...payers]} value={form.payer} onChange={(payer) => set({ payer })} />
      </div>
      {paid && form.payer !== SHARED && payers.length > 2 && (
        <div className="smf-row">
          <span className="smf-label">정산</span>
          <TextChoices label="정산" options={[{ key: true, label: '나중에 정산' }, { key: false, label: '정산 안 함' }]} value={form.split} onChange={(split) => set({ split })} />
        </div>
      )}
      {canBill && billOpen && (
        <AmountRow id="expense-bill" label="청구 금액" amount={form.bill} currency="KRW" onAmount={(bill) => set({ bill })} onRemove={() => { setBillOpen(false); set({ bill: '' }); }} placeholder="카드에 찍힌 원화" />
      )}
      {canBill && !billOpen && (
        <div className="smf-options">
          <span className="smf-options-title">옵션 추가</span>
          <div className="smf-options-list">
            <button type="button" className="smf-option" onClick={() => setBillOpen(true)}><MdPayments aria-hidden="true" />카드 청구 금액</button>
          </div>
        </div>
      )}
      {error && <p className="bg-error" role="alert">{error}</p>}
    </BudgetSheet>
  );
};

export default ExpenseSheet;
