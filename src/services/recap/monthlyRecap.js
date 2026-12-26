// src/services/recap/monthlyRecap.js
// 월간 요약 계산(순수 함수) — 한 장에 이야기 하나(달력·비율·지난달 비교·기억에 남을 순간·다음 달). 내용 없는 카드는 null → 건너뜀.
// "함께한" 숫자는 커플 일정 + 여행만, 이번 달을 달이 끝나기 전에 보면 오늘까지만 셈(남은 계획은 달력에 'plan'으로).
import { getSpecialDaysMap } from '../../utils/koreanHolidays';
import { getLocalDateStr } from '../../utils/dataUtils';
import { monthRange, addMonths, overlaps, eachDay, dayDiff, anniversariesInRange, isDateEvent, soloCounts } from './recapDates';
import { ratePhrase, buildRatio } from './recapPhrases';

const inRange = (s, fromStr, toStr) => s && s >= fromStr && s <= toStr;

/** 일정(함께·각자)이 1개 이상 있는 달 목록(최근 순, 아직 안 지난 계획만 있는 달은 제외) — 지난 요약 목록용 */
export const listRecapMonths = (data, today = new Date()) => {
  const todayStr = getLocalDateStr(today);
  return [...new Set(data.events.filter(e => e.startStr <= todayStr).map(e => e.startStr.slice(0, 7)))].sort().reverse();
};

/** 기간 안에서 함께한 날(커플 일정 + 여행) */
const togetherDays = (data, fromStr, toStr) => {
  const daysOf = (list) => new Set(list.filter(x => overlaps(x.startStr, x.endStr, fromStr, toStr))
    .flatMap(x => eachDay(x.startStr < fromStr ? fromStr : x.startStr, x.endStr > toStr ? toStr : x.endStr)));
  const event = daysOf(data.events.filter(isDateEvent));
  const trip = daysOf(data.trips);
  return { event, trip, all: new Set([...event, ...trip]) };
};

const buildCalendar = (data, { year, month, fromStr, toStr, cutoff, days, anniversaries }) => {
  const done = togetherDays(data, fromStr, cutoff);
  const whole = togetherDays(data, fromStr, toStr);
  const solo = { boyfriend: new Set(), girlfriend: new Set() };
  data.events.filter(e => !isDateEvent(e) && overlaps(e.startStr, e.endStr, fromStr, cutoff)).forEach(e =>
    eachDay(e.startStr < fromStr ? fromStr : e.startStr, e.endStr > cutoff ? cutoff : e.endStr).forEach(d => solo[e.eventType].add(d)));
  const annDays = new Set(anniversaries.map(a => a.dateStr));
  const elapsed = dayDiff(fromStr, cutoff) + 1;
  const kindOf = (s) => {
    if (annDays.has(s)) return 'ann';
    if (done.trip.has(s)) return 'trip';
    if (done.event.has(s)) return 'on';
    if (whole.all.has(s)) return 'plan';
    if (solo.boyfriend.has(s) && solo.girlfriend.has(s)) return 'both';
    if (solo.boyfriend.has(s)) return 'bf';
    return solo.girlfriend.has(s) ? 'gf' : '';
  };
  const cells = Array.from({ length: days }, (_, i) => ({ day: i + 1, kind: kindOf(`${fromStr.slice(0, 8)}${String(i + 1).padStart(2, '0')}`) }));
  return { year, month, elapsed, activeDays: done.all.size, phrase: ratePhrase(done.all.size, elapsed), firstWeekday: new Date(`${fromStr}T00:00:00`).getDay(), cells, kinds: [...new Set(cells.map(c => c.kind))] };
};

const buildMoments = ({ events, trips, anniversaries, bucketsDone, yearAgo }) => {
  const nightsOf = (x) => dayDiff(x.startStr, x.endStr);
  const longestEvent = events.filter(e => nightsOf(e) >= 1).sort((a, b) => nightsOf(b) - nightsOf(a))[0];
  const items = [
    ...trips.map(t => ({ kind: 'trip', title: t.title || t.destination, startStr: t.startStr, endStr: t.endStr })),
    ...anniversaries.map(a => ({ kind: 'ann', title: a.label.endsWith('일') ? `함께한 지 ${a.label}` : a.label, startStr: a.dateStr, endStr: a.dateStr })),
    ...(longestEvent ? [{ kind: 'event', title: longestEvent.title, startStr: longestEvent.startStr, endStr: longestEvent.endStr }] : []),
    ...[...new Map(bucketsDone.map(b => [b.title, b])).values()].slice(0, 2).map(b => ({ kind: 'bucket', title: b.title, startStr: b.completedStr, endStr: b.completedStr })),
    ...(yearAgo ? [{ kind: 'yearAgo', title: yearAgo.title, startStr: yearAgo.startStr, endStr: yearAgo.startStr }] : []),
  ].filter(i => i.title);
  // 1년 전 기록만 있으면 '이번 달의 순간'이 아니라 장을 만들지 않음
  return items.some(i => i.kind !== 'yearAgo') ? { top: items[0], items: items.slice(1, 6) } : null;
};

