// src/components/Travel/Schedule/ScheduleModal.js
// 일정 추가·수정 창 — 모든 일정이 같은 칸을 쓰고, 종류를 고르면 관련된 칸만 열림(나머지는 아래 '옵션 추가').
// 칸 구성·영업시간·저장 값 계산은 scheduleFields.js(순수 함수).
import React, { useState, useEffect, useRef } from 'react';
import {
    MdAccessTime, MdEditNote, MdEventNote, MdFlight, MdImage, MdLink, MdPayments,
} from 'react-icons/md';
import { toast } from 'react-toastify';
import { SCHEDULE_CATEGORIES } from './scheduleCategories';
import { normalizeScheduleLink } from './scheduleLink';
import {
    SECTIONS, hasHours, isMoveCategory, isSectionFilled, isSectionOpen, isSpanCategory, toForm, toScheduleData,
} from './scheduleFields';
import HoursField from './HoursField';
import LinkField from './LinkField';
import PhotoPicker from '../Photos/PhotoPicker';
import { MAX_SCHEDULE_PHOTOS } from '../Photos/tripPhotos';
import './ScheduleModal.css';
import { AmountRow, TextChoices } from '../Budget/BudgetParts';
import { useBudgetPeople } from '../Budget/useBudgetPeople';
import { parseSharedText } from '../../../utils/sharedTextParser';
import AutoGrowTextarea from '../../common/AutoGrowTextarea';
import useLinkFill from '../../../hooks/useLinkFill';
import { useDialog } from '../../../hooks/useDialog';

const SECTION_ICONS = { link: MdLink, hours: MdAccessTime, flight: MdFlight, booking: MdEventNote, photo: MdImage, cost: MdPayments, memo: MdEditNote };

const FILL_LABELS = { title: '제목', location: '위치', hours: '영업시간', description: '메모' };

// 이름 + 값 한 줄
const Row = ({ label, id, value, onChange, onRemove, ...input }) => (
    <div className="smf-row">
        <label className="smf-label" htmlFor={id}>{label}</label>
        <input id={id} type="text" className="smf-input" value={value} onChange={(e) => onChange(e.target.value)} {...input} />
        {onRemove && <button type="button" className="smf-remove" onClick={onRemove} aria-label={`${label} 빼기`}>×</button>}
    </div>
);

