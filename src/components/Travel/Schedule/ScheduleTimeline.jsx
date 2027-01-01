// src/components/Travel/Schedule/ScheduleTimeline.jsx
// Day 일정 카드 — 남은 일정은 시간순 타임라인, 완료한 일정은 카드 맨 끝에 접어 둠
// (들어오자마자 볼 건 다음 일정이라 완료 목록은 펼쳐야 보이게 함). 그날 일정을 다 마치면 접지 않고 전부 보여줌
import React, { useState } from 'react';
import { MdDateRange, MdCheck, MdExpandMore } from 'react-icons/md';
import ScheduleItem from './ScheduleItem';
import { getDirectionsUrl } from './directions';
import { getScheduleCategory } from './scheduleCategories';
import TravelTabSkeleton from '../TravelTabSkeleton';
import TravelTimeInput from './TravelTimeInput';
import './ScheduleTimeline.css';

// 시간 없는 일정이 둘 이상이면 그 일정들에 위·아래 순서 버튼(시간 있는 일정은 시간순이라 버튼 없음)
const TimelineList = ({ items, weekday, endInfoOf, rateFor, googleMap, onOpenPhotos, travelTimes, onEdit, onToggleComplete, onSaveTravelTime, onMoveUntimed }) => {
    const untimed = items.filter(s => !s.time);
    return (
    <div className="tl-list">
        {items.map((schedule, index) => {
            const untimedIndex = untimed.indexOf(schedule);
            const travel = travelTimes?.[`${schedule.id}-${items[index + 1]?.id}`];
            return (
            <React.Fragment key={schedule.id}>
                <ScheduleItem
                    schedule={schedule}
                    weekday={weekday}
                    {...endInfoOf?.(schedule)}
                    rateFor={rateFor}
                    googleMap={googleMap}
                    onOpenPhotos={onOpenPhotos}
                    onEdit={onEdit}
                    onToggleComplete={onToggleComplete}
                    isFirst={index === 0}
                    isLast={index === items.length - 1}
                    onMove={onMoveUntimed && untimed.length > 1 && untimedIndex >= 0 ? onMoveUntimed : undefined}
                    canMoveUp={untimedIndex > 0}
                    canMoveDown={untimedIndex >= 0 && untimedIndex < untimed.length - 1}
                />
                {index < items.length - 1 && (
                    <TravelTimeInput
                        fromScheduleId={schedule.id}
                        toScheduleId={items[index + 1].id}
                        initialTravelTime={travel?.time || ''}
                        initialMode={travel?.mode || 'car'}
                        directionsUrlOf={googleMap ? (mode) => getDirectionsUrl(schedule, items[index + 1], mode) : undefined}
                        onSave={onSaveTravelTime}
                    />
                )}
            </React.Fragment>
            );
        })}
    </div>
    );
};

// 다른 날 시작해 오늘까지 이어지는 일정(숙박 중·체크아웃·도착) — 점선 동그라미, 누르면 시작한 날의 일정이 열림
const SpanList = ({ entries, onOpen }) => (
    <div className="tl-spans">
        {entries.map(({ schedule, startDay, label, time }) => {
            const category = getScheduleCategory(schedule.category);
            return (
                <button key={schedule.id} type="button" className="tl-span" onClick={() => onOpen(schedule, startDay)}>
                    <span className="tl-span-dot" aria-hidden="true" />
                    <span className="tl-span-label">{[time, label].filter(Boolean).join(' ')}</span>
                    <span className="tl-span-title">
                        {category && React.createElement(category.Icon, { 'aria-hidden': true, style: { color: category.color } })}
                        {schedule.title}
                    </span>
                    <span className="tl-span-day">Day {startDay}</span>
                </button>
            );
        })}
    </div>
);

const ScheduleTimeline = ({
    activeDay,
    schedules,
    spanEntries = [],
    weekday,
    endInfoOf,
    rateFor,
    googleMap,
    onOpenPhotos,
    onOpenSpan,
    travelTimes,
    loading,
    onEdit,
    onToggleComplete,
    onSaveTravelTime,
    onMoveUntimed,
    onAddFirst,
}) => {
    const [showDone, setShowDone] = useState(false);

    const remaining = schedules.filter(s => !s.completed);
    const done = schedules.filter(s => s.completed);

    const listProps = { weekday, endInfoOf, rateFor, googleMap, onOpenPhotos, travelTimes, onEdit, onToggleComplete, onSaveTravelTime, onMoveUntimed };

    return (
        <div className="tl-card">
            <div className="tl-card-header">
                <span className="tl-card-title">Day {activeDay} 일정</span>
                {schedules.length > 0 && (
                    <span className="tl-card-count">
                        남은 일정 {remaining.length}{done.length > 0 && ` · 완료 ${done.length}`}
                    </span>
                )}
            </div>

            {!loading && spanEntries.length > 0 && <SpanList entries={spanEntries} onOpen={onOpenSpan} />}

            {loading ? (
                <TravelTabSkeleton rows={3} />
            ) : schedules.length === 0 ? (
                <div className="td-empty">
                    <div className="td-empty-icon"><MdDateRange size={48} color="var(--color-primary)" /></div>
                    <p className="td-empty-text">일정이 없어요</p>
                    <button className="td-empty-add-btn" onClick={onAddFirst}>
                        첫 일정 추가하기
                    </button>
                </div>
            ) : (
                <>
                    {remaining.length > 0 ? (
                        <TimelineList items={remaining} {...listProps} />
                    ) : (
                        // 다 마친 날은 접지 않고 그날 일정을 전부 그대로 보여줌(여행 뒤 다시 보기 쉽게)
                        <>
                            <p className="tl-all-done">이 날의 일정을 모두 마쳤어요</p>
                            <TimelineList items={schedules} {...listProps} />
                        </>
                    )}

                    {remaining.length > 0 && done.length > 0 && (
                        <>
                            <button
                                className={`tl-done-toggle ${showDone ? 'open' : ''}`}
                                onClick={() => setShowDone(v => !v)}
                                aria-expanded={showDone}
                            >
                                <span className="tl-done-check"><MdCheck /></span>
                                완료한 일정 {done.length}개
                                <MdExpandMore className="tl-done-chevron" />
                            </button>
                            {showDone && (
                                <div className="tl-done-section">
                                    <TimelineList items={done} {...listProps} />
                                </div>
                            )}
                        </>
                    )}
                </>
            )}
        </div>
    );
};

export default ScheduleTimeline;
