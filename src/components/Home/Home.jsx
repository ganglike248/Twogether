// src/components/Home/Home.jsx
import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  differenceInCalendarDays, differenceInMonths, addMonths,
  isSameMonth, parseISO, startOfDay, format, subYears, addDays
} from 'date-fns';
import { ko } from 'date-fns/locale';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import {
  HiCalendarDays, HiPhoto, HiMapPin, HiPaperAirplane, HiSparkles, HiCheckCircle, HiHeart, HiLockClosed
} from 'react-icons/hi2';
import { useCalendarData } from '../../hooks/useCalendarData';
import { useTripSchedules } from '../../hooks/useTrip';
import MapEntryCard from '../Map/MapEntryCard';
import { tripPlaceName } from '../../services/regions/regionData';
import TripEndCard from '../Travel/Review/TripEndCard';
import BucketCheckCard from '../BucketList/BucketCheckCard';
import { isAchieved, isActive, rankSuggestions } from '../../services/bucket/bucketLogic';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuthContext } from '../../contexts/AuthContext';
import { convertToDate, getLocalDateStr } from '../../utils/dataUtils';
import { anniversariesInRange, dayDiff } from '../../services/recap/recapDates';
import { subscribeSealedMessages } from '../../services/sealedMessageService';
import {
  getNotificationPermission,
  isDeviceSubscribed,
  isExplicitlyDisabled,
  enableNotifications,
} from '../../services/notificationService';
import NotificationPrimingModal from '../common/NotificationPrimingModal';
import FirstStepsCard from './FirstStepsCard';
import TodayEmptyCard from './TodayEmptyCard';
import { setFirstStepsDismissed } from '../../services/authService';
import WheelModal from '../Wheel/WheelModal';
import DecisionHomeCard from '../Decisions/DecisionHomeCard';
import HomeSkeleton from './HomeSkeleton';
import { getRecapWindowMonth, hasCoupleEventInMonth, getWrapUpWindowYear, countCoupleEventsInYear } from '../../services/recap/recapWindow';
import '../Recap/Recap.css';
import mascotImg from '../images/mascot.png';
import { SeasonalSlot } from '../Seasonal/Seasonal';
import './Home.css';
import { pressable } from '../../utils/pressable';

const TAB_ORDER = ['today', 'story'];

// 탭 콘텐츠 전환 애니메이션 — 방향에 따라 옆에서 밀려 들어오며 페이드
const tabPaneVariants = {
  enter: (direction) => ({ opacity: 0, x: direction > 0 ? 16 : -16 }),
  center: { opacity: 1, x: 0 },
  exit: (direction) => ({ opacity: 0, x: direction > 0 ? -16 : 16 }),
};

