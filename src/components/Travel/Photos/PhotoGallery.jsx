// src/components/Travel/Photos/PhotoGallery.jsx
// 사진 모아보기 — 날짜별 3칸 격자, 전체/내역서/장소 사진, 여러 장 골라 휴대폰에 저장
import React, { useState } from 'react';
import { HiArrowLeft } from 'react-icons/hi2';
import { toast } from 'react-toastify';
import CachedImage from './CachedImage';
import { groupPhotosByDay } from './tripPhotos';
import { savePhotosToPhone } from '../../../services/tripPhotoService';
import { getFriendlyErrorMessage } from '../../../utils/errorMessages';
import TravelTabSkeleton from '../TravelTabSkeleton';
import './Photos.css';

const FILTERS = [['all', '전체'], ['doc', '내역서'], ['photo', '장소 사진']];

const PhotoGallery = ({ trip, photos, loading, dayLabel, onBack, onAdd, onOpen }) => {
  const [filter, setFilter] = useState('all');
  const [picked, setPicked] = useState(null); // null = 보는 중, 배열 = 고르는 중(고른 순서)
  const [saving, setSaving] = useState(false);
  const shown = photos.filter((p) => filter === 'all' || p.type === filter);

  const tap = (photo) => {
    if (!picked) { onOpen(photo, filter); return; }
    setPicked(picked.includes(photo.key) ? picked.filter((k) => k !== photo.key) : [...picked, photo.key]);
  };
  const save = async () => {
    setSaving(true);
    try {
      const result = await savePhotosToPhone(picked.map((key) => photos.find((p) => p.key === key)).filter(Boolean), trip.title);
      if (result.failed) toast.info(`${result.failed}장은 저장할 수 없는 사진이라 빠졌어요.`);
      if (result.saved) { toast.success('사진을 저장했어요.'); setPicked(null); }
    } catch (error) {
      console.error('사진 저장 실패:', error);
      toast.error(getFriendlyErrorMessage(error, '사진을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="tph-page">
      <div className="tph-head">
        <button type="button" className="td-header-back" onClick={onBack} aria-label="뒤로"><HiArrowLeft /></button>
        <h1 className="tph-title">사진 모아보기</h1>
        {photos.length > 0 && <button type="button" className="tph-select" onClick={() => setPicked(picked ? null : [])}>{picked ? '취소' : '선택'}</button>}
      </div>
      <div className="bg-views" role="group" aria-label="사진 종류">
        {FILTERS.map(([key, label]) => <button key={key} type="button" className={filter === key ? 'on' : ''} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>)}
      </div>

      {loading ? <div className="bg-list"><TravelTabSkeleton rows={3} /></div> : shown.length === 0 ? (
        <p className="bg-empty">{filter === 'doc' ? '내역서가 없어요.' : '사진이 없어요.'}<br />일정에 사진을 넣거나 아래에서 추가해 보세요.</p>
      ) : groupPhotosByDay(shown).map((g) => (
        <section key={g.day}>
          <h2 className="tph-day">{dayLabel(g.day)}</h2>
          <div className="tph-grid">
            {g.items.map((p) => {
              const order = picked ? picked.indexOf(p.key) + 1 : 0;
              return (
                <button key={p.key} type="button" className={`tph-cell ${p.type}`} onClick={() => tap(p)} aria-pressed={picked ? order > 0 : undefined} aria-label={`${p.title} ${p.type === 'doc' ? '내역서' : '사진'}`}>
                  <CachedImage url={p.url} alt="" className="tph-cell-img" />
                  {picked && <span className={`tph-mark ${order ? 'on' : ''}`}>{order || ''}</span>}
                </button>
              );
            })}
          </div>
        </section>
      ))}

      <div className="tph-bar">
        {picked ? (
          <>
            <span>{picked.length}장 골랐어요</span>
            <button type="button" className="schedule-modal-btn schedule-modal-btn-primary" onClick={save} disabled={!picked.length || saving}>{saving ? '준비 중...' : '휴대폰에 저장'}</button>
          </>
        ) : <button type="button" className="schedule-modal-btn schedule-modal-btn-primary" onClick={onAdd}>사진 추가</button>}
      </div>
    </div>
  );
};

export default PhotoGallery;
