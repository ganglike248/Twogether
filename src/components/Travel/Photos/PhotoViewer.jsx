// src/components/Travel/Photos/PhotoViewer.jsx
// 사진 크게 보기 — 양옆으로 넘기기(밀기·화살표 키·버튼), 내역서면 예약번호와 복사
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MdChevronLeft, MdChevronRight, MdClose, MdDeleteOutline } from 'react-icons/md';
import CachedImage from './CachedImage';
import { copyBookingCode } from '../Booking/copyBookingCode';
import { useDialog } from '../../../hooks/useDialog';
import ConfirmModal from '../../common/ConfirmModal';
import './Photos.css';

const PhotoViewer = ({ photos, startKey, dayLabel, onClose, onOpenSchedule, onDelete }) => {
  const dialogRef = useDialog(true, onClose);
  const trackRef = useRef(null);
  const [currentKey, setCurrentKey] = useState(startKey);
  const [confirming, setConfirming] = useState(false);
  const found = photos.findIndex((p) => p.key === currentKey);
  const index = Math.max(0, found);
  const photo = photos[index];

  const goTo = (i, behavior = 'smooth') => {
    const track = trackRef.current;
    if (track && i >= 0 && i < photos.length) track.scrollTo({ left: i * track.clientWidth, behavior });
  };
  // 처음 열 때 그 사진 위치로(애니메이션 없이)
  useEffect(() => { goTo(index, 'instant'); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleScroll = (e) => {
    const i = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth);
    if (photos[i] && photos[i].key !== currentKey) setCurrentKey(photos[i].key);
  };
  const handleKey = (e) => {
    if (e.key === 'ArrowLeft') goTo(index - 1);
    if (e.key === 'ArrowRight') goTo(index + 1);
  };

  if (!photo) return null;
  return createPortal(
    <div className="tph-viewer" ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="사진 크게 보기" onKeyDown={handleKey}>
      <div className="tph-viewer-top">
        <span>{index + 1} / {photos.length}</span>
        {onDelete && <button type="button" onClick={() => setConfirming(true)} aria-label="사진 삭제"><MdDeleteOutline aria-hidden="true" /></button>}
        <button type="button" onClick={onClose} aria-label="닫기"><MdClose aria-hidden="true" /></button>
      </div>
      <div className="tph-viewer-stage">
        <div className="tph-viewer-track" ref={trackRef} onScroll={handleScroll}>
          {photos.map((p, i) => (
            <div key={p.key} className="tph-viewer-slide" aria-hidden={i !== index}>
              {Math.abs(i - index) <= 1 && <CachedImage url={p.url} alt={`${p.title} ${p.type === 'doc' ? '내역서' : '사진'}`} className="tph-viewer-img" lazy={false} />}
            </div>
          ))}
        </div>
        {index > 0 && <button type="button" className="tph-nav prev" onClick={() => goTo(index - 1)} aria-label="이전 사진"><MdChevronLeft aria-hidden="true" /></button>}
        {index < photos.length - 1 && <button type="button" className="tph-nav next" onClick={() => goTo(index + 1)} aria-label="다음 사진"><MdChevronRight aria-hidden="true" /></button>}
      </div>
      <div className="tph-viewer-bottom">
        <span className="tph-viewer-text">
          <b>{photo.title}</b>
          <small>{dayLabel(photo.day)}{photo.type === 'doc' && ' · 내역서'}</small>
          {photo.bookingCode && photo.type === 'doc' && <span className="tph-viewer-code">{photo.bookingCode}</span>}
        </span>
        {photo.bookingCode && photo.type === 'doc' && <button type="button" className="tl-chip" onClick={() => copyBookingCode(photo.bookingCode)}>복사</button>}
        {photo.scheduleId && onOpenSchedule && <button type="button" className="tl-chip" onClick={() => onOpenSchedule(photo)}>일정 보기<MdChevronRight className="tl-chip-arrow" aria-hidden="true" /></button>}
      </div>
      <ConfirmModal
        isOpen={confirming}
        title="사진을 삭제할까요?"
        message={photo.scheduleId ? `'${photo.title}' 일정에서도 사라져요.` : '삭제하면 되돌릴 수 없어요.'}
        confirmText="삭제"
        onConfirm={() => { setConfirming(false); onDelete(photo); }}
        onCancel={() => setConfirming(false)}
      />
    </div>,
    document.body,
  );
};

export default PhotoViewer;
