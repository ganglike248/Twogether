// src/components/Travel/Checklist/PackingSheet.jsx
// 해외 준비물 한 번에 넣기 — 필요 없는 것만 빼고 추가(이미 있는 항목은 빠짐)
import React, { useState } from 'react';
import { BudgetSheet } from '../Budget/BudgetParts';

const PackingSheet = ({ items, onAdd, onClose }) => {
  const available = items.filter((i) => !i.exists);
  const [off, setOff] = useState(() => new Set());
  const [saving, setSaving] = useState(false);
  const chosen = available.filter((i) => !off.has(i.title));

  const toggle = (title) => setOff((prev) => {
    const next = new Set(prev);
    if (!next.delete(title)) next.add(title);
    return next;
  });
  const submit = async () => {
    setSaving(true);
    try { await onAdd(chosen); } finally { setSaving(false); }
  };

  return (
    <BudgetSheet
      title="해외 준비물" onClose={onClose} onSubmit={submit}
      footer={<button type="submit" className="schedule-modal-btn schedule-modal-btn-primary" disabled={!chosen.length || saving}>{saving ? '넣는 중...' : `${chosen.length}개 넣기`}</button>}
    >
      <p className="bg-hint">필요 없는 것은 체크를 풀어 주세요.</p>
      {available.map((item) => (
        <label key={item.title} className="tct-pack">
          <input type="checkbox" checked={!off.has(item.title)} onChange={() => toggle(item.title)} />
          <span><b>{item.title}</b>{item.description && <small>{item.description}</small>}</span>
        </label>
      ))}
    </BudgetSheet>
  );
};

export default PackingSheet;
