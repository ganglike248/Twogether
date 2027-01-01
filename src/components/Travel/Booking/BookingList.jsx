// src/components/Travel/Booking/BookingList.jsx
// 예약만 보기 — 일정에 적은 예약 정보만 모은 화면(따로 저장하는 값 없음). 맨 위엔 다음 예약.
import React, { useState } from 'react';
import { HiArrowLeft } from 'react-icons/hi2';
import { MdCheckCircle, MdChevronRight } from 'react-icons/md';
import { BOOKING_KINDS, photosOf } from '../Photos/tripPhotos';
import { copyBookingCode } from './copyBookingCode';
import { getScheduleCategory } from '../Schedule/scheduleCategories';
import { isSpanCategory } from '../Schedule/scheduleFields';
import TravelTabSkeleton from '../TravelTabSkeleton';
import '../Budget/Budget.css';
import '../Photos/Photos.css';
import './Booking.css';

const whenText = (s, day) => [
  s.time && (s.category === 'stay' ? `${s.time} 체크인` : s.endTime && !(isSpanCategory(s.category) && s.endDay > day) ? `${s.time} – ${s.endTime}` : s.time),
  s.category === 'stay' && s.endDay > day && `${s.endDay - day}박`,
  [s.from, s.to].filter(Boolean).join(' → '),
].filter(Boolean).join(' · ');

const BookingList = ({ bookings, next, loading, savedCount, docCount, dayLabel, onBack, onOpen, onOpenDocs, onAdd }) => {
  const [kind, setKind] = useState('all');
  const shown = bookings.filter((b) => kind === 'all' || b.kind === kind);
  const days = [...new Set(shown.map((b) => b.day))];
  const s = next?.schedule;

  return (
    <div className="tph-page">
      <div className="tph-head">
        <button type="button" className="td-header-back" onClick={onBack} aria-label="뒤로"><HiArrowLeft /></button>
        <h1 className="tph-title">예약</h1>
      </div>

      {next && (
        <div className="bkg-next">
          <span className="bkg-next-when"><b>다음 예약</b> · {next.when} · {dayLabel(next.day)}</span>
          <button type="button" className="bkg-next-title" onClick={() => onOpen(s.id)}>{s.time && <span>{s.time}</span>}<b>{s.title}</b><MdChevronRight aria-hidden="true" /></button>
          {(s.bookingCode || photosOf(s, 'doc').length > 0) && (
            <div className="bkg-next-code">
              {s.bookingCode && <><span>예약번호</span><b>{s.bookingCode}</b><button type="button" className="tl-chip" onClick={() => copyBookingCode(s.bookingCode)}>복사</button></>}
              {photosOf(s, 'doc').length > 0 && <button type="button" className="tl-chip" onClick={() => onOpenDocs(s)}>내역서<MdChevronRight className="tl-chip-arrow" aria-hidden="true" /></button>}
            </div>
          )}
        </div>
      )}

      <div className="bg-views" role="group" aria-label="예약 종류">
        {BOOKING_KINDS.map(([key, label]) => <button key={key} type="button" className={kind === key ? 'on' : ''} aria-pressed={kind === key} onClick={() => setKind(key)}>{label}</button>)}
      </div>

      <div className="bg-list">
        {savedCount > 0 && savedCount >= docCount && (
          <p className="bkg-saved"><MdCheckCircle aria-hidden="true" />내역서 {savedCount}장이 이 기기에 저장돼 있어요</p>
        )}
        {loading ? <TravelTabSkeleton rows={4} /> : shown.length === 0 ? (
          <p className="bg-empty">예약한 일정이 없어요.<br />일정에 예약번호나 내역서를 넣으면 여기에 모여요.</p>
        ) : days.map((day) => (
          <section key={day}>
            <h2 className="tph-day bkg-day">{dayLabel(day)}</h2>
            {shown.filter((b) => b.day === day).map(({ schedule, pending }) => {
              const category = getScheduleCategory(schedule.category);
              const docs = photosOf(schedule, 'doc');
              return (
                <div key={schedule.id} className="bkg-item">
                  {category && React.createElement(category.Icon, { className: 'bkg-item-icon', style: { color: category.color }, 'aria-hidden': true })}
                  <button type="button" className="bkg-item-main" onClick={() => onOpen(schedule.id)}>
                    <b>{schedule.title}</b>
                    {whenText(schedule, day) && <span>{whenText(schedule, day)}</span>}
                    {pending ? <span className="bkg-pending">아직 예약 전이에요</span>
                      : schedule.bookingCode ? <span className="bkg-code">예약번호 {schedule.bookingCode}</span>
                      : schedule.bookingSite ? <span>{schedule.bookingSite}</span> : null}
                  </button>
                  {docs.length > 0 && <button type="button" className="tl-chip" aria-label={`${schedule.title} 내역서`} onClick={() => onOpenDocs(schedule)}>내역서<MdChevronRight className="tl-chip-arrow" aria-hidden="true" /></button>}
                </div>
              );
            })}
          </section>
        ))}
      </div>
      <div className="tph-bar"><button type="button" className="schedule-modal-btn schedule-modal-btn-primary" onClick={onAdd}>예약 추가</button></div>
    </div>
  );
};

export default BookingList;
