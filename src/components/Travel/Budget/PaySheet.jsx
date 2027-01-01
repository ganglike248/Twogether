// src/components/Travel/Budget/PaySheet.jsx
// [냈어요]를 눌렀을 때 — 무슨 버튼인지 설명하고, 실제 낸 금액과 낸 사람을 확인
import React, { useState } from 'react';
import { AmountRow, BudgetSheet, TextChoices } from './BudgetParts';
import { rateOf } from './budgetLogic';
import { formatAmountInput, parseAmount } from '../../../utils/currency';

const PaySheet = ({ trip, entry, rates, payers, defaultPayer, nameOf, onPay, onClose }) => {
  const [amount, setAmount] = useState(() => formatAmountInput(entry.amount, entry.currency));
  const [payer, setPayer] = useState(defaultPayer);
  const [skip, setSkip] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    try {
      await onPay(entry, { amount: parseAmount(amount) || entry.amount, payer, skip });
    } finally {
      setSaving(false);
    }
  };

  return (
    <BudgetSheet
      title="이 돈을 냈나요?"
      onClose={onClose}
      onSubmit={submit}
      footer={<button type="submit" className="schedule-modal-btn schedule-modal-btn-primary" disabled={saving}>{saving ? '저장 중...' : '냈어요'}</button>}
    >
      <p className="bg-explain">
        <b>{entry.title}</b>에 돈을 냈다면 눌러 주세요.<br />
        <b className="bg-plan-text">쓸 예정</b>에서 <b className="bg-spent-text">쓴 돈</b>으로 옮겨져요.
      </p>
      <AmountRow id="pay-amount" label="낸 금액" amount={amount} currency={entry.currency} rate={rateOf(entry.currency, trip, rates)} onAmount={setAmount} />
      <div className="smf-row">
        <span className="smf-label">낸 사람</span>
        <TextChoices label="낸 사람" options={payers} value={payer} onChange={setPayer} />
      </div>
      <label className="bg-check">
        <input type="checkbox" checked={skip} onChange={(e) => setSkip(e.target.checked)} />
        이번 여행에서 더 이상 보지 않기
      </label>
      {skip && <p className="bg-check-note">다음부터는 누르면 바로 &lsquo;{nameOf(payer)}&rsquo; 낸 걸로 옮겨요.</p>}
    </BudgetSheet>
  );
};

export default PaySheet;