const Home = () => {
  const { user, userDoc, coupleId, coupleDoc, partnerDoc } = useAuthContext();
  const anniversaryDate = coupleDoc?.anniversaryDate || null;
  const location = useLocation();

  const [dday, setDday] = useState(0);
  const [bucketStats, setBucketStats] = useState({ total: 0, active: 0, achieved: 0, pick: null });
  const [bucketList, setBucketList] = useState([]);
  const [bucketLoading, setBucketLoading] = useState(true);
  const [sealedMessages, setSealedMessages] = useState([]);
  // 모달 열림 상태를 useState 대신 ?modal= 쿼리에서 파생 — 손수 만든 pushState/popstate
  // 훅(useModalBackButton) 없이 React Router가 히스토리를 전담하게 함(캘린더와 같은 이유).
  const [searchParams] = useSearchParams();
  const isWheelModalOpen = searchParams.get('modal') === 'wheel';
  const [activeTab, setActiveTab] = useState('today'); // 'today' | 'story' — 홈 화면 스크롤 단축용 탭 분리
  const [tabDirection, setTabDirection] = useState(1); // 전환 애니메이션 방향 — 오늘→우리 이야기(1) / 반대(-1)
  const handleTabChange = (tab) => {
    if (tab === activeTab) return;
    setTabDirection(TAB_ORDER.indexOf(tab) > TAB_ORDER.indexOf(activeTab) ? 1 : -1);
    setActiveTab(tab);
  };
  const { events, trips, isLoading: calendarLoading } = useCalendarData(coupleId, user?.uid);
  const tripDocs = trips; // 원본 여행 문서(regions·review 포함) — useCalendarData가 이미 구독 중이라 따로 구독하지 않음(AUDIT P-4)
  const navigate = useNavigate();

  // "우리 둘의 첫 걸음" 카드 — 예전 TutorialSlides 대체(v1.0.28). 끈 적 없으면 기존 사용자도 업데이트 후 한 번 보임
  const showFirstSteps = !!userDoc && !userDoc.firstStepsDismissed;
  // 월간 요약 카드 — 말일 ~ 다음 달 7일, 그달 커플 일정이 있을 때만
  const recapMonth = getRecapWindowMonth();
  const showRecapCard = !!recapMonth && hasCoupleEventInMonth(events, recapMonth);
  // 연말 랩업 카드 — 12/31 ~ 1/7, 그해 커플 일정 5개 이상
  const wrapUpYear = getWrapUpWindowYear();
  const showWrapUpCard = !!wrapUpYear && countCoupleEventsInYear(events, wrapUpYear) >= 5;
  const getNameByUid = (uid) => (uid === user?.uid ? userDoc?.displayName : partnerDoc?.displayName) || '';

  // 권한이 이미 있는데(이 기능이 생기기 전 가입 등) 이 기기 토큰이 서버에 등록 안 돼 있으면 조용히
  // 백필 등록함 — 이미 브라우저 팝업을 거친 뒤라 재설명이 필요 없는 케이스. 권한이 아직 없는 경우(default)는
  // <NotificationPrimingModal />이 설명 후 물어봄(이 효과에서 직접 팝업을 띄우지 않음).
  const notifAttemptedRef = useRef(false);
  useEffect(() => {
    if (!userDoc || notifAttemptedRef.current || isExplicitlyDisabled()) return;
    if (getNotificationPermission() === 'granted' && !isDeviceSubscribed(userDoc)) {
      notifAttemptedRef.current = true;
      enableNotifications().catch(() => { notifAttemptedRef.current = false; });
    }
  }, [userDoc]);

  const heroImageUrl = coupleDoc?.heroImageUrl || null;
  const customCategories = coupleDoc?.customCategories || {};

  useEffect(() => {
    if (!anniversaryDate) return;
    const startDate = new Date(anniversaryDate);
    const today = new Date();
    const dayDifference = differenceInCalendarDays(today, startDate) + 1;
    setDday(dayDifference);
  }, [anniversaryDate]);

  // 버킷리스트 구독
  useEffect(() => {
    if (!coupleId) {
      setBucketLoading(false);
      return;
    }
    const q = query(collection(db, 'bucketlists'), where('coupleId', '==', coupleId));
    const unsubscribe = onSnapshot(q, (snap) => {
      const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setBucketList(all);
      // 또 할 것은 해도 남으므로 '하고 싶은 것 N · 이룬 것 M'으로(진행률 대신)
      setBucketStats({ total: all.length, active: all.filter(isActive).length, achieved: all.filter(isAchieved).length, pick: rankSuggestions(all)[0] || null });
      setBucketLoading(false);
    }, () => setBucketLoading(false));
    return () => unsubscribe();
  }, [coupleId]);

  // 봉인 편지함 구독 (진입 카드에 도착/보유 상태 표시용)
  useEffect(() => {
    if (!coupleId) return;
    const unsubscribe = subscribeSealedMessages(coupleId, setSealedMessages);
    return unsubscribe;
  }, [coupleId]);

  const today = new Date();

  // 연애 기간 계산
  const loveStartDate = anniversaryDate ? new Date(anniversaryDate) : null;
  const loveMonthsTotal = loveStartDate ? differenceInMonths(today, loveStartDate) : 0;
  const loveYears = Math.floor(loveMonthsTotal / 12);
  const loveMonths = loveMonthsTotal % 12;
  const afterMonths = loveStartDate ? addMonths(loveStartDate, loveMonthsTotal) : today;
  const loveDays = differenceInCalendarDays(today, afterMonths);


  // 진행 중인 여행
  const ongoingTrip = trips.find(t => {
    const start = convertToDate(t.startDate);
    const end = convertToDate(t.endDate);
    if (!start || !end) return false;
    const todayStr = format(today, 'yyyy-MM-dd');
    return format(start, 'yyyy-MM-dd') <= todayStr && todayStr <= format(end, 'yyyy-MM-dd');
  });

  // 다음 예정 여행
  const nextTrip = !ongoingTrip ? trips
    .filter(t => {
      const start = convertToDate(t.startDate);
      return start && format(start, 'yyyy-MM-dd') > format(today, 'yyyy-MM-dd');
    })
    .sort((a, b) => convertToDate(a.startDate) - convertToDate(b.startDate))[0] || null
    : null;

  const relevantTrip = ongoingTrip || nextTrip;
  const ongoingDay = ongoingTrip
    ? differenceInCalendarDays(today, convertToDate(ongoingTrip.startDate)) + 1
    : null;
  const { schedules: tripSchedules } = useTripSchedules(ongoingTrip?.id || null);
  const todayScheduleData = tripSchedules.find(s => s.day === ongoingDay);
  const currentTime = format(today, 'HH:mm');
  const todayItems = (todayScheduleData?.schedules || [])
    .filter(item => !item.completed)
    .filter(item => {
      if (!item.time) return true;
      return item.time > currentTime;
    })
    .sort((a, b) => {
      if (a.time && b.time) return a.time.localeCompare(b.time);
      if (a.time) return -1;
      if (b.time) return 1;
      return 0;
    })
    .slice(0, 3);

  const nextTripDays = nextTrip
    ? differenceInCalendarDays(convertToDate(nextTrip.startDate), today)
    : null;

  // 이번 달 일정 수
  const thisMonthCount = events.filter(e => {
    try { return isSameMonth(parseISO(e.start), today); } catch { return false; }
  }).length;

  // 오늘 일정 (오늘이 [start, end) 범위 안에 걸치는 이벤트 — 반열린 구간 비교라
  // 하루짜리(end가 당일 23:59:59)든 여러 날짜(end가 다음날 00:00 배타적)든 동일하게 맞음)
  const todayStart = startOfDay(today);
  const todayEnd = addDays(todayStart, 1);
  // 여행(isTrip) 이벤트는 제외 — "다음 여행"/"지금 여행 중" 카드가 이미 별도로 표시하므로
  // 여기서도 노출하면 같은 여행이 두 번 뜨고, 클릭 시 여행 상세(/travel/:tripId) 대신
  // 캘린더로 이동하는 등 동작도 어긋남 (2026-08-25 발견/수정)
  const todayEvents = events.filter(e => {
    if (e?.extendedProps?.isTrip) return false;
    try {
      const s = parseISO(e.start);
      const en = parseISO(e.end);
      return s < todayEnd && en > todayStart;
    } catch { return false; }
  });

  // 다음 일정 — 오늘 일정과 겹치지 않도록 내일 이후 시작하는 것만
  const nextEvent = events
    .filter(e => {
      if (e?.extendedProps?.isTrip) return false;
      try { return parseISO(e.start) >= todayEnd; } catch { return false; }
    })
    .sort((a, b) => parseISO(a.start) - parseISO(b.start))[0] || null;

  // 디데이로 표시된 일정 (미래만, 임박한 순)
  const ddayEvents = events
    .filter(e => e?.extendedProps?.isDday)
    .filter(e => {
      try { return parseISO(e.start) >= startOfDay(today); } catch { return false; }
    })
    .sort((a, b) => parseISO(a.start) - parseISO(b.start));

  // 그날의 우리 — 1~3년 전 오늘 ±3일 이벤트 (personal_events도 useCalendarData가 이미 events에 합쳐서 반환함).
  // 연차별로 최대 2개까지 뽑은 뒤, 라운드로빈으로 채워 매칭이 있는 연차는 최소 1개씩 반드시 보이도록 함
  // (단순히 앞에서부터 4개만 자르면 1년 전 기록이 2년/3년 전보다 먼저 쌓여 뒤쪽 연차가 통째로 밀려날 수 있음).
  const MEMORY_YEARS_AGO = [1, 2, 3];
  const MAX_PER_YEAR = 2;
  const MAX_MEMORY_TOTAL = 4;
  const memoryCandidatesByYear = MEMORY_YEARS_AGO.map((yearsAgo) => {
    const anchor = subYears(today, yearsAgo);
    return events
      .filter(e => {
        try {
          const d = parseISO(e.start);
          return Math.abs(differenceInCalendarDays(d, anchor)) <= 3;
        } catch { return false; }
      })
      .sort((a, b) => {
        const diffA = Math.abs(differenceInCalendarDays(parseISO(a.start), anchor));
        const diffB = Math.abs(differenceInCalendarDays(parseISO(b.start), anchor));
        return diffA - diffB;
      })
      .slice(0, MAX_PER_YEAR)
      .map(e => ({ ...e, yearsAgo }));
  });
  const yearAgoEvents = [];
  for (let round = 0; round < MAX_PER_YEAR && yearAgoEvents.length < MAX_MEMORY_TOTAL; round++) {
    for (const candidates of memoryCandidatesByYear) {
      if (yearAgoEvents.length >= MAX_MEMORY_TOTAL) break;
      if (candidates[round]) yearAgoEvents.push(candidates[round]);
    }
  }

  // 다음 기념일 — 100일 단위와 n주년 중 더 가까운 날(오늘이면 오늘). 캘린더 표시와 같은 계산(recapDates)
  const todayDateStr = getLocalDateStr(today);
  const nextAnniversary = anniversaryDate
    ? anniversariesInRange(anniversaryDate, todayDateStr, getLocalDateStr(addDays(today, 400)))[0] || null
    : null;
  const daysToMilestone = nextAnniversary ? dayDiff(todayDateStr, nextAnniversary.dateStr) : 0;
  const milestoneLabel = nextAnniversary
    ? (nextAnniversary.label.endsWith('주년') ? nextAnniversary.label : `D+${nextAnniversary.label.slice(0, -1)}`)
    : '';
  const milestoneDateStr = nextAnniversary?.dateStr || todayDateStr;

  const formatEventDate = (dateStr) => {
    try { return format(parseISO(dateStr), 'M월 d일 (E)', { locale: ko }); }
    catch { return dateStr; }
  };

  const formatYearAgoDate = (dateStr) => {
    try { return format(parseISO(dateStr), 'yyyy년 M월 d일 (E)', { locale: ko }); }
    catch { return dateStr; }
  };

  const formatTripDate = (field) => {
    try { return format(convertToDate(field), 'M월 d일', { locale: ko }); }
    catch { return ''; }
  };

  const eventTypeColor = (event) => {
    if (event?.extendedProps?.isPersonal) return 'var(--color-personal)';
    const type = event?.extendedProps?.eventType;
    if (type === 'couple') return 'var(--color-couple)';
    if (type === 'boyfriend') return 'var(--color-boyfriend)';
    if (type === 'girlfriend') return 'var(--color-girlfriend)';
    return '#adb5bd';
  };

  const lockedForMe = sealedMessages.filter(
    (m) => m.recipientUid === user?.uid && !m.isUnlocked
  );
  const nextUnlockMsg = lockedForMe
    .filter((m) => m.unlockAt)
    .sort((a, b) => a.unlockAt.toMillis() - b.unlockAt.toMillis())[0] || null;
  const nextUnlockDays = nextUnlockMsg
    ? differenceInCalendarDays(nextUnlockMsg.unlockAt.toDate(), today)
    : null;

  const isLoading = calendarLoading || bucketLoading;

  if (isLoading) {
    return <HomeSkeleton />;
  }

  return (
    <div className="home-container">
      <NotificationPrimingModal />
      {/* 이벤트 테마 장식 자리(Seasonal/themeRegistry.jsx) — 테마가 없으면 아무것도 안 그림 */}
      <SeasonalSlot name="homeTop" />

      {/* 히어로: 사진(좌) + 기념일/이번달/연애기간(우) */}
      <div className="home-hero-split">
        {/* 사진을 누르면 프로필(홈 화면 사진 변경 포함)로 — 뒤로가기로 홈에 돌아오도록 push(replace 아님) */}
        <div className="hero-photo-col clickable" {...pressable(() => navigate('/profile'))}>
          <SeasonalSlot name="heroTop" fallback={<div className="hero-tape" />} />
          {heroImageUrl ? (
            <>
              <img src={heroImageUrl} alt="우리" className="hero-img" decoding="async" />
              <div className="hero-overlay" />
            </>
          ) : (
            <div className="hero-img-placeholder">
              <p className="hero-placeholder-text">
                여기를 눌러<br />둘만의 사진을<br />업로드해보세요
              </p>
            </div>
          )}
          <div className="hero-dday"><HiHeart className="hero-dday-heart" />+{dday}</div>
          <img src={mascotImg} alt="" className="hero-mascot" />
          <SeasonalSlot name="mascot" />
        </div>
        <div className="hero-info-col">
          <div className="hero-stat-card hero-stat-card--first">
            <SeasonalSlot name="statCard" />
            <HiHeart className="stat-icon pink" />
            <div className="stat-content">
              <span className="stat-value">
                {loveYears > 0 ? `${loveYears}년 ` : ''}{loveMonths}개월
              </span>
              <span className="stat-label">+{loveDays}일째 연애 중</span>
            </div>
          </div>
          {loveStartDate && nextAnniversary && (
            <div
              className="hero-stat-card clickable"
              {...pressable(() => navigate(`/calendar?date=${milestoneDateStr}`))}
            >
              <HiSparkles className="stat-icon pink" />
              <div className="stat-content">
                <span className="stat-value">
                  {daysToMilestone > 0 ? `D-${daysToMilestone}` : `❤️${nextAnniversary?.label || ''}❤️`}
                </span>
                <span className="stat-label">{milestoneLabel} 기념일</span>
              </div>
              <span className="stat-arrow">›</span>
            </div>
          )}
          <div className="hero-stat-card">
            <HiCalendarDays className="stat-icon blue" />
            <div className="stat-content">
              <span className="stat-value">{thisMonthCount}</span>
              <span className="stat-label">이번 달 일정</span>
            </div>
          </div>
        </div>
      </div>

      {/* 오늘 / 우리 이야기 탭 — 홈 화면 스크롤을 줄이기 위해 시간에 민감한 정보와 발견형 정보를 분리 */}
      <div className="home-tabbar">
        <button
          type="button"
          className={`home-tab ${activeTab === 'today' ? 'active' : ''}`}
          onClick={() => handleTabChange('today')}
        >
          오늘
          {activeTab === 'today' && (
            <Motion.div className="home-tab-underline" layoutId="home-tab-underline" transition={{ duration: 0.25, ease: 'easeOut' }} />
          )}
        </button>
        <button
          type="button"
          className={`home-tab ${activeTab === 'story' ? 'active' : ''}`}
          onClick={() => handleTabChange('story')}
        >
          우리 이야기
          {activeTab === 'story' && (
            <Motion.div className="home-tab-underline" layoutId="home-tab-underline" transition={{ duration: 0.25, ease: 'easeOut' }} />
          )}
        </button>
      </div>

      <AnimatePresence mode="wait" initial={false} custom={tabDirection}>
        {activeTab === 'today' && (
        <Motion.div
          key="today"
          className="home-tab-content"
          custom={tabDirection}
          variants={tabPaneVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {/* 끝난 여행 기록 — 기록·건너뛰기 전까지 맨 위 */}
          <TripEndCard trips={tripDocs} uid={user?.uid} />
          {/* 계획한 날이 지난 '하고 싶은 것' — 했어요? */}
          <BucketCheckCard bucketList={bucketList} />

          {showFirstSteps && (
            <FirstStepsCard
              events={events}
              bucketList={bucketList}
              sealedMessages={sealedMessages}
              heroImageUrl={heroImageUrl}
              coupleDoc={coupleDoc}
              myUid={user?.uid}
              getName={getNameByUid}
              onDismiss={() => setFirstStepsDismissed(true).catch(() => {})}
            />
          )}

          {/* 여행 섹션 — 다음/진행 중인 여행이 없으면 카드 자체를 표시 안 함 */}
          {relevantTrip && (
            <div className="home-card home-trip-section" {...pressable(() => navigate('/travel', { replace: true }))}>
              <div className="card-label">
                {ongoingTrip
                  ? <HiMapPin className="card-label-icon" />
                  : <HiPaperAirplane className="card-label-icon" />
                }
                {ongoingTrip ? '지금 여행 중' : '다음 여행'}
              </div>
              <div className="trip-section-row">
                <div className="trip-section-info">
                  <div className="trip-section-title">{relevantTrip.title}</div>
                  <div className="trip-section-sub">
                    {ongoingTrip
                      ? `Day ${ongoingDay} · ${tripPlaceName(ongoingTrip)} · ${formatTripDate(ongoingTrip.startDate)}~${formatTripDate(ongoingTrip.endDate)}`
                      : `${tripPlaceName(nextTrip)} · ${formatTripDate(nextTrip.startDate)}~${formatTripDate(nextTrip.endDate)}`
                    }
                  </div>
                </div>
                <span className={`trip-section-badge ${ongoingTrip ? 'ongoing' : 'upcoming'}`}>
                  {ongoingTrip ? '여행 중' : `D-${nextTripDays}`}
                </span>
              </div>
              {ongoingTrip && todayItems.length > 0 && (
                <div className="trip-today-schedule">
                  {todayItems.map((item, i) => (
                    <div key={i} className="trip-sched-item">
                      {item.time && <span className="trip-sched-time">{item.time}</span>}
                      <span className="trip-sched-title">{item.title}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 오늘 일정 */}
          {todayEvents.length > 0 && (
            <div className="home-card home-today-event">
              <div className="card-label">
                <HiCalendarDays className="card-label-icon" />
                오늘 일정
              </div>
              <div className="dday-list">
                {todayEvents.map((e) => (
                  <div
                    key={e.id}
                    className="next-event-content clickable"
                    {...pressable(() => navigate(`/calendar?date=${format(today, 'yyyy-MM-dd')}`))}
                  >
                    <div className="event-type-dot" style={{ background: eventTypeColor(e) }} />
                    <div className="next-event-info">
                      <div className="next-event-title">{e.title}</div>
                      {e.extendedProps?.description && (
                        <div className="next-event-desc">{e.extendedProps.description}</div>
                      )}
                    </div>
                    <span className="card-arrow">›</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 다음 일정 */}
          {nextEvent && (
            <div
              className="home-card home-next-event"
              {...pressable(() => navigate(`/calendar?date=${nextEvent.start.split('T')[0]}`))}
            >
              <div className="card-label">
                <HiCalendarDays className="card-label-icon" />
                다음 일정
              </div>
              <div className="next-event-content">
                <div className="event-type-dot" style={{ background: eventTypeColor(nextEvent) }} />
                <div className="next-event-info">
                  <div className="next-event-title">{nextEvent.title}</div>
                  <div className="next-event-date">{formatEventDate(nextEvent.start)}</div>
                </div>
                <span className="card-arrow">›</span>
              </div>
            </div>
          )}

          {/* 디데이 */}
          {/* 오늘 탭이 통째로 비면(여행·오늘 일정·다음 일정·디데이 없음 + 첫 걸음 카드 꺼짐) 빈 상태 카드 */}
          {!isLoading && !showFirstSteps && !relevantTrip && todayEvents.length === 0 && !nextEvent && ddayEvents.length === 0 && (
            <TodayEmptyCard />
          )}

          {ddayEvents.length > 0 && (
            <div className="home-card home-dday-section">
              <div className="card-label">
                <HiSparkles className="card-label-icon" />
                디데이
              </div>
              <div className="dday-list">
                {ddayEvents.slice(0, 3).map((e) => {
                  const daysLeft = differenceInCalendarDays(parseISO(e.start), today);
                  return (
                    <div
                      key={e.id}
                      className="trip-section-row clickable"
                      {...pressable(() => navigate(`/calendar?date=${e.start.split('T')[0]}`))}
                    >
                      <div className="trip-section-info">
                        <div className="trip-section-title">{e.title}</div>
                        <div className="trip-section-sub">{formatEventDate(e.start)}</div>
                      </div>
                      <span className="trip-section-badge upcoming">
                        {daysLeft > 0 ? `D-${daysLeft}` : '오늘'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Motion.div>
        )}

        {activeTab === 'story' && (
        <Motion.div
          key="story"
          className="home-tab-content"
          custom={tabDirection}
          variants={tabPaneVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {/* 연말 랩업 */}
          {showWrapUpCard && (
            <div className="home-card home-recap-card wrapup" {...pressable(() => navigate(`/recap/${wrapUpYear}`))}>
              <span className="home-recap-month" aria-hidden="true">{wrapUpYear}</span>
              <span className="home-recap-tx">
                <b>{wrapUpYear}년 우리의 다이어리가 완성됐어요</b>
                <span>열두 달을 한 장씩 넘겨 봐요</span>
              </span>
              <span className="card-arrow">›</span>
            </div>
          )}

          {/* 월간 요약 */}
          {showRecapCard && (
            <div className="home-card home-recap-card" {...pressable(() => navigate(`/recap/${recapMonth}`))}>
              <span className="home-recap-month" aria-hidden="true">{Number(recapMonth.slice(5))}월</span>
              <span className="home-recap-tx">
                <b>{Number(recapMonth.slice(5))}월의 우리, 요약이 도착했어요</b>
                <span>한 달 동안 함께한 날을 모아봤어요</span>
              </span>
              <span className="card-arrow">›</span>
            </div>
          )}

          {/* 그날의 우리 (1~3년 전 오늘) */}
          {yearAgoEvents.length > 0 && (
            <div className="home-card home-year-ago">
              <div className="card-label">
                <HiPhoto className="card-label-icon" />
                그날의 우리
              </div>
              {yearAgoEvents.map((e, i) => (
                <div
                  key={i}
                  className="year-ago-item clickable"
                  {...pressable(() => navigate(`/calendar?date=${e.start.split('T')[0]}`))}
                >
                  <div className="event-type-dot" style={{ background: eventTypeColor(e) }} />
                  <div className="year-ago-info">
                    <div className="year-ago-title">{e.title}</div>
                    <div className="year-ago-date">{formatYearAgoDate(e.start)}</div>
                  </div>
                  <span className="year-ago-badge">{e.yearsAgo}년 전</span>
                </div>
              ))}
            </div>
          )}

          {/* 우리 지도 */}
          {tripDocs.length > 0 && <MapEntryCard trips={tripDocs} variant="home" className="home-map-card" />}

          {/* 봉인 편지함 바로가기 */}
          <Link to="/letters" className="home-card home-memory-link">
            <div className="card-label">
              <HiLockClosed className="card-label-icon" />
              봉인 편지함
            </div>
            {lockedForMe.length > 0 ? (
              <div className="trip-section-row">
                <div className="trip-section-info">
                  <div className="trip-section-title">
                    봉인된 편지 <span className="sealed-accent-text">{lockedForMe.length}</span>통
                  </div>
                  <div className="trip-section-sub">
                    {nextUnlockMsg ? (
                      <>
                        가장 빠른 편지{' '}
                        <span className="sealed-accent-text">
                          {format(nextUnlockMsg.unlockAt.toDate(), 'M월 d일 (E) HH:mm', { locale: ko })}
                        </span>{' '}
                        공개
                      </>
                    ) : (
                      '작성자가 직접 공개할 때까지 봉인'
                    )}
                  </div>
                </div>
                {nextUnlockMsg && (
                  <span className="trip-section-badge sealed">
                    {nextUnlockDays > 0 ? `D-${nextUnlockDays}` : '오늘'}
                  </span>
                )}
              </div>
            ) : (
              <div className="memory-link-content">
                <span className="memory-link-text">
                  {sealedMessages.length > 0 ? `${sealedMessages.length}통의 편지` : '파트너에게 편지를 남겨보세요'}
                </span>
                <span className="card-arrow">›</span>
              </div>
            )}
          </Link>

          {/* 같이 정해요(일상 결정) */}
          <DecisionHomeCard />

          {/* 하고 싶은 것(버킷) + 돌림판 */}
          {bucketStats.total > 0 && (
            <div className="home-bucket-section">
              <div className="home-card home-bucket-preview" {...pressable(() => navigate('/bucket', { replace: true }))}>
                <div className="card-label">
                  <HiCheckCircle className="card-label-icon" />
                  하고 싶은 것
                </div>
                <div className="bucket-preview-pick">{bucketStats.pick ? bucketStats.pick.title : '새로 담아 볼까요?'}</div>
                <span className="bucket-preview-stat">
                  {bucketStats.active}개 담김{bucketStats.achieved > 0 ? ` · 이룬 것 ${bucketStats.achieved}` : ''}
                </span>
              </div>
              <div className="home-card home-wheel-button" {...pressable(() => navigate('/?modal=wheel', { state: { modal: true } }))}>
                <div className="card-label">
                  <span className="wheel-icon">🎡</span>
                  돌림판
                </div>
                <div className="wheel-button-hint">
                  뭐 할까? 골라줘
                </div>
              </div>
            </div>
          )}
        </Motion.div>
        )}
      </AnimatePresence>

      {/* 돌림판 모달 */}
      <WheelModal
        isOpen={isWheelModalOpen}
        onClose={() => {
          // location.key === 'default'면 이 세션에서 첫 진입(딥링크/새로고침)이라
          // navigate(-1)이 앱 밖으로 나갈 수 있어 대신 홈으로 보냄.
          if (location.key === 'default') {
            navigate('/', { replace: true });
          } else {
            navigate(-1);
          }
        }}
        bucketList={bucketList}
        customCategories={customCategories}
        onPlan={(id) => navigate(`/bucket?modal=plan&id=${id}`, { replace: true, state: { modal: true } })}
        onDone={(id) => navigate(`/bucket?modal=done&id=${id}`, { replace: true, state: { modal: true } })}
      />
    </div>
  );
};

export default Home;
