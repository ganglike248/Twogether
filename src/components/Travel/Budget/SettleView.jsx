// src/components/Travel/Budget/SettleView.jsx
// 정산 — 항목을 골라 비율이나 금액으로 나누고, 누가 얼마를 보내면 되는지 계산. 나누기 초안은 이 기기에만 기억,
// [정산 완료]를 누르면 그때 금액이 기록(settlements)으로 남고 항목은 목록에서 빠짐.
import React, { useState } from 'react';
import { MdExpandMore } from 'react-icons/md';
import { format } from 'date-fns';
import { AmountRow, TextChoices } from './BudgetParts';
import { SHARED, calcSettlement, draftOf, getDueEntries, paidTotals, shareOf } from './budgetLogic';
import { getSettleDraft, setSettleDraft } from './budgetPrefs';
import { formatAmountInput, formatWon, parseAmount } from '../../../utils/currency';
import { josa } from '../../../utils/josa';
import ConfirmModal from '../../common/ConfirmModal';

const withSubject = (name) => josa(name, '이', '가');
const PRESETS = [['반반', 50], ['내가 전부', 100], ['상대가 전부', 0]];

const DueItem = ({ entry, draft, myUid, partnerName, open, onToggle, onChange }) => {
  const mine = entry.payer === myUid;
  const share = shareOf(entry, draft, myUid);
  const myWon = mine ? entry.krw - share : share;
  const other = mine ? partnerName : '나';
  const tooMuch = draft.mode === 'won' && draft.won > entry.krw;
  const how = !draft.on ? '' : `${other} 몫 · ${draft.mode === 'won' ? '금액' : `${mine ? 100 - draft.myPct : draft.myPct}%`}`;
  return (
    <div className="bg-due">
      <div className="bg-due-head">
        <label className="bg-due-check"><input type="checkbox" checked={draft.on} onChange={() => onChange({ on: !draft.on })} aria-label={`${entry.title} 정산하기`} /></label>
        <button type="button" className={`bg-due-main ${draft.on ? '' : 'off'}`} aria-expanded={open} onClick={onToggle}>
          <span className="bg-entry-text"><span><b>{entry.title}</b></span><small>{formatWon(entry.krw)} · {mine ? '내가' : withSubject(partnerName)} 냄</small></span>
          <span className="bg-due-share"><b>{draft.on ? formatWon(share) : '안 함'}</b><small>{how}</small></span>
          <MdExpandMore className={open ? 'open' : ''} aria-hidden="true" />
        </button>
      </div>
      {open && (
        <div className="bg-due-edit">
          <div className="smf-row">
            <span className="smf-label">나누기</span>
            <TextChoices label="나누는 방법" options={[{ key: 'ratio', label: '비율로' }, { key: 'won', label: '금액으로' }]} value={draft.mode} onChange={(mode) => onChange({ mode, on: true })} />
          </div>
          {draft.mode === 'ratio' ? (
            <>
              <div className="bg-ratio-text">
                <span>나 <b>{draft.myPct}%</b><br />{formatWon(myWon)}</span>
                <span>{partnerName} <b>{100 - draft.myPct}%</b><br />{formatWon(entry.krw - myWon)}</span>
              </div>
              <input
                type="range" className="bg-range" min="0" max="100" step="5" value={draft.myPct}
                aria-label="내가 부담하는 비율" aria-valuetext={`나 ${draft.myPct}%, ${partnerName} ${100 - draft.myPct}%`}
                onChange={(e) => onChange({ myPct: Number(e.target.value), on: true })}
              />
              <div className="bg-presets">
                {PRESETS.map(([label, pct]) => <button key={pct} type="button" className="smf-chip-btn" onClick={() => onChange({ myPct: pct, on: true })}>{label}</button>)}
              </div>
            </>
          ) : (
            <>
              <AmountRow id={`settle-${entry.ref}`} label={`${other} 몫`} amount={draft.won ? formatAmountInput(draft.won) : ''} currency="KRW" onAmount={(v) => onChange({ won: parseAmount(v), on: true })} placeholder="낼 금액" />
              <p className={`bg-hint ${tooMuch ? 'bad' : ''}`}>
                {tooMuch ? `낸 금액 ${formatWon(entry.krw)}보다 클 수 없어요` : `나머지 ${formatWon(entry.krw - share)}은 ${mine ? '내가' : withSubject(partnerName)} 부담해요`}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
};

const SettleView = ({ trip, entries, settlements, people, onSettle, onUndo }) => {
  const { myUid, partnerUid, partnerName, nameOf } = people;
  const [drafts, setDrafts] = useState(() => getSettleDraft(trip.id));
  const [openRef, setOpenRef] = useState(null);
  const [saving, setSaving] = useState(false);
  const [undoTarget, setUndoTarget] = useState(null);

  const due = getDueEntries(entries, settlements);
  const { items, net } = calcSettlement(due, drafts, myUid);
  const totals = paidTotals(entries);
  const allOn = due.length > 0 && items.length === due.length;

  const saveDrafts = (next) => { setDrafts(next); setSettleDraft(trip.id, next); };
  const change = (ref, patch) => saveDrafts({ ...drafts, [ref]: { ...drafts[ref], ...patch } });

  const settle = async () => {
    setSaving(true);
    try {
      await onSettle({ items, from: net > 0 ? partnerUid : myUid, to: net > 0 ? myUid : partnerUid, amount: Math.abs(net) });
      const done = new Set(items.map((i) => i.ref));
      saveDrafts(Object.fromEntries(Object.entries(drafts).filter(([ref]) => !done.has(ref))));
    } finally {
      setSaving(false);
    }
  };

  if (!partnerUid) return <p className="bg-empty">상대와 연결되면 정산할 수 있어요.</p>;

  return (
    <>
      <div className="bg-settle-head">
        <span>{!items.length ? '정산할 항목을 골라 주세요' : net === 0 ? '서로 보낼 돈이 없어요' : net > 0 ? `${partnerName} → 나, 이만큼 보내면 돼요` : `나 → ${partnerName}, 이만큼 보내면 돼요`}</span>
        <b>{formatWon(Math.abs(net))}</b>
        {items.length > 0 && (
          <button type="button" className="schedule-modal-btn schedule-modal-btn-primary" onClick={settle} disabled={saving}>고른 {items.length}개 정산 완료</button>
        )}
      </div>

      <div className="bg-settle-title">
        <span className="smf-heading">정산할 항목</span>
        {due.length > 0 && (
          <button type="button" className="smf-text-btn" onClick={() => saveDrafts({ ...drafts, ...Object.fromEntries(due.map((e) => [e.ref, { ...drafts[e.ref], on: !allOn }])) })}>
            {allOn ? '모두 빼기' : '모두 고르기'}
          </button>
        )}
      </div>
      {due.length === 0 && <p className="bg-hint">정산할 항목이 없어요. 각자 낸 지출이 여기에 모여요(모은 돈은 빠져요).</p>}
      {due.map((entry) => (
        <DueItem
          key={entry.ref} entry={entry} draft={draftOf(entry, drafts)} myUid={myUid} partnerName={partnerName}
          open={openRef === entry.ref} onToggle={() => setOpenRef(openRef === entry.ref ? null : entry.ref)}
          onChange={(patch) => change(entry.ref, patch)}
        />
      ))}

      {settlements.length > 0 && (
        <>
          <span className="smf-heading">정산 기록</span>
          {[...settlements].reverse().map((s) => (
            <div key={s.id} className="bg-log">
              <span className="bg-entry-text">
                <span>{s.amount ? `${nameOf(s.from)} → ${nameOf(s.to)} ${formatWon(s.amount)}` : '주고받은 돈 없음'}</span>
                <small>{format(new Date(s.createdAtMs), 'MM.dd')} · {s.items[0]?.title}{s.items.length > 1 ? ` 외 ${s.items.length - 1}개` : ''}</small>
              </span>
              <button type="button" className="tl-chip" onClick={() => setUndoTarget(s)}>취소</button>
            </div>
          ))}
        </>
      )}
      <p className="bg-hint">지금까지 낸 돈<br />나 {formatWon(totals[myUid])} · {partnerName} {formatWon(totals[partnerUid])} · 모은 돈 {formatWon(totals[SHARED])}</p>

      <ConfirmModal
        isOpen={!!undoTarget}
        title="정산을 취소할까요?"
        message="이 기록을 지우고, 항목을 다시 정산할 수 있게 돌려놔요."
        confirmText="정산 취소"
        cancelText="닫기"
        onConfirm={() => { onUndo(undoTarget.id); setUndoTarget(null); }}
        onCancel={() => setUndoTarget(null)}
      />
    </>
  );
};

export default SettleView;
