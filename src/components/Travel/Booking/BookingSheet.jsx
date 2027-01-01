// src/components/Travel/Booking/BookingSheet.jsx
// 예약 자세히 — 예약번호를 크게(카운터에서 보여줄 때), 나머지 정보는 일정 카드와 같은 순서
import React from 'react';
import { MdChevronRight } from 'react-icons/md';
import { BudgetSheet } from '../Budget/BudgetParts';
import CachedImage from '../Photos/CachedImage';
import { photosOf } from '../Photos/tripPhotos';
import { copyBookingCode } from './copyBookingCode';
import { splitScheduleLink } from '../Schedule/scheduleLink';
import { extractUrl } from '../../../utils/appLinkUtils';
import './Booking.css';

const BookingSheet = ({ booking, dayLabel, onClose, onEdit, onShowInDay, onOpenDocs }) => {
  const { schedule: s, day, pending } = booking;
  const stay = s.category === 'stay';
  const flight = s.category === 'flight';
  const ends = (stay || flight) && (s.endDay > day || s.endTime);
  const link = extractUrl(splitScheduleLink(s).url);
  const docs = photosOf(s, 'doc');
  const rows = [
    [stay ? '체크인' : flight ? '출발' : '날짜', [dayLabel(day), s.time].filter(Boolean).join(' ')],
    ends && [stay ? '체크아웃' : '도착', [dayLabel(s.endDay || day), s.endTime].filter(Boolean).join(' ')],
    (s.from || s.to) && ['구간', [s.from, s.to].filter(Boolean).join(' → ')],
    s.flightNo && ['편명', s.flightNo],
    s.seat && ['좌석', s.seat],
    s.location && ['위치', s.location],
    s.bookingSite && ['예약한 곳', s.bookingSite],
    s.description && ['메모', splitScheduleLink(s).description],
  ].filter((row) => row && row[1]);

  return (
    <BudgetSheet
      title={s.title}
      onClose={onClose}
      onSubmit={() => onEdit(booking)}
      footer={(
        <>
          <button type="button" className="schedule-modal-btn schedule-modal-btn-secondary" onClick={() => onShowInDay(booking)}>일정에서 보기</button>
          <button type="submit" className="schedule-modal-btn schedule-modal-btn-primary">일정 수정</button>
        </>
      )}
    >
      {s.bookingCode && (
        <div className="bkg-big">
          <span>예약번호</span>
          <div><b>{s.bookingCode}</b><button type="button" className="smf-chip-btn" onClick={() => copyBookingCode(s.bookingCode)}>복사</button></div>
        </div>
      )}
      {pending && <p className="bg-explain bkg-pending-note">아직 예약하지 않은 일정이에요.<br />예약했다면 [일정 수정]에서 예약번호나 내역서를 넣어 주세요.</p>}
      {rows.map(([label, value]) => <div key={label} className="smf-row"><span className="smf-label">{label}</span><span className="smf-value bkg-value">{value}</span></div>)}
      {link && (
        <div className="smf-row"><span className="smf-label">링크</span><span className="smf-value bkg-value">{new URL(link).hostname}</span>
          <button type="button" className="tl-chip" onClick={() => window.open(link, '_blank', 'noopener')}>열기<MdChevronRight className="tl-chip-arrow" aria-hidden="true" /></button></div>
      )}
      {docs.length > 0 && (
        <div className="smf-row tph-row">
          <span className="smf-label">내역서</span>
          <div className="tph-picker">
            {docs.map((p, i) => <button key={p.id} type="button" className="bkg-doc" onClick={() => onOpenDocs(s, p)} aria-label={`내역서 ${i + 1} 크게 보기`}><CachedImage url={p.url} alt="" className="tph-thumb-img" /></button>)}
          </div>
        </div>
      )}
    </BudgetSheet>
  );
};

export default BookingSheet;
