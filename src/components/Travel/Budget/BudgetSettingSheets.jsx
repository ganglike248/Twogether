// src/components/Travel/Budget/BudgetSettingSheets.jsx
// 예산 설정 창 2개 — 환율(오늘 환율 / 직접 적기), 총예산·현지 통화·분류별 한도
import React, { useState } from 'react';
import { AmountRow, BudgetSheet, TextChoices } from './BudgetParts';
import { BUDGET_CATEGORIES } from './budgetLogic';
import { getPaySkip, setPaySkip } from './budgetPrefs';
import { CURRENCIES, formatAmountInput, getCurrency, parseAmount } from '../../../utils/currency';

export const RateSheet = ({ trip, exchange, onSave, onClose }) => {
  const { unit, name, code } = getCurrency(trip.currency);
  const [manual, setManual] = useState(trip.manualRate > 0);
  const [text, setText] = useState(trip.manualRate > 0 ? String(Number((trip.manualRate * unit).toFixed(4))) : '');
  const [error, setError] = useState('');
  const today = exchange?.rates?.[code];

  const submit = () => {
    const value = Number(text);
    if (manual && !(value > 0)) { setError('환율을 숫자로 적어 주세요'); return; }
    onSave({ manualRate: manual ? value / unit : null });
  };

  return (
    <BudgetSheet title="환율" onClose={onClose} onSubmit={submit} footer={<button type="submit" className="schedule-modal-btn schedule-modal-btn-primary">저장</button>}>
      <div className="smf-row">
        <span className="smf-label">방식</span>
        <TextChoices label="환율 방식" options={[{ key: false, label: '오늘 환율' }, { key: true, label: '직접 적기' }]} value={manual} onChange={(v) => { setManual(v); setError(''); }} />
      </div>
      <div className="smf-row">
        <label className="smf-label bg-rate-label" htmlFor="budget-rate">{unit}{name}</label>
        {manual ? (
          <>
            <input id="budget-rate" type="text" inputMode="decimal" className="smf-input" value={text} onChange={(e) => { setText(e.target.value.replace(/[^\d.]/g, '')); setError(''); }} placeholder="환전한 환율" />
            <span className="bg-converted">원</span>
          </>
        ) : (
          <>
            <b className="smf-value">{today ? `${(today * unit).toLocaleString('ko-KR', { maximumFractionDigits: 2 })}원` : '아직 불러오지 못했어요'}</b>
            {today && <span className="bg-converted">{exchange.date?.slice(5).replace('-', '.')} 기준</span>}
          </>
        )}
      </div>
      {error && <p className="bg-error" role="alert">{error}</p>}
      <p className="bg-explain">
        <b className="bg-plan-text">쓸 예정</b>인 돈은 이 환율로 계산해요.<br />
        <b className="bg-spent-text">이미 낸 돈</b>은 낼 때 환율 그대로예요.<br />
        실제 환전·카드 환율과는 조금 다를 수 있어요.
      </p>
    </BudgetSheet>
  );
};

export const LimitSheet = ({ trip, onSave, onClose }) => {
  const [paySkip, setSkipState] = useState(() => !!getPaySkip(trip.id));
  const [budget, setBudget] = useState(trip.budget ? formatAmountInput(trip.budget) : '');
  const [currency, setCurrency] = useState(trip.currency || 'KRW');
  const [limits, setLimits] = useState(() => Object.fromEntries(BUDGET_CATEGORIES.map(({ key }) => [
    key, trip.categoryLimits?.[key] ? formatAmountInput(trip.categoryLimits[key]) : '',
  ])));
  const total = Object.values(limits).reduce((sum, v) => sum + parseAmount(v), 0);

  const submit = () => onSave({
    budget: parseAmount(budget),
    currency,
    // 통화가 바뀌면 예전 통화로 적은 환율은 지움
    ...(currency !== (trip.currency || 'KRW') ? { manualRate: null } : {}),
    categoryLimits: Object.fromEntries(Object.entries(limits).map(([k, v]) => [k, parseAmount(v)]).filter(([, v]) => v > 0)),
  });

  return (
    <BudgetSheet title="예산 정하기" onClose={onClose} onSubmit={submit} footer={<button type="submit" className="schedule-modal-btn schedule-modal-btn-primary">저장</button>}>
      <AmountRow id="budget-total" label="총예산" amount={budget} currency="KRW" onAmount={setBudget} />
      <div className="smf-row">
        <label className="smf-label" htmlFor="budget-currency">현지 통화</label>
        <select id="budget-currency" className="smf-input smf-select" value={currency} onChange={(e) => setCurrency(e.target.value)}>
          {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
        </select>
      </div>
      <span className="smf-heading">분류별 한도</span>
      <p className="bg-hint">정하고 싶은 것만 적어요. 넘으면 빨갛게 알려 드려요.</p>
      {BUDGET_CATEGORIES.map(({ key, label }) => (
        <AmountRow key={key} id={`budget-limit-${key}`} label={label} amount={limits[key]} currency="KRW" onAmount={(v) => setLimits((prev) => ({ ...prev, [key]: v }))} placeholder="정하지 않음" />
      ))}
      {total > parseAmount(budget) && parseAmount(budget) > 0 && (
        <p className="bg-hint">한도를 모두 더하면 총예산보다 {(total - parseAmount(budget)).toLocaleString('ko-KR')}원 많아요.</p>
      )}
      {paySkip && (
        <button type="button" className="smf-text-btn bg-reset" onClick={() => { setPaySkip(trip.id, null); setSkipState(false); }}>&lsquo;냈어요&rsquo; 확인 창 다시 보기</button>
      )}
    </BudgetSheet>
  );
};
