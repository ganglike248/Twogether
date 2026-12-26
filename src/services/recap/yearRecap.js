// src/services/recap/yearRecap.js
// 연말 랩업 계산(순수 함수) — 한 장에 이야기 하나. 내용 없는 카드는 null → 화면에서 건너뜀.
// "함께한" 숫자는 커플 일정 + 여행만(남자친구·여자친구 일정은 solo로 따로). 올해를 해가 끝나기 전에 보면 오늘까지만 셈.
// 그해 일정(함께 + 각자) 5개 미만이면 랩업 자체를 만들지 않음(null).
import { getLocalDateStr } from '../../utils/dataUtils';
import { getSpecialDaysMap } from '../../utils/koreanHolidays';
import { mergeRegions, groupRegions } from '../regions/regionData';
import { dayDiff, eachDay, overlaps, anniversariesInRange, isDateEvent, soloCounts } from './recapDates';
import { ratePhrase, buildRatio, weekLabel } from './recapPhrases';
import { buildCoupleType } from './coupleType';

export const YEAR_MIN_EVENTS = 5;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const WORD_LIMIT = 7;
const STOP_WORDS = new Set(['그리고', '이랑', '하고', '우리', '같이', '함께']);

const inRange = (s, a, b) => !!s && s >= a && s <= b;
const clip = (s, e, a, b) => [s < a ? a : s, e > b ? b : e];
const weekday = (s) => new Date(`${s}T00:00:00`).getDay();
const monthOf = (s) => Number(s.slice(5, 7));
const partOfMonth = (s) => { const d = Number(s.slice(8, 10)); return d <= 10 ? '초' : d <= 20 ? '중순' : '말'; };
const weekIndex = (s, y) => Math.floor((dayDiff(`${y}-01-01`, s) + weekday(`${y}-01-01`)) / 7); // 일요일 시작 주
/** 그 주의 일요일(1월 첫 주는 작년 날짜일 수 있음) */
const weekSunday = (w, y) => { const d = new Date(`${y}-01-01T00:00:00`); d.setDate(d.getDate() + w * 7 - weekday(`${y}-01-01`)); return getLocalDateStr(d); };
const maxIndex = (arr) => arr.indexOf(Math.max(...arr));