const buildNext = (data, { year, month, coupleDoc, today }) => {
  const nx = addMonths(year, month, 1);
  const { fromStr, toStr } = monthRange(nx.year, nx.month);
  const todayStr = getLocalDateStr(today);
  const coupleDays = [];
  getSpecialDaysMap([nx.year]).forEach((list, dateStr) => {
    if (inRange(dateStr, fromStr, toStr)) list.filter(x => x.type === 'couple').forEach(x => coupleDays.push({ dateStr, label: x.name, kind: '이벤트데이' }));
  });
  const nextTrips = data.trips.filter(t => inRange(t.startStr, fromStr, toStr)).map(t => ({ dateStr: t.startStr, endStr: t.endStr, label: t.title || t.destination, kind: '여행' }));
  const events = data.events.filter(e => isDateEvent(e) && inRange(e.startStr, fromStr, toStr)).sort((a, b) => a.startStr.localeCompare(b.startStr));
  const busy = togetherDays(data, fromStr, toStr).all;
  // 비어 있는 주말(토·일 모두 약속 없음 — 일요일이 다음 달로 넘어가면 토요일만 봄)
  const emptyWeekends = eachDay(fromStr, toStr).filter(d => {
    const date = new Date(`${d}T00:00:00`);
    if (date.getDay() !== 6 || busy.has(d)) return false;
    date.setDate(date.getDate() + 1);
    return !busy.has(getLocalDateStr(date));
  }).length;
  const upcoming = [
    ...anniversariesInRange(coupleDoc?.anniversaryDate, fromStr, toStr).map(a => ({ ...a, kind: '기념일' })),
    ...coupleDays, ...nextTrips,
    ...events.slice(0, 2).map(e => ({ dateStr: e.startStr, label: e.title, kind: '데이트' })),
  ].sort((a, b) => a.dateStr.localeCompare(b.dateStr)).slice(0, 4).map(u => ({ ...u, dday: dayDiff(todayStr, u.dateStr) }));
  return { year: nx.year, month: nx.month, upcoming, eventCount: events.length, emptyWeekends };
};

export const buildMonthlyRecap = (data, { year, month, coupleDoc, nameOf, today = new Date() }) => {
  const { fromStr, toStr, days } = monthRange(year, month);
  const todayStr = getLocalDateStr(today);
  const cutoff = toStr < todayStr ? toStr : todayStr;
  // 각자 일정만 있던 달도 요약은 만듦(함께한 일정 0으로 보여 줌)
  const shared = data.events.filter(e => cutoff >= fromStr && overlaps(e.startStr, e.endStr, fromStr, cutoff));
  if (shared.length === 0) return null;
  const events = shared.filter(isDateEvent);
  const trips = data.trips.filter(t => overlaps(t.startStr, t.endStr, fromStr, cutoff));
  const members = coupleDoc?.members || [];
  const bucketsDone = data.buckets.filter(b => b.completed && inRange(b.completedStr, fromStr, cutoff));
  const calendar = buildCalendar(data, { year, month, fromStr, toStr, cutoff, days, anniversaries: anniversariesInRange(coupleDoc?.anniversaryDate, fromStr, toStr) });

  // 지난달은 이번 달과 같은 날짜까지만 비교(달이 끝나기 전에 봐도 공평하게)
  const prev = addMonths(year, month, -1);
  const pr = monthRange(prev.year, prev.month);
  const prevTo = cutoff === toStr ? pr.toStr : `${pr.fromStr.slice(0, 8)}${String(Math.min(calendar.elapsed, pr.days)).padStart(2, '0')}`;
  const prevDays = togetherDays(data, pr.fromStr, prevTo).all.size;
  const compare = prevDays && calendar.activeDays ? {
    prevMonth: prev.month, month, prevDays, days: calendar.activeDays, diff: calendar.activeDays - prevDays,
    rows: [
      { label: '함께한 일정', value: `${events.length}개` },
      trips.length ? { label: '여행', value: `${trips.length}번` } : { label: '이룬 버킷', value: `${bucketsDone.length}개` },
    ],
  } : null;

  const lastYear = monthRange(year - 1, month);
  const yearAgo = data.events.filter(e => isDateEvent(e) && inRange(e.startStr, lastYear.fromStr, lastYear.toStr)).sort((a, b) => a.startStr.localeCompare(b.startStr))[0] || null;
  const moments = buildMoments({ events, trips, anniversaries: anniversariesInRange(coupleDoc?.anniversaryDate, fromStr, cutoff), bucketsDone, yearAgo });
  const names = members.map(nameOf).filter(Boolean);

  return {
    year, month, calendar,
    ratio: buildRatio(events.length, soloCounts(shared, members, nameOf)),
    compare,
    moments,
    next: buildNext(data, { year, month, coupleDoc, today }),
    summary: {
      title: `${year}년 ${month}월의 우리`,
      big: `${calendar.activeDays}일`,
      names,
      rows: [
        { label: '함께한 일정', value: `${events.length}개` },
        calendar.phrase && { label: '우리가 만난 간격', value: calendar.phrase },
        trips.length > 0 && { label: '함께 떠난 여행', value: trips.map(t => t.destination || t.title).filter(Boolean).slice(0, 2).join(', ') || `${trips.length}번` },
        bucketsDone.length > 0 && { label: '이룬 버킷', value: `${bucketsDone.length}개` },
        moments && { label: '기억에 남을 순간', value: moments.top.title },
      ].filter(Boolean),
    },
  };
};
