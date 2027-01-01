// src/components/Travel/Schedule/HoursField.jsx
// 일정 창의 영업시간 칸 — 평소엔 '매일' 한 줄, [요일마다 달라요]를 누르면 요일별 시간·휴무. 가는 날 요일을 강조.
import React from 'react';
import { WEEKDAYS, hoursOn, toggleHoursMode } from './scheduleFields';

const HoursField = ({ hours, weekday, onChange, onRemove }) => {
    const weekly = hours.mode === 'weekly';
    const today = weekly ? hoursOn(hours, weekday) : null;
    const setDay = (index, patch) => onChange({
        ...hours,
        week: hours.week.map((d, i) => (i === index ? { ...d, ...patch } : d)),
    });

    return (
        <>
            <div className="smf-row">
                {weekly
                    ? <span className="smf-label">영업시간</span>
                    : <label className="smf-label" htmlFor="schedule-hours">영업시간</label>}
                {weekly ? (
                    <span className={`smf-value ${today?.off ? 'smf-off-text' : ''}`}>{today?.text || '요일별로 적기'}</span>
                ) : (
                    <>
                        <span className="smf-prefix">매일</span>
                        <input
                            id="schedule-hours"
                            type="text"
                            className="smf-input"
                            value={hours.daily}
                            onChange={(e) => onChange({ ...hours, daily: e.target.value })}
                            placeholder="11:00–21:00"
                        />
                    </>
                )}
                <button type="button" className="smf-text-btn" onClick={() => onChange(toggleHoursMode(hours))}>
                    {weekly ? '매일 같아요' : '요일마다 달라요'}
                </button>
                {onRemove && <button type="button" className="smf-remove" onClick={onRemove} aria-label="영업시간 빼기">×</button>}
            </div>
            {weekly && (
                <div className="smf-week">
                    {hours.week.map((d, i) => (
                        <div key={WEEKDAYS[i]} className="smf-week-row">
                            <span className={`smf-week-name ${i === weekday ? 'on' : ''}`}>{WEEKDAYS[i]}</span>
                            <input
                                type="text"
                                className="smf-input"
                                aria-label={`${WEEKDAYS[i]}요일 영업시간`}
                                value={d.off ? '' : d.text}
                                onChange={(e) => setDay(i, { text: e.target.value, off: false })}
                                placeholder={d.off ? '쉬는 날' : '11:00–21:00'}
                            />
                            <button
                                type="button"
                                className={`smf-off-btn ${d.off ? 'on' : ''}`}
                                aria-pressed={d.off}
                                aria-label={`${WEEKDAYS[i]}요일 휴무`}
                                onClick={() => setDay(i, { off: !d.off })}
                            >
                                휴무
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </>
    );
};

export default HoursField;