// day: 지금 보고 있는 Day(새 일정의 기본값이자 수정 중인 일정이 원래 있던 날), dayOptions: [{ day, label }],
// uploadPhotos(고른 사진들): 저장할 때 올리고 저장할 값으로 바꿔 줌, openSections: 처음부터 열어 둘 옵션 칸(예약 추가)
// tripCurrency: 여행의 현지 통화, rateFor(통화): 1단위당 원(모르면 null)
// weekdayOf(day): 월=0 … 일=6 — 날짜를 바꿔 저장하면 onSave(data, 바꾼 day)로 넘겨서 TripDetail이 다른 날로 옮김
const ScheduleModal = ({ isOpen, onClose, schedule, onSave, onDelete, day, dayOptions = [], weekdayOf = () => 0, tripCurrency = 'KRW', rateFor = () => null, uploadPhotos, openSections = null }) => {
    const dialogRef = useDialog(isOpen, onClose);
    const [formData, setFormData] = useState(() => toForm(schedule, tripCurrency));
    const { payers } = useBudgetPeople();
    const initialOpened = () => Object.fromEntries((openSections || []).map(key => [key, true]));
    const [opened, setOpened] = useState(initialOpened);
    const [filledText, setFilledText] = useState('');
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [targetDay, setTargetDay] = useState(day);

    const setField = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        setErrors(prev => (prev[field] ? { ...prev, [field]: '' } : prev));
    };
    const linkFill = useLinkFill({ url: formData.url, onUrlChange: (url) => setField('url', url) });

    useEffect(() => {
        setFormData(toForm(schedule, tripCurrency));
        setOpened(initialOpened());
        setErrors({});
        setShowDeleteConfirm(false);
        linkFill.reset();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- 모달 대상이 바뀔 때만 초기화
    }, [schedule]);

    useEffect(() => {
        if (isOpen) setTargetDay(day);
    }, [isOpen, day, schedule]);

    // 고른 사진의 미리보기 주소는 창을 닫을 때 정리
    const photosRef = useRef(formData.photos);
    useEffect(() => { photosRef.current = formData.photos; }, [formData.photos]);
    useEffect(() => () => photosRef.current.forEach(p => { if (p.previewUrl) URL.revokeObjectURL(p.previewUrl); }), []);

    const { category } = formData;
    const spans = isSpanCategory(category);
    const stay = category === 'stay';
    const moves = isMoveCategory(category);
    const showRoute = moves || !!(formData.from || formData.to);
    const showLocation = !moves || !!formData.location;
    const lastDay = dayOptions.length || day;
    // 숙소는 하룻밤이 기본, 항공은 같은 날 도착이 기본
    const endDay = Math.min(lastDay, Math.max(targetDay, formData.endDay || (stay ? targetDay + 1 : targetDay)));

    // 시작일을 바꾸면 끝나는 날도 같은 간격으로 따라감
    const changeDay = (next) => {
        setFormData(prev => (prev.endDay ? { ...prev, endDay: Math.min(lastDay, prev.endDay + next - targetDay) } : prev));
        setTargetDay(next);
    };

    const pickCategory = (key) => {
        setField('category', category === key ? '' : key);
        // 직접 연 칸은 그대로 두고, 접어 둔 것만 새 종류 기준으로 다시 정함
        setOpened(prev => Object.fromEntries(Object.entries(prev).filter(([, value]) => value)));
    };

    // 비어 있는 칸만 채움 — 이미 적은 내용은 덮어쓰지 않음(사용자 결정)
    const fillEmpty = (values) => {
        const keys = Object.keys(values).filter((key) => (
            key === 'hours' ? hasHours(values.hours) && !hasHours(formData.hours) : values[key] && !formData[key].trim()
        ));
        if (keys.length) setFormData(prev => ({ ...prev, ...Object.fromEntries(keys.map(key => [key, values[key]])) }));
        return keys;
    };

    // 링크 정보 → 빈 칸. memo·hours는 새 서버 값이고, 없으면(예전 서버) 설명을 통째로 메모에 넣음
    const applyPreview = (preview) => {
        const keys = fillEmpty({
            title: preview.title,
            location: preview.address,
            hours: preview.hours,
            description: preview.memo ?? preview.description,
        });
        setFilledText(keys.length
            ? `빈 칸을 채웠어요: ${keys.map(key => FILL_LABELS[key]).join(', ')}`
            : '새로 채울 내용이 없어요');
        return keys.length > 0;
    };

    // 네이버지도 등 공유 문구를 붙여넣으면 링크/제목/위치로 나눠 넣음
    const handleLinkPaste = (e) => {
        const parsed = parseSharedText(e.clipboardData?.getData('text'));
        if (!parsed) return;
        e.preventDefault();
        if (parsed.url) linkFill.changeUrl(parsed.url);
        fillEmpty({ title: parsed.title, location: parsed.address });
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.title.trim()) newErrors.title = '제목을 입력해 주세요';
        // 항공은 시차 때문에 도착 시각이 더 이를 수 있어 검사하지 않음
        const sameDay = !spans || (stay && endDay === targetDay);
        if (sameDay && formData.time && formData.endTime && formData.time >= formData.endTime) {
            newErrors.endTime = stay ? '체크아웃은 체크인보다 늦어야 해요' : '종료 시간은 시작 시간보다 늦어야 해요';
        }
        if (normalizeScheduleLink(formData.url) === null) newErrors.url = '링크 주소를 확인해 주세요';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validateForm()) return;
        setLoading(true);
        try {
            const scheduleData = { ...toScheduleData({ ...formData, endDay }, targetDay, { before: schedule, rate: rateFor(formData.currency) }), completed: schedule?.completed || false };
            if (schedule?.id) scheduleData.id = schedule.id;
            // 새로 고른 사진을 먼저 올림 — 실패하면 창을 그대로 두고 다시 누를 수 있게
            const pending = formData.photos.filter(p => p.file);
            let uploaded = [];
            if (pending.length) {
                try {
                    uploaded = await uploadPhotos(pending);
                } catch (error) {
                    console.error('사진 올리기 실패:', error);
                    toast.error('사진을 올리지 못했어요. 연결을 확인하고 다시 저장해 주세요.');
                    return;
                }
            }
            const nextUploaded = [...uploaded];
            scheduleData.photos = formData.photos.map(p => (p.file ? nextUploaded.shift() : p));
            await onSave(scheduleData, targetDay, uploaded);
        } catch (error) {
            console.error('Error saving schedule:', error);
            toast.error('일정 저장 중 오류가 발생했어요.');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = () => {
        onDelete(schedule.id);
        onClose();
    };

    if (!isOpen) return null;

    const isSectionShown = (key) => isSectionOpen(formData, key, opened);
    const closer = (key) => (isSectionFilled(formData, key) ? undefined : () => setOpened(prev => ({ ...prev, [key]: false })));
    const closedSections = SECTIONS.filter(({ key }) => !isSectionShown(key));
    const weekday = weekdayOf(targetDay);

    const daySelect = (id, label, value, onChange, from = 1) => (
        <select id={id} className="smf-input smf-select" aria-label={label} value={value} onChange={(e) => onChange(Number(e.target.value))}>
            {dayOptions.filter(o => o.day >= from).map((o) => <option key={o.day} value={o.day}>{o.label}</option>)}
        </select>
    );
    const timeInput = (id, label, field) => (
        <input
            id={id}
            type="time"
            className="smf-input smf-time"
            aria-label={label}
            value={formData[field]}
            onChange={(e) => {
                setField(field, e.target.value);
                setErrors(prev => ({ ...prev, endTime: '' }));
            }}
        />
    );

    return (
        <div className="schedule-modal-overlay">
            <div
                className="schedule-modal-container"
                ref={dialogRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label={schedule?.id ? '일정 수정' : '새 일정 추가'}
            >
                <div className="schedule-modal-header">
                    <h2 className="schedule-modal-title">{schedule?.id ? '일정 수정' : '새 일정 추가'}</h2>
                    <button type="button" className="schedule-modal-close" onClick={onClose} aria-label="닫기">&times;</button>
                </div>

                <form className="schedule-modal-form" onSubmit={handleSubmit} noValidate>
                    <div className="schedule-modal-body">
                        <input
                            id="schedule-title"
                            type="text"
                            className="smf-title"
                            aria-label="제목 (필수)"
                            aria-invalid={!!errors.title}
                            value={formData.title}
                            onChange={(e) => setField('title', e.target.value)}
                            placeholder="제목을 입력하세요."
                        />
                        {errors.title && <div className="smf-note bad" role="alert">{errors.title}</div>}

                        <span className="smf-heading" id="schedule-category-label">종류</span>
                        <div className="smf-categories" role="group" aria-labelledby="schedule-category-label">
                            {SCHEDULE_CATEGORIES.map(({ key, label, color, Icon: icon }) => {
                                const on = category === key;
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        className={`smf-category ${on ? 'on' : ''} ${category && !on ? 'dim' : ''}`}
                                        style={{ '--cat': color }}
                                        aria-pressed={on}
                                        onClick={() => pickCategory(key)}
                                    >
                                        {React.createElement(icon, { 'aria-hidden': true })}
                                        <span>{label}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {spans ? (
                            <>
                                <div className="smf-row">
                                    <label className="smf-label" htmlFor="schedule-day">{stay ? '체크인' : '출발'}</label>
                                    {daySelect('schedule-day', `${stay ? '체크인' : '출발'} 날짜`, targetDay, changeDay)}
                                    {timeInput('schedule-time', `${stay ? '체크인' : '출발'} 시간`, 'time')}
                                </div>
                                <div className="smf-row">
                                    <label className="smf-label" htmlFor="schedule-end-day">{stay ? '체크아웃' : '도착'}</label>
                                    {daySelect('schedule-end-day', `${stay ? '체크아웃' : '도착'} 날짜`, endDay, (d) => setField('endDay', d), targetDay)}
                                    {timeInput('schedule-end-time', `${stay ? '체크아웃' : '도착'} 시간`, 'endTime')}
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="smf-row">
                                    <label className="smf-label" htmlFor="schedule-day">날짜</label>
                                    {daySelect('schedule-day', '날짜', targetDay, changeDay)}
                                </div>
                                <div className="smf-row">
                                    <label className="smf-label" htmlFor="schedule-time">시간</label>
                                    {timeInput('schedule-time', moves ? '출발 시간' : '시작 시간', 'time')}
                                    <span className="smf-dash" aria-hidden="true">–</span>
                                    {timeInput('schedule-end-time', moves ? '도착 시간' : '종료 시간', 'endTime')}
                                </div>
                            </>
                        )}
                        {errors.endTime && <div className="smf-note bad" role="alert">{errors.endTime}</div>}
                        {schedule?.id && targetDay !== day && (
                            <div className="smf-note">저장하면 Day {day}에서 Day {targetDay}로 옮겨져요</div>
                        )}

                        {showRoute && (
                            <div className="smf-row">
                                <label className="smf-label" htmlFor="schedule-from">구간</label>
                                <input id="schedule-from" type="text" className="smf-input" aria-label="출발지" value={formData.from} onChange={(e) => setField('from', e.target.value)} placeholder="출발" />
                                <span className="smf-dash smf-arrow" aria-hidden="true">→</span>
                                <input type="text" className="smf-input" aria-label="도착지" value={formData.to} onChange={(e) => setField('to', e.target.value)} placeholder="도착" />
                            </div>
                        )}
                        {showLocation && (
                            <Row label="위치" id="schedule-location" value={formData.location} onChange={(v) => setField('location', v)} placeholder="장소 이름이나 주소" />
                        )}

                        {isSectionShown('link') && (
                            <LinkField
                                linkFill={linkFill}
                                filledText={filledText}
                                error={errors.url}
                                onPaste={handleLinkPaste}
                                onFetch={() => linkFill.fetchInto(applyPreview)}
                                onRemove={closer('link')}
                            />
                        )}
                        {isSectionShown('hours') && (
                            <HoursField
                                hours={formData.hours}
                                weekday={weekday}
                                onChange={(hours) => setField('hours', hours)}
                                onRemove={closer('hours')}
                            />
                        )}
                        {isSectionShown('flight') && (
                            <>
                                <Row label="편명" id="schedule-flight-no" value={formData.flightNo} onChange={(v) => setField('flightNo', v)} onRemove={closer('flight')} placeholder="예: KE 001" autoCapitalize="characters" />
                                <Row label="좌석" id="schedule-seat" value={formData.seat} onChange={(v) => setField('seat', v)} placeholder="터미널 · 좌석" />
                            </>
                        )}
                        {isSectionShown('booking') && (
                            <>
                                <Row label="예약번호" id="schedule-booking-code" value={formData.bookingCode} onChange={(v) => setField('bookingCode', v)} onRemove={closer('booking')} placeholder="예약번호" autoComplete="off" />
                                <Row label="예약한 곳" id="schedule-booking-site" value={formData.bookingSite} onChange={(v) => setField('bookingSite', v)} placeholder="사이트나 앱 이름" />
                            </>
                        )}
                        {isSectionShown('photo') && [['doc', '내역서'], ['photo', '장소 사진']].map(([type, label]) => (
                            <div key={type} className="smf-row tph-row">
                                <span className="smf-label">{label}</span>
                                <PhotoPicker
                                    photos={formData.photos.filter(p => p.type === type)}
                                    type={type}
                                    label={label}
                                    max={MAX_SCHEDULE_PHOTOS - formData.photos.length}
                                    onAdd={(added) => setFormData(prev => ({ ...prev, photos: [...prev.photos, ...added] }))}
                                    onRemove={(photo) => {
                                        if (photo.previewUrl) URL.revokeObjectURL(photo.previewUrl);
                                        setFormData(prev => ({ ...prev, photos: prev.photos.filter(p => p.id !== photo.id) }));
                                    }}
                                />
                                {type === 'doc' && closer('photo') && <button type="button" className="smf-remove" onClick={closer('photo')} aria-label="사진 빼기">×</button>}
                            </div>
                        ))}
                        {isSectionShown('cost') && (
                            <>
                                <AmountRow
                                    id="schedule-cost" label="비용"
                                    amount={formData.cost} currency={formData.currency} tripCurrency={tripCurrency} rate={rateFor(formData.currency)}
                                    onAmount={(v) => setField('cost', v)} onCurrency={(v) => setField('currency', v)} onRemove={closer('cost')}
                                />
                                <div className="smf-row">
                                    <span className="smf-label">결제</span>
                                    <TextChoices label="낸 사람" options={[{ key: null, label: '아직' }, ...payers]} value={formData.payer} onChange={(v) => setField('payer', v)} />
                                </div>
                            </>
                        )}
                        {isSectionShown('memo') && (
                            <div className="smf-row smf-row-top">
                                <label className="smf-label" htmlFor="schedule-description">메모</label>
                                <AutoGrowTextarea
                                    id="schedule-description"
                                    className="smf-input smf-textarea"
                                    value={formData.description}
                                    onChange={(e) => setField('description', e.target.value)}
                                    placeholder="기억할 내용"
                                    rows="2"
                                />
                                {closer('memo') && <button type="button" className="smf-remove" onClick={closer('memo')} aria-label="메모 빼기">×</button>}
                            </div>
                        )}

                        {closedSections.length > 0 && (
                            <div className="smf-options">
                                <span className="smf-options-title" id="schedule-options-label">옵션 추가</span>
                                <div className="smf-options-list" role="group" aria-labelledby="schedule-options-label">
                                    {closedSections.map(({ key, label }) => (
                                        <button key={key} type="button" className="smf-option" onClick={() => setOpened(prev => ({ ...prev, [key]: true }))}>
                                            {React.createElement(SECTION_ICONS[key], { 'aria-hidden': true })}
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {showDeleteConfirm ? (
                        <div className="schedule-modal-footer">
                            <span className="schedule-modal-delete-text">이 일정을 삭제할까요?</span>
                            <button type="button" className="schedule-modal-btn schedule-modal-btn-secondary" onClick={() => setShowDeleteConfirm(false)}>취소</button>
                            <button type="button" className="schedule-modal-btn schedule-modal-btn-danger" onClick={handleDelete}>삭제</button>
                        </div>
                    ) : (
                        <div className="schedule-modal-footer">
                            {schedule?.id && onDelete && (
                                <button type="button" className="schedule-modal-btn schedule-modal-btn-delete" onClick={() => setShowDeleteConfirm(true)} disabled={loading}>삭제</button>
                            )}
                            <button type="button" className="schedule-modal-btn schedule-modal-btn-secondary" onClick={onClose} disabled={loading}>취소</button>
                            <button type="submit" className="schedule-modal-btn schedule-modal-btn-primary" disabled={loading}>
                                {loading ? '저장 중...' : '저장'}
                            </button>
                        </div>
                    )}
                </form>
            </div>
        </div>
    );
};

export default ScheduleModal;