const tokenize = (title) => title.split(/[\s,./·!?~()[\]'"“”‘’\-+&@#:;]+/).map(w => w.trim())
  .filter(w => w.length >= 2 && !/^\d/.test(w) && !STOP_WORDS.has(w));

const countWords = (events) => {
  const words = {};
  events.forEach(e => new Set(tokenize(e.title)).forEach(w => { words[w] = (words[w] || 0) + 1; }));
  return Object.entries(words).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, WORD_LIMIT).map(([word, n]) => ({ word, n }));
};

/** 연도 하나의 기본 통계(cutoff까지) — 올해·작년 비교에 같이 씀 */
const yearStats = (data, y, cutoff) => {
  const fromStr = `${y}-01-01`;
  const toStr = `${y}-12-31` < cutoff ? `${y}-12-31` : cutoff;
  const shared = data.events.filter(e => inRange(e.startStr, fromStr, toStr));
  const events = shared.filter(isDateEvent).sort((a, b) => a.startStr.localeCompare(b.startStr)); // 함께한 일정만
  const trips = data.trips.filter(t => overlaps(t.startStr, t.endStr, fromStr, toStr)).sort((a, b) => a.startStr.localeCompare(b.startStr));

  const perDay = {};
  events.forEach(e => { const [s, en] = clip(e.startStr, e.endStr, fromStr, toStr); eachDay(s, en).forEach(d => { perDay[d] = (perDay[d] || 0) + 1; }); });
  const tripDays = new Set();
  trips.forEach(t => { const [s, en] = clip(t.startStr, t.endStr, fromStr, toStr); eachDay(s, en).forEach(d => tripDays.add(d)); });
  const activeList = [...new Set([...Object.keys(perDay), ...tripDays])].sort();

  // 주 단위 — 일정이 없어도 여행 중이던 주는 함께한 주로 봄
  const lastWeek = weekIndex(`${y}-12-31`, y);
  const perWeek = Array(lastWeek + 1).fill(0);
  events.forEach(e => { perWeek[weekIndex(e.startStr, y)] += 1; });
  const weekOn = perWeek.map(n => n > 0);
  tripDays.forEach(d => { weekOn[weekIndex(d, y)] = true; });
  let streak = { len: 0, from: 0, to: -1 };
  for (let w = 0, len = 0; w <= lastWeek; w++) {
    len = weekOn[w] ? len + 1 : 0;
    if (len > streak.len) streak = { len, from: w - len + 1, to: w };
  }

  // 가장 길게 빈 기간(함께한 날 사이)
  let gap = null;
  for (let i = 1; i < activeList.length; i++) {
    const days = dayDiff(activeList[i - 1], activeList[i]) - 1;
    if (!gap || days > gap.days) gap = { days, startStr: activeList[i - 1] };
  }

  const perWeekday = Array(7).fill(0);
  events.forEach(e => { perWeekday[weekday(e.startStr)] += 1; });
  const planned = events.filter(e => e.createdAt).map(e => dayDiff(getLocalDateStr(e.createdAt), e.startStr)).filter(n => n >= 0);
  const elapsed = Math.max(1, dayDiff(fromStr, toStr) + 1);

  // 새로 간 곳 — 지도 지역 기준(그해 전에 시작한 여행에 없던 시·군·구)
  const before = groupRegions(mergeRegions(...data.trips.filter(t => t.startStr < fromStr).map(t => t.regions || [])));
  const beforeKeys = new Set(before.map(g => g.key));
  const beforeSidos = new Set(before.map(g => g.sido));
  const newPlaces = groupRegions(mergeRegions(...trips.filter(t => t.startStr >= fromStr).map(t => t.regions || [])))
    .filter(g => (g.codes.length ? !beforeKeys.has(g.key) : !beforeSidos.has(g.sido)));

  const weekend = perWeekday[0] + perWeekday[6];
  return {
    shared, events, trips, perDay, tripDays, activeDays: activeList.length, elapsed, toStr,
    perWeek, weekOn, streak, gap, perWeekday,
    weeklyAvg: events.length / (elapsed / 7),
    weekendPct: events.length ? Math.round((weekend / events.length) * 100) : 0,
    planAhead: planned.length >= 5 ? Math.round(planned.reduce((s, n) => s + n, 0) / planned.length) : null,
    bucketsDone: data.buckets.filter(b => b.completed && inRange(b.completedStr, fromStr, toStr)),
    keywords: countWords(events),
    newPlaces, beforeSidos,
  };
};

const typeMetrics = (st) => ({
  streakWeeks: st.streak.len,
  activePct: (st.activeDays / st.elapsed) * 100,
  activeDays: st.activeDays,
  tripDays: st.tripDays.size,
  newPlaces: st.newPlaces.length,
  planAhead: st.planAhead,
  weekendPct: st.weekendPct,
  events: st.events.length,
  buckets: st.bucketsDone.length,
  topWord: st.keywords[0]?.word || '',
  topWordCount: st.keywords[0]?.n || 0,
  soloPct: st.shared.length ? Math.round(((st.shared.length - st.events.length) / st.shared.length) * 100) : 0,
});

const buildCalendar = (st, year) => ({
  activeDays: st.activeDays,
  elapsed: st.elapsed,
  pct: Math.round((st.activeDays / st.elapsed) * 100),
  phrase: ratePhrase(st.activeDays, st.elapsed),
  months: Array.from({ length: 12 }, (_, i) => Array.from({ length: new Date(year, i + 1, 0).getDate() }, (_d, d) => {
    const s = `${year}-${String(i + 1).padStart(2, '0')}-${String(d + 1).padStart(2, '0')}`;
    return st.tripDays.has(s) ? 'trip' : st.perDay[s] ? 'on' : 'off';
  })),
});

const buildStreak = (st, year) => {
  if (st.streak.len < 3) return null;
  const from = weekSunday(st.streak.from, year);
  const toSat = weekSunday(st.streak.to, year);
  const fromMonth = from < `${year}-01-01` ? 1 : monthOf(from);
  return {
    weeks: st.streak.len, fromMonth, toMonth: monthOf(toSat < `${year}-01-01` ? `${year}-01-01` : toSat),
    cells: st.weekOn.map((on, w) => (w >= st.streak.from && w <= st.streak.to ? 'streak' : on ? 'on' : 'off')),
    gap: st.gap && st.gap.days >= 7 ? { days: st.gap.days, label: `${monthOf(st.gap.startStr)}월 ${partOfMonth(st.gap.startStr)}` } : null,
  };
};

const buildBestWeek = (st, year) => {
  const w = maxIndex(st.perWeek);
  const count = st.perWeek[w];
  if (count < 2) return null;
  const sunday = weekSunday(w, year);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${sunday}T00:00:00`); d.setDate(d.getDate() + i);
    const s = getLocalDateStr(d);
    return { day: WEEKDAYS[i], date: d.getDate(), on: !!st.perDay[s] || st.tripDays.has(s) };
  });
  const times = Math.round((count / st.weeklyAvg) * 10) / 10;
  return { label: weekLabel(sunday < `${year}-01-01` ? `${year}-01-01` : sunday), count, days, activeDays: days.filter(d => d.on).length, times: st.weeklyAvg >= 1 && times >= 1.5 ? times : null };
};

const buildSoloMonths = (st, members, nameOf) => {
  const people = soloCounts(st.shared, members, nameOf).map(p => {
    const months = Array(12).fill(0);
    st.shared.filter(e => e.eventType === p.role).forEach(e => { months[monthOf(e.startStr) - 1] += 1; });
    return { ...p, months, topMonth: maxIndex(months) + 1, topCount: Math.max(...months) };
  });
  return people.some(p => p.count >= 3) ? { people } : null;
};

const buildTrips = (st) => {
  if (!st.trips.length) return null;
  const list = st.trips.map(t => ({ id: t.id, title: t.destination || t.title, month: monthOf(t.startStr), nights: Math.max(0, dayDiff(t.startStr, t.endStr)) }));
  const longest = [...list].sort((a, b) => b.nights - a.nights)[0];
  // 가방 스티커는 6개까지 — 긴 여행부터 고르고 날짜순으로 보여 줌
  const shown = new Set([...list].sort((a, b) => b.nights - a.nights).slice(0, 6));
  return { count: list.length, days: st.tripDays.size, longest: longest.nights > 0 ? longest : null, stickers: list.filter(t => shown.has(t)), more: Math.max(0, list.length - 6) };
};

/** 기분 점수(최고 5 ~ 별로 1) 평균이 가장 높은 여행 — '좋았어' 이상일 때만 */
const buildBestTrip = (st) => {
  const b = st.trips.filter(t => t.moodScore >= 4).sort((x, y) => y.moodScore - x.moodScore || y.startStr.localeCompare(x.startStr))[0];
  if (!b) return null;
  return {
    title: b.destination || b.title, month: monthOf(b.startStr), nights: Math.max(0, dayDiff(b.startStr, b.endStr)),
    bothGreat: !!b.bothGreat, quote: b.quote.length > 70 ? `${b.quote.slice(0, 70)}…` : b.quote,
  };
};

const buildBuckets = (st) => {
  if (!st.bucketsDone.length) return null;
  const byTitle = new Map(); // 자주 할 것은 같은 제목이 여러 번 → 한 줄로 묶고 횟수
  st.bucketsDone.forEach(b => {
    const cur = byTitle.get(b.title) || { title: b.title, n: 0, month: 0 };
    byTitle.set(b.title, { ...cur, n: cur.n + 1, month: Math.max(cur.month, monthOf(b.completedStr)) });
  });
  const items = [...byTitle.values()].slice(0, 5);
  const waits = st.bucketsDone.filter(b => b.createdAt && !b.isRepeatRecord)
    .map(b => ({ title: b.title, days: dayDiff(getLocalDateStr(b.createdAt), b.completedStr) })).filter(w => w.days >= 7).sort((a, b) => b.days - a.days);
  return { count: st.bucketsDone.length, items, more: st.bucketsDone.length - items.reduce((s, i) => s + i.n, 0), longestWait: waits[0] || null };
};

/** 올해 함께 맞은 날 — 기념일(100일 단위·주년), 커플 디데이, 커플 일정이 있던 이벤트데이(오늘까지) */
const buildAnniversaries = (st, year, anniversaryDate) => {
  const fromStr = `${year}-01-01`;
  const eventOn = (d) => st.events.find(e => e.startStr <= d && e.endStr >= d);
  const anns = anniversariesInRange(anniversaryDate, fromStr, st.toStr)
    .map(a => ({ dateStr: a.dateStr, title: a.label.endsWith('일') ? `함께한 지 ${a.label}` : a.label, short: a.label, note: eventOn(a.dateStr)?.title || '', kind: 'ann' }));
  const ddays = st.events.filter(e => e.isDday && !anns.some(a => a.dateStr === e.startStr))
    .map(e => ({ dateStr: e.startStr, title: e.title, short: e.title, note: '디데이', kind: 'dday' }));
  const coupleDays = [];
  getSpecialDaysMap([year]).forEach((list, dateStr) => {
    const e = inRange(dateStr, fromStr, st.toStr) && eventOn(dateStr);
    if (e) list.filter(x => x.type === 'couple').forEach(x => coupleDays.push({ dateStr, title: x.name, short: x.name, note: e.title, kind: 'couple' }));
  });
  const all = [...anns, ...ddays, ...coupleDays].sort((a, b) => a.dateStr.localeCompare(b.dateStr));
  if (!all.length) return null;
  // 5줄까지 — 기념일 먼저 고르고 날짜순으로 보여 줌
  const order = { ann: 0, dday: 1, couple: 2 };
  const shown = new Set([...all].sort((a, b) => order[a.kind] - order[b.kind]).slice(0, 5));
  return { count: all.length, items: all.filter(x => shown.has(x)), more: all.length - shown.size };
};

/** 달마다 한 장면 — 여행 → 기념일 → 이룬 버킷 → 가장 긴 일정 순으로 하나. 3달 미만이면 생략 */
const buildScenes = (st, year, anniversaryDate) => {
  const anns = anniversariesInRange(anniversaryDate, `${year}-01-01`, st.toStr);
  const scenes = [];
  for (let m = 1; m <= 12; m++) {
    const has = (s) => s.startsWith(`${year}-${String(m).padStart(2, '0')}`);
    const trip = st.trips.find(t => has(t.startStr));
    const ann = anns.find(a => has(a.dateStr));
    const bucket = st.bucketsDone.find(b => has(b.completedStr));
    const [event] = st.events.filter(e => has(e.startStr)).sort((a, b) => dayDiff(b.startStr, b.endStr) - dayDiff(a.startStr, a.endStr) || a.startStr.localeCompare(b.startStr));
    if (trip) scenes.push({ month: m, title: trip.title || trip.destination, kind: 'trip' });
    else if (ann) scenes.push({ month: m, title: ann.label.endsWith('일') ? `함께한 지 ${ann.label}` : ann.label, kind: 'ann' });
    else if (bucket) scenes.push({ month: m, title: bucket.title, kind: 'bucket' });
    else if (event) scenes.push({ month: m, title: event.title, kind: 'event' });
  }
  return scenes.length >= 3 ? { items: scenes } : null;
};

export const buildYearRecap = (data, { year, coupleDoc, nameOf, today = new Date() }) => {
  const todayStr = getLocalDateStr(today);
  const st = yearStats(data, year, todayStr);
  if (st.shared.length < YEAR_MIN_EVENTS) return null;
  const members = coupleDoc?.members || [];
  const solo = soloCounts(st.shared, members, nameOf);

  // 작년은 올해와 같은 날짜까지만 비교(해가 끝나기 전에 봐도 공평하게). 작년 기록이 5개 미만이면 비교 없음
  const pv = yearStats(data, year - 1, `${year - 1}${st.toStr.slice(4).replace('-02-29', '-02-28')}`);
  const hasPrev = pv.shared.length >= YEAR_MIN_EVENTS;
  const compare = hasPrev && pv.activeDays && st.activeDays ? {
    prevYear: year - 1, prevDays: pv.activeDays, days: st.activeDays, diff: st.activeDays - pv.activeDays,
    rows: [
      { label: '여행한 날', a: pv.tripDays.size, b: st.tripDays.size, unit: '일' },
      { label: '이룬 버킷', a: pv.bucketsDone.length, b: st.bucketsDone.length, unit: '개' },
    ].filter(r => r.a || r.b),
  } : null;

  const bestWeek = st.events.length ? buildBestWeek(st, year) : null;
  const streak = buildStreak(st, year);
  const type = buildCoupleType(typeMetrics(st), hasPrev ? typeMetrics(pv) : null);
  const topWd = maxIndex(st.perWeekday);
  const names = members.map(nameOf).filter(Boolean);

  return {
    year,
    cover: { year, names, activeDays: st.activeDays },
    ratio: buildRatio(st.events.length, solo),
    calendar: st.activeDays ? buildCalendar(st, year) : null,
    streak,
    bestWeek,
    weekday: st.events.length >= YEAR_MIN_EVENTS ? {
      top: WEEKDAYS[topWd], topCount: st.perWeekday[topWd], weekendPct: st.weekendPct,
      bars: [1, 2, 3, 4, 5, 6, 0].map(i => ({ day: WEEKDAYS[i], n: st.perWeekday[i], top: i === topWd })), // 월요일부터
    } : null,
    words: st.keywords.length ? { items: st.keywords } : null,
    soloMonths: buildSoloMonths(st, members, nameOf),
    scenes: buildScenes(st, year, coupleDoc?.anniversaryDate),
    trips: buildTrips(st),
    bestTrip: buildBestTrip(st),
    map: st.newPlaces.length ? { places: st.newPlaces.map(g => ({ key: g.key, sido: g.sido, label: g.label, sidoShort: g.sidoShort })), beforeSidos: [...st.beforeSidos] } : null,
    buckets: buildBuckets(st),
    anniversaries: buildAnniversaries(st, year, coupleDoc?.anniversaryDate),
    compare,
    type,
    summary: {
      title: `${year} 우리의 한 해`,
      big: `${st.activeDays}일`,
      names,
      rows: [
        { label: '함께한 일정', value: `${st.events.length}개` },
        streak && { label: '한 주도 빠짐없이', value: `${streak.weeks}주` },
        bestWeek && { label: '가장 붙어 지낸 때', value: bestWeek.label },
        st.tripDays.size > 0 && { label: '함께 떠난 날', value: `${st.tripDays.size}일` },
        st.keywords[0] && { label: '올해의 말', value: st.keywords[0].word },
        { label: '우리 유형', value: type.name },
      ].filter(Boolean),
    },
  };
};

/** 랩업을 볼 수 있는 연도(오늘까지 일정 5개 이상, 올해는 12월부터) — 지난 요약 목록용 */
export const listRecapYears = (data, today = new Date()) => {
  const y = today.getFullYear();
  const todayStr = getLocalDateStr(today);
  const counts = {};
  data.events.filter(e => e.startStr <= todayStr).forEach(e => { const k = Number(e.startStr.slice(0, 4)); counts[k] = (counts[k] || 0) + 1; });
  return Object.keys(counts).map(Number)
    .filter(k => counts[k] >= YEAR_MIN_EVENTS && (k < y || (k === y && today.getMonth() === 11)))
    .sort((a, b) => b - a);
};
