// src/components/Travel/ScheduleItem.js
import React from 'react';
import { Capacitor } from '@capacitor/core';
import { MdCheck, MdChevronRight, MdContentCopy, MdImage, MdLink, MdLocationOn, MdKeyboardArrowUp, MdKeyboardArrowDown } from 'react-icons/md';
import { getScheduleCategory } from './scheduleCategories';
import { splitScheduleLink } from './scheduleLink';
import { hoursOn, isSpanCategory } from './scheduleFields';
import { photosOf } from '../Photos/tripPhotos';
import { copyBookingCode } from '../Booking/copyBookingCode';
import './ScheduleItem.css';
import { extractUrl } from '../../../utils/appLinkUtils';
import { formatMoney, formatWon, isForeign } from '../../../utils/currency';
import { pressable } from '../../../utils/pressable';

// 정보 줄 끝의 작은 버튼(지도·열기·복사)
const RowButton = ({ icon, label, ariaLabel, title, onClick, arrow = true }) => (
    <button type="button" className="tl-chip" aria-label={ariaLabel} title={title} onClick={onClick}>
        {React.createElement(icon, { 'aria-hidden': true })}
        {label}
        {arrow && <MdChevronRight className="tl-chip-arrow" aria-hidden="true" />}
    </button>
);

const shortUrl = (url) => {
    try { return new URL(url).hostname.replace(/^(www|m)\./, ''); } catch { return url; }
};

