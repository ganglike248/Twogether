// src/components/Travel/ScheduleItem.js
import React from 'react';
import { Capacitor } from '@capacitor/core';
import { MdCheck, MdLink, MdLocationOn, MdKeyboardArrowUp, MdKeyboardArrowDown } from 'react-icons/md';
import { getScheduleCategory } from './scheduleCategories';
import { splitScheduleLink } from './scheduleLink';
import './ScheduleItem.css';
import { extractUrl } from '../../../utils/appLinkUtils';
import { pressable } from '../../../utils/pressable';

// 타임라인의 한 일정 — 왼쪽 동그라미가 곧 완료 체크 버튼, 시간은 제목 왼쪽 같은 줄.
// isFirst/isLast는 세로 연결선을 동그라미 중심에서 시작/끝내기 위한 위치 정보.
// onMove: 시간 없는 일정의 순서 바꾸기(위 -1 / 아래 +1) — 시간 없는 일정이 둘 이상일 때만 넘어옴
const ScheduleItem = ({ schedule, onEdit, onToggleComplete, isFirst = false, isLast = false, onMove, canMoveUp, canMoveDown }) => {
    const formatTime = (time) => {
        if (!time) return '';
        try {
            const [hours, minutes] = time.split(':');
            return `${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}`;
        } catch { return time; }
    };

    const handleLocationClick = (e) => {
        e.stopPropagation();
        const query = schedule.location;
        const encodedQuery = encodeURIComponent(query);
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

    const timeText = schedule.time
        ? `${formatTime(schedule.time)}${schedule.endTime ? ` – ${formatTime(schedule.endTime)}` : ''}`
        : '';
    const hasLocation = !!(schedule.location || '').trim();
    const { url, description } = splitScheduleLink(schedule);
    const linkUrl = extractUrl(url);
    const hasCost = schedule.cost > 0;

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
                    {timeText && <span className="tl-time">{timeText}</span>}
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
                {description.trim() && (
                    <p className="tl-desc">{description}</p>
                )}
                {(hasLocation || linkUrl || hasCost) && (
                    <div className="tl-meta">
                        {hasLocation && (
                            <button
                                className="tl-location"
                                onClick={handleLocationClick}
                                title="네이버 지도에서 보기"
                            >
                                <MdLocationOn className="tl-location-icon" />
                                <span className="tl-location-text">{schedule.location}</span>
                            </button>
                        )}
                        {linkUrl && (
                            <button type="button" className="tl-link" onClick={handleLinkClick} title={linkUrl}>
                                <MdLink className="tl-link-icon" aria-hidden="true" />
                                링크 열기
                            </button>
                        )}
                        {hasCost && (
                            <span className="tl-cost">{Number(schedule.cost).toLocaleString()}원</span>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ScheduleItem;
