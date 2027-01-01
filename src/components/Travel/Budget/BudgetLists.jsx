// src/components/Travel/Budget/BudgetLists.jsx
// 예산 탭의 분류별·날짜별 목록
import React, { useState } from 'react';
import { MdChevronRight } from 'react-icons/md';
import { getScheduleCategory } from '../Schedule/scheduleCategories';
import { groupByCategory, groupByDay } from './budgetLogic';
import { formatMoney, formatWon, isForeign } from '../../../utils/currency';

const CategoryIcon = ({ iconKey, className }) => {
  const { Icon, color } = getScheduleCategory(iconKey) || getScheduleCategory('etc');
  return React.createElement(Icon, { className, style: { color }, 'aria-hidden': true });
};

const EntryRow = ({ entry, nameOf, onOpen, onPay, showIcon }) => {
  const sub = [
    isForeign(entry.currency) && formatMoney(entry.amount, entry.currency),
    entry.paid ? nameOf(entry.payer) : '예정',
    entry.paid && entry.payment.split === false && '정산 안 함',
  ].filter(Boolean).join(' · ');
  return (
    <div className="bg-entry">
      <button type="button" className="bg-entry-main" onClick={() => onOpen(entry)}>
        {showIcon && <CategoryIcon iconKey={entry.iconKey} className="bg-entry-icon" />}
        <span className="bg-entry-text"><span>{entry.title}</span><small>{sub}</small></span>
        <b>{entry.unknownRate ? '환율 없음' : formatWon(entry.krw)}</b>
      </button>
      {!entry.paid && (
        <button type="button" className="tl-chip bg-pay" onClick={() => onPay(entry)} aria-label={`${entry.title} 냈어요`}>
          냈어요<MdChevronRight className="tl-chip-arrow" aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

const percent = (part, whole) => `${whole > 0 ? Math.min(100, (part / whole) * 100) : 0}%`;

export const CategoryList = ({ entries, limits, ...rowProps }) => {
  const groups = groupByCategory(entries, limits);
  const [openKey, setOpenKey] = useState(null);
  return groups.map((g) => {
    const open = openKey === g.key;
    const base = Math.max(g.limit, g.total);
    return (
      <div key={g.key} className={`bg-group ${g.over ? 'over' : ''}`}>
        <button type="button" className="bg-group-head" aria-expanded={open} onClick={() => setOpenKey(open ? null : g.key)} disabled={!g.items.length}>
          <CategoryIcon iconKey={g.icon} className="bg-group-icon" />
          <span className="bg-group-body">
            <span className="bg-group-line">
              <b>{g.label}</b>
              <span><b className="bg-group-sum">{formatWon(g.total)}</b>{g.limit > 0 && <small> / {formatWon(g.limit)}</small>}</span>
            </span>
            {g.limit > 0 && (
              <span className="bg-bar thin" aria-hidden="true">
                <span className="spent" style={{ width: percent(g.spent, base) }} />
                <span className="plan" style={{ width: percent(g.planned, base) }} />
              </span>
            )}
            {g.over > 0 && <span className="bg-over">{formatWon(g.over)} 넘어요</span>}
          </span>
        </button>
        {open && <div className="bg-group-items">{g.items.map((e) => <EntryRow key={e.ref} entry={e} {...rowProps} />)}</div>}
      </div>
    );
  });
};

export const DayList = ({ entries, tripDays, perDay, getDayDate, ...rowProps }) => (
  <>
    {perDay && (
      <p className="bg-perday">
        {perDay.days > 1 ? `${perDay.days}일 동안 하루` : '오늘'} <b>{formatWon(perDay.amount)}</b>까지 더 쓸 수 있어요
      </p>
    )}
    {groupByDay(entries, tripDays).map((g) => (
      <div key={g.day} className="bg-day">
        <div className="bg-day-head">
          <span className="bg-day-name">{g.day ? `Day ${g.day}` : '출발 전'}</span>
          {g.day > 0 && <small>{getDayDate(g.day)}</small>}
          <b>{formatWon(g.total)}</b>
        </div>
        {g.items.map((e) => <EntryRow key={e.ref} entry={e} showIcon {...rowProps} />)}
      </div>
    ))}
  </>
);