// 타임라인의 한 일정 — 왼쪽 동그라미가 곧 완료 체크 버튼, 시간은 제목 왼쪽 같은 줄.
// isFirst/isLast는 세로 연결선을 동그라미 중심에서 시작/끝내기 위한 위치 정보.
// onMove: 시간 없는 일정의 순서 바꾸기(위 -1 / 아래 +1) — 시간 없는 일정이 둘 이상일 때만 넘어옴
// weekday: 가는 날 요일(월=0) — 영업시간을 그날 것만 보여줌. endLabel: 끝나는 날이 다를 때 그 날짜('02.14 (일)')
const ScheduleItem = ({ schedule, weekday, endLabel, nights = 0, rateFor, googleMap = false, onOpenPhotos, onEdit, onToggleComplete, isFirst = false, isLast = false, onMove, canMoveUp, canMoveDown }) => {
    const formatTime = (time) => {
        if (!time) return '';
        try {
            const [hours, minutes] = time.split(':');
            return `${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}`;
        } catch { return time; }
    };

    const { url, description } = splitScheduleLink(schedule);
    const linkUrl = extractUrl(url);

    const handleLocationClick = (e) => {
        e.stopPropagation();
        const query = schedule.location;
        const encodedQuery = encodeURIComponent(query);
        // 현지 통화가 외화인 여행은 구글 지도(앱이 있으면 앱으로 열림) — 네이버지도는 해외 장소를 거의 못 찾음
        if (googleMap) {
            window.open(`https://www.google.com/maps/search/?api=1&query=${encodedQuery}`, '_blank', 'noopener');
            return;
        }
        const ua = navigator.userAgent;
        const isAndroid = /android/i.test(ua);
        const isIOS = /iphone|ipad|ipod/i.test(ua);
        const mobileWebUrl = `https://m.map.naver.com/search.naver?query=${encodedQuery}`;
        // 안드로이드 네이티브 앱(Capacitor WebView)은 intent:// 문법(브라우저 전용 Intent-URI 파싱)을
        // 이해하지 못함 — Capacitor의 Bridge.launchIntent()가 이걸 통째로 리터럴 URI로 취급해
        // startActivity에 넘기고, scheme "intent"를 처리하는 앱이 없어 ActivityNotFoundException이
        // 조용히 무시됨(폴백조차 안 일어남). 반면 커스텀 스킴(nmap://) 직접 호출은 Capacitor가 표준
        // 암시적 인텐트로 정상 처리하므로, iOS와 동일하게 커스텀 스킴 + visibilitychange 폴백 방식을 씀.
        const isNativeAndroid = isAndroid && Capacitor.isNativePlatform();

        if (isIOS || isNativeAndroid) {
            // nmap:// 딥링크 시도 → visibilitychange로 앱 열림 감지 → 미열림 시 웹 폴백
            const appUrl = `nmap://search?query=${encodedQuery}&appname=twogether-206fb.web.app`;
            let appOpened = false;
            const onVisibilityChange = () => {
                if (document.hidden) appOpened = true;
                document.removeEventListener('visibilitychange', onVisibilityChange);
            };
            document.addEventListener('visibilitychange', onVisibilityChange);
            window.location.href = appUrl;
            setTimeout(() => {
                document.removeEventListener('visibilitychange', onVisibilityChange);
                if (!appOpened) window.open(mobileWebUrl, '_blank');
            }, 1500);
        } else if (isAndroid) {
            // 안드로이드 브라우저(PWA): Chrome이 intent:// 문법을 파싱해 앱 실행 + 폴백을 처리해줌.
            // scheme은 네이버 공식 문서 기준 반드시 "nmap"이어야 앱 인텐트 필터와 매칭됨
            // (예전 "naver"는 오타 — 매칭 안 돼 매번 fallbackUrl로만 열렸을 가능성 있음)
            const fallbackUrl = encodeURIComponent(mobileWebUrl);
            window.location.href =
                `intent://search?query=${encodedQuery}#Intent;scheme=nmap;package=com.nhn.android.nmap;S.browser_fallback_url=${fallbackUrl};end`;
        } else {
            // PC: 네이버 지도 웹 검색
            window.open(`https://map.naver.com/?query=${encodedQuery}`, '_blank');
        }
    };

    // 저장된 주소 그대로 열기 — appLinkUtils의 handleOpenLink는 안드로이드에서 네이버 링크를 앱 첫 화면으로 바꿔 장소가 안 열림
    const handleLinkClick = (e) => {
        e.stopPropagation();
        window.open(linkUrl, '_blank', 'noopener');
    };

    const handleCopyCode = (e) => {
        e.stopPropagation();
        copyBookingCode(schedule.bookingCode);
    };
    // 사진은 몇 장인지만 보여주고 누르면 크게
    const photoRow = (type, label) => {
        const count = photosOf(schedule, type).length;
        return count > 0 && onOpenPhotos && {
            key: type, label, value: `${count}장`,
            action: <RowButton icon={MdImage} label="보기" ariaLabel={`${label} 보기`} onClick={(e) => { e.stopPropagation(); onOpenPhotos(schedule, type); }} />,
        };
    };

    const stay = schedule.category === 'stay';
    const otherDay = isSpanCategory(schedule.category) && !!endLabel;
    const endTime = formatTime(schedule.endTime);
    // 시작 시간 옆 작은 글씨 — 끝나는 날이 다르면 아래 정보 줄에 날짜와 함께 적음
    const timeNote = stay ? '체크인' : endTime && !otherDay ? `– ${endTime}` : '';
    const hours = hoursOn(schedule.hours, weekday);
    const route = [schedule.from, schedule.to].filter(Boolean).join(' → ');
    const rows = [
        stay && nights > 0 && { key: 'nights', label: '기간', value: `${nights}박` },
        otherDay && { key: 'end', label: stay ? '체크아웃' : '도착', value: [endLabel, endTime].filter(Boolean).join(' ') },
        stay && !otherDay && endTime && { key: 'end', label: '체크아웃', value: endTime },
        route && { key: 'route', label: '구간', value: route },
        schedule.flightNo && { key: 'flight', label: '편명', value: schedule.flightNo },
        schedule.seat && { key: 'seat', label: '좌석', value: schedule.seat },
        (schedule.location || '').trim() && {
            key: 'location', label: '위치', value: schedule.location,
            action: <RowButton icon={MdLocationOn} label="지도" ariaLabel={`${schedule.location} 지도에서 보기`} onClick={handleLocationClick} />,
        },
        hours && { key: 'hours', label: '영업시간', value: hours.text, closed: hours.off },
        schedule.bookingCode && {
            key: 'code', label: '예약번호', value: schedule.bookingCode, selectable: true,
            action: <RowButton icon={MdContentCopy} label="복사" ariaLabel={`예약번호 ${schedule.bookingCode} 복사`} onClick={handleCopyCode} arrow={false} />,
        },
        schedule.bookingSite && { key: 'site', label: '예약한 곳', value: schedule.bookingSite },
        photoRow('doc', '내역서'),
        photoRow('photo', '사진'),
        linkUrl && {
            key: 'link', label: '링크', value: shortUrl(linkUrl),
            action: <RowButton icon={MdLink} label="열기" ariaLabel="링크 열기" title={linkUrl} onClick={handleLinkClick} />,
        },
    ].filter(Boolean);

    const costRate = schedule.payment?.rate || rateFor?.(schedule.currency);
    const costWon = !isForeign(schedule.currency) ? '' : schedule.payment?.billKrw ? formatWon(schedule.payment.billKrw) : costRate ? `약 ${formatWon(schedule.cost * costRate)}` : '';

    const railClass = [isFirst && 'tl-first', isLast && 'tl-last'].filter(Boolean).join(' ');

    const category = getScheduleCategory(schedule.category);

    return (
        <div
            className={`tl-item ${schedule.completed ? 'tl-item-done' : ''} ${railClass}`}
            {...pressable(() => onEdit(schedule))}
        >
            {/* 왼쪽 칸: 완료 체크 원 */}
            <div className="tl-left">
                <button
                    className={`tl-check ${schedule.completed ? 'checked' : ''}`}
                    onClick={(e) => { e.stopPropagation(); onToggleComplete(schedule.id); }}
                    aria-label={schedule.completed ? '완료 취소' : '완료'}
                >
                    {schedule.completed && <MdCheck />}
                </button>
            </div>

            <div className="tl-body">
                <div className="tl-headline">
                    {schedule.time && (
                        <div className="tl-time">
                            <span>{formatTime(schedule.time)}</span>
                            {timeNote && <small>{timeNote}</small>}
                        </div>
                    )}
                    {/* 일정 종류 아이콘은 제목 앞 */}
                    <div className="tl-title-row">
                        {category && (
                            <span
                                className="tl-category"
                                style={{ color: category.color, background: category.bg }}
                                role="img"
                                aria-label={category.label}
                                title={category.label}
                            >
                                {React.createElement(category.Icon, { 'aria-hidden': true })}
                            </span>
                        )}
                        <h3 className="tl-title">{schedule.title}</h3>
                        {onMove && (
                            <span className="tl-order">
                                <button type="button" onClick={(e) => { e.stopPropagation(); onMove(schedule.id, -1); }} disabled={!canMoveUp} aria-label="위로 옮기기"><MdKeyboardArrowUp /></button>
                                <button type="button" onClick={(e) => { e.stopPropagation(); onMove(schedule.id, 1); }} disabled={!canMoveDown} aria-label="아래로 옮기기"><MdKeyboardArrowDown /></button>
                            </span>
                        )}
                    </div>
                </div>
                {rows.length > 0 && (
                    <dl className="tl-rows">
                        {rows.map(({ key, label, value, action, closed, selectable }) => (
                            <div key={key} className="tl-row">
                                <dt>{label}</dt>
                                <dd className={`${closed ? 'closed' : ''} ${selectable ? 'selectable' : ''}`}>{value}</dd>
                                {action}
                            </div>
                        ))}
                    </dl>
                )}
                {description.trim() && (
                    <p className="tl-desc">{description}</p>
                )}
                {schedule.cost > 0 && (
                    <div className="tl-money">
                        <span className={`tl-paid ${schedule.payment ? 'on' : ''}`}>{schedule.payment ? '결제 완료' : '예상'}</span>
                        <span className="tl-cost">{formatMoney(schedule.cost, schedule.currency)}</span>
                        {costWon && <small>{costWon}</small>}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ScheduleItem;
