// src/components/Travel/Photos/AddPhotoSheet.jsx
// 모아보기에서 사진 추가 — 일정이 없어도 날짜만 고르면 되고, 일정에 붙일 수도 있음
import React, { useEffect, useRef, useState } from 'react';
import { BudgetSheet, TextChoices } from '../Budget/BudgetParts';
import PhotoPicker from './PhotoPicker';

const NO_SCHEDULE = '';
const MAX = 20;

const AddPhotoSheet = ({ scheduleOptions, dayOptions, defaultDay, onSave, onClose }) => {
  const [pending, setPending] = useState([]);
  const [target, setTarget] = useState(NO_SCHEDULE);
  const [type, setType] = useState('photo');
  const [day, setDay] = useState(defaultDay);
  const [memo, setMemo] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // 미리보기 주소 정리(창을 닫을 때)
  const pendingRef = useRef(pending);
  useEffect(() => { pendingRef.current = pending; }, [pending]);
  useEffect(() => () => pendingRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl)), []);

  const submit = async () => {
    if (!pending.length) { setError('사진을 골라 주세요'); return; }
    setSaving(true);
    try {
      const schedule = scheduleOptions.find((o) => o.id === target);
      await onSave(pending.map(({ file }) => ({ file, type })), schedule ? { scheduleId: schedule.id, day: schedule.day } : { day, memo: memo.trim() });
    } finally {
      setSaving(false);
    }
  };

  return (
    <BudgetSheet
      title="사진 추가" onClose={onClose} onSubmit={submit}
      footer={<button type="submit" className="schedule-modal-btn schedule-modal-btn-primary" disabled={saving}>{saving ? '올리는 중...' : pending.length ? `${pending.length}장 추가` : '추가'}</button>}
    >
      <div className="smf-row tph-row">
        <PhotoPicker
          photos={pending} type={type} label="고른 사진" max={MAX - pending.length}
          onAdd={(added) => { setPending((prev) => [...prev, ...added]); setError(''); }}
          onRemove={(p) => { URL.revokeObjectURL(p.previewUrl); setPending((prev) => prev.filter((x) => x.id !== p.id)); }}
        />
      </div>
      <div className="smf-row">
        <span className="smf-label">종류</span>
        <TextChoices label="사진 종류" options={[{ key: 'photo', label: '장소 사진' }, { key: 'doc', label: '내역서' }]} value={type} onChange={setType} />
      </div>
      <div className="smf-row">
        <label className="smf-label" htmlFor="photo-target">일정</label>
        <select id="photo-target" className="smf-input smf-select" value={target} onChange={(e) => setTarget(e.target.value)}>
          <option value={NO_SCHEDULE}>일정 없이 추가</option>
          {scheduleOptions.map((o) => <option key={o.id} value={o.id}>Day {o.day} · {o.title}</option>)}
        </select>
      </div>
      {target === NO_SCHEDULE && (
        <>
          <div className="smf-row">
            <label className="smf-label" htmlFor="photo-day">날짜</label>
            <select id="photo-day" className="smf-input smf-select" value={day} onChange={(e) => setDay(Number(e.target.value))}>
              <option value={0}>출발 전</option>
              {dayOptions.map((o) => <option key={o.day} value={o.day}>{o.label}</option>)}
            </select>
          </div>
          <div className="smf-row">
            <label className="smf-label" htmlFor="photo-memo">설명</label>
            <input id="photo-memo" type="text" className="smf-input" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="안 적어도 돼요" />
          </div>
        </>
      )}
      {error && <p className="bg-error" role="alert">{error}</p>}
    </BudgetSheet>
  );
};

export default AddPhotoSheet;
