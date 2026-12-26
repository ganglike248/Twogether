// src/services/recap/coupleType.js
// 연말 랩업 '우리 커플 유형' — 유형마다 기준이 있고, 기준을 가장 크게 넘긴 유형 하나를 고름(순수 함수).
// 하나도 못 넘기면 '소소한 하루 커플'. 새 유형은 COUPLE_TYPES에 한 줄 + 아이콘(components/Recap/wrap/TypeIcon.jsx).
//
// metrics: { streakWeeks, activePct, activeDays, tripDays, newPlaces, planAhead(null 가능), weekendPct, events, buckets, topWord, topWordCount, soloPct }

const MIN_EVENTS_FOR_PATTERN = 10; // 주말·평일 성향은 일정이 너무 적으면 우연이라 안 봄
const MAX_SCORE = 2.5; // 한 항목이 유독 커도 다른 유형을 다 덮지 않게

export const COUPLE_TYPES = [
  { key: 'steady', name: '한결같은 커플', line: '바빠도 한 주를 그냥 넘기지 않는 둘이에요', score: m => m.streakWeeks / 20,
    fact: m => ({ big: `${m.streakWeeks}주`, small: '연속으로' }) },
  { key: 'daily', name: '매일이 데이트 커플', line: '안 만난 날을 세는 게 더 빨라요', score: m => m.activePct / 45,
    fact: m => ({ big: `${m.activeDays}일`, small: '함께한 날' }) },
  { key: 'suitcase', name: '여행 가방 커플', line: '틈만 나면 짐을 싸는 둘이에요', score: m => m.tripDays / 20,
    fact: m => ({ big: `${m.tripDays}일`, small: '여행한 날' }) },
  { key: 'explorer', name: '지도 탐험가 커플', line: '가 본 곳보다 안 가 본 곳이 궁금해요', score: m => m.newPlaces / 5,
    fact: m => ({ big: `${m.newPlaces}곳`, small: '새로 간 곳' }) },
  { key: 'planner', name: '미리미리 계획파 커플', line: '만나기 전부터 이미 설레는 둘이에요', score: m => (m.planAhead == null ? 0 : m.planAhead / 10),
    fact: m => (m.planAhead > 2 ? { big: `${m.planAhead}일 전`, small: '미리 약속' } : null) },
  { key: 'spark', name: '오늘 볼래? 번개 커플', line: '보고 싶으면 바로 만나야 하는 둘이에요', score: m => (m.planAhead == null || m.planAhead > 2 ? 0 : 3 / (m.planAhead + 1)),
    fact: m => (m.planAhead != null && m.planAhead <= 2 ? { big: m.planAhead === 0 ? '당일' : `${m.planAhead}일 전`, small: '번개 약속' } : null) },
  { key: 'weekend', name: '주말만 기다려 커플', line: '금요일 저녁부터 진짜 시작이에요', score: m => (m.events < MIN_EVENTS_FOR_PATTERN ? 0 : m.weekendPct / 60),
    fact: m => (m.weekendPct >= 60 ? { big: `${m.weekendPct}%`, small: '주말에 만남' } : null) },
  { key: 'weekday', name: '퇴근길 데이트 커플', line: '지친 평일도 만나면 충전되는 둘이에요', score: m => (m.events < MIN_EVENTS_FOR_PATTERN ? 0 : (100 - m.weekendPct) / 75),
    fact: m => (m.events && m.weekendPct <= 40 ? { big: `${100 - m.weekendPct}%`, small: '평일에 만남' } : null) },
  { key: 'bucket', name: '버킷 도장깨기 커플', line: '말만 하지 않고 진짜 해내는 둘이에요', score: m => m.buckets / 10,
    fact: m => ({ big: `${m.buckets}개`, small: '이룬 버킷' }) },
  { key: 'regular', name: '단골손님 커플', line: '좋아하는 건 몇 번이고 또 하는 둘이에요', score: m => m.topWordCount / 25,
    fact: m => (m.topWordCount ? { big: `${m.topWordCount}번`, small: m.topWord } : null) },
  { key: 'both', name: '따로 또 같이 커플', line: '각자의 하루도 아껴 주는 둘이에요', score: m => m.soloPct / 60,
    fact: m => ({ big: `${m.soloPct}%`, small: '각자 일정' }) },
];
export const DEFAULT_TYPE = { key: 'cozy', name: '소소한 하루 커플', line: '작은 하루를 차곡차곡 모으는 둘이에요' };

const rank = (metrics) => COUPLE_TYPES
  .map(t => ({ type: t, score: Math.min(MAX_SCORE, t.score(metrics) || 0) }))
  .sort((a, b) => b.score - a.score); // 같은 점수면 위에 적은 유형 먼저(sort는 안정 정렬)

export const pickCoupleType = (metrics) => {
  const best = rank(metrics)[0];
  return best.score >= 1 ? best.type : DEFAULT_TYPE;
};

/** 화면용 — 유형 + 이유 3개. 작년과 같은 유형이면 두 번째로 어울리는 유형도 같이 */
export const buildCoupleType = (metrics, prevMetrics = null) => {
  const ranked = rank(metrics);
  const type = pickCoupleType(metrics);
  const sameAsLast = !!prevMetrics && pickCoupleType(prevMetrics).key === type.key;
  const second = sameAsLast ? ranked.find(r => r.score >= 1 && r.type.key !== type.key)?.type : null;
  const facts = ranked.filter(r => r.score > 0).map(r => r.type.fact(metrics)).filter(Boolean).slice(0, 3);
  return { key: type.key, name: type.name, line: type.line, facts, secondName: second?.name || null };
};
