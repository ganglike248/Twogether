// src/components/Travel/Budget/BudgetParts.jsx
// 예산 탭·일정 창이 같이 쓰는 작은 부품 — 아래에서 올라오는 창, 밑줄로 고르는 글자 버튼, 통화가 붙은 금액 줄.
import React from 'react';
import '../Schedule/ScheduleModal.css';
import './Budget.css';
import { useDialog } from '../../../hooks/useDialog';
import { formatAmountInput, formatRate, formatWon, getCurrency, isForeign, parseAmount } from '../../../utils/currency';

export const BudgetSheet = ({ title, onClose, onSubmit, footer, children }) => {
  const dialogRef = useDialog(true, onClose);
  return (
    <div className="schedule-modal-overlay">
      <div className="schedule-modal-container" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}>
        <div className="schedule-modal-header">
          <h2 className="schedule-modal-title">{title}</h2>
          <button type="button" className="schedule-modal-close" onClick={onClose} aria-label="닫기">&times;</button>
        </div>
        <form className="schedule-modal-form" noValidate onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
          <div className="schedule-modal-body">{children}</div>
          <div className="schedule-modal-footer">{footer}</div>
        </form>
      </div>
    </div>
  );
};

// options: [{ key, label }]
export const TextChoices = ({ label, options, value, onChange }) => (
  <div className="bg-choices" role="group" aria-label={label}>
    {options.map((o) => (
      <button key={String(o.key)} type="button" className={`bg-choice ${o.key === value ? 'on' : ''}`} aria-pressed={o.key === value} onClick={() => onChange(o.key)}>
        {o.label}
      </button>
    ))}
  </div>
);

// 금액 한 줄 — 통화 버튼은 원화 ↔ 여행 통화를 오감(국내 여행이면 그냥 ₩). rate: 그 통화의 1단위당 원(모르면 null)
export const AmountRow = ({ id, label, amount, currency, tripCurrency, rate, onAmount, onCurrency, onRemove, big = false, placeholder = '0' }) => {
  const other = isForeign(currency) ? 'KRW' : tripCurrency;
  const canSwap = !!onCurrency && isForeign(isForeign(currency) ? currency : tripCurrency);
  const value = parseAmount(amount);
  const note = !isForeign(currency) || !value ? '' : rate ? `약 ${formatWon(value * rate)}` : '환율 없음';
  const { symbol, decimals } = getCurrency(currency);
  return (
    <div className={`smf-row ${big ? 'bg-amount-big' : ''}`}>
      {label && <label className="smf-label" htmlFor={id}>{label}</label>}
      {canSwap ? (
        <button
          type="button"
          className="bg-currency"
          onClick={() => { onCurrency(other); onAmount(formatAmountInput(amount, other)); }}
          aria-label={`통화 바꾸기 (지금 ${getCurrency(currency).name})`}
        >
          {symbol}<span aria-hidden="true"> ▾</span>
        </button>
      ) : <span className="smf-prefix">{symbol}</span>}
      <input
        id={id}
        type="text"
        inputMode={decimals ? 'decimal' : 'numeric'}
        className="smf-input"
        aria-label={label ? undefined : '금액'}
        value={amount}
        onChange={(e) => onAmount(formatAmountInput(e.target.value, currency))}
        placeholder={placeholder}
      />
      {note && <span className="bg-converted" title={rate ? formatRate(rate, currency) : undefined}>{note}</span>}
      {onRemove && <button type="button" className="smf-remove" onClick={onRemove} aria-label={`${label} 빼기`}>×</button>}
    </div>
  );
};
