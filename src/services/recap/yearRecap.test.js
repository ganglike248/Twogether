import { describe, it, expect } from 'vitest';
import { buildYearRecap, listRecapYears } from './yearRecap';
import { buildMonthlyRecap, listRecapMonths } from './monthlyRecap';
import { buildCoupleType, pickCoupleType } from './coupleType';
import { percents, ratePhrase, weekLabel } from './recapPhrases';
import { josa } from '../../utils/josa';

const coupleDoc = { members: ['a', 'b'], anniversaryDate: '2024-03-01' };
const nameOf = (u) => ({ a: '하나', b: '두리' })[u];
let id = 0;
const ev = (startStr, title = '카페 데이트', eventType = 'couple', endStr = startStr) => ({ id: `e${id++}`, title, eventType, startStr, endStr, createdAt: null });
const base = { trips: [], buckets: [], letters: [] };
const opts = (today) => ({ year: 2026, coupleDoc, nameOf, today: new Date(`${today}T12:00:00`) });

describe('연말 랩업', () => {
  const data = {
    ...base,
    events: [
      ev('2026-01-05'), ev('2026-01-12'), ev('2026-01-19'), ev('2026-01-26', '영화'), ev('2026-05-04'), ev('2026-05-05', '영화'),
      ev('2026-03-02', '회식', 'boyfriend'), ev('2026-03-09', '회식', 'boyfriend'), ev('2026-03-10', '운동', 'boyfriend'), ev('2026-11-02', '공부', 'girlfriend'),
      ev('2026-12-31', '연말 카페'),
    ],
    trips: [
      { id: 't0', title: '속초', destination: '속초', startStr: '2025-06-01', endStr: '2025-06-01', regions: [{ sido: '51', sgg: '51210' }], moodScore: 0, quote: '' },
      { id: 't1', title: '강원', destination: '강릉', startStr: '2026-07-03', endStr: '2026-07-05', regions: [{ sido: '51', sgg: '51150' }, { sido: '51', sgg: '51210' }], moodScore: 5, bothGreat: true, quote: '바다' },
    ],
  };
  const r = buildYearRecap(data, opts('2026-12-26'));

  it('오늘 이후 계획은 함께한 날에 안 셈', () => {
    expect(r.cover.activeDays).toBe(9); // 데이트 6일 + 여행 3일
    expect(buildYearRecap(data, opts('2027-01-02')).cover.activeDays).toBe(10);
  });
  it('함께·각자 비율은 합이 100', () => {
    expect(r.ratio.total).toBe(10);
    expect(r.ratio.parts.map(p => p.pct).reduce((a, b) => a + b)).toBe(100);
    expect(r.ratio.togetherPct).toBe(60);
  });
  it('요일·단어는 커플 일정만', () => {
    expect(r.weekday.top).toBe('월');
    expect(r.words.items.map(w => w.word)).not.toContain('회식');
    expect(r.words.items[0]).toEqual({ word: '데이트', n: 4 });
  });
  it('연속 주·각자 바빴던 달·여행·새로 간 곳', () => {
    expect(r.streak.weeks).toBe(4);
    expect(r.soloMonths.people.map(p => p.topMonth)).toEqual([3, 11]);
    expect(r.trips.days).toBe(3);
    expect(r.bestTrip).toMatchObject({ title: '강릉', bothGreat: true, nights: 2 });
    expect(r.map.places.map(p => p.label)).toEqual(['강릉시']);
  });
  it('달마다 한 장면·함께 맞은 기념일(오늘까지)', () => {
    expect(r.scenes.items.map(s => [s.month, s.kind])).toEqual([[1, 'ann'], [3, 'ann'], [5, 'ann'], [7, 'trip'], [8, 'ann'], [11, 'ann']]);
    expect(r.anniversaries.items.map(a => a.short)).toEqual(['700일', '2주년', '800일', '900일', '1000일']);
    expect(r.anniversaries.items.every(a => a.dateStr <= '2026-12-26')).toBe(true);
  });
  it('각자 일정만 있어도 만들고, 5개 미만이면 null', () => {
    const solo = { ...base, events: Array.from({ length: 5 }, (_, i) => ev(`2026-02-0${i + 1}`, '운동', 'girlfriend')) };
    const s = buildYearRecap(solo, opts('2026-12-31'));
    expect(s.cover.activeDays).toBe(0);
    expect([s.calendar, s.streak, s.bestWeek, s.weekday, s.words, s.compare]).toEqual([null, null, null, null, null, null]);
    expect(buildYearRecap({ ...solo, events: solo.events.slice(1) }, opts('2026-12-31'))).toBeNull();
  });
  it('연도 목록', () => {
    expect(listRecapYears(data, new Date('2026-12-26T12:00:00'))).toEqual([2026]);
    expect(listRecapYears(data, new Date('2026-11-26T12:00:00'))).toEqual([]);
  });
});

describe('월간 요약', () => {
  const data = { ...base, events: [ev('2026-04-03'), ev('2026-05-01'), ev('2026-05-02'), ev('2026-05-03', '운동', 'girlfriend'), ev('2026-05-20')] };
  const build = (today) => buildMonthlyRecap(data, { ...opts(today), month: 5 });
  it('달이 끝나기 전엔 오늘까지, 남은 계획은 plan', () => {
    const r = build('2026-05-10');
    expect(r.calendar.activeDays).toBe(2);
    expect(r.calendar.cells[19].kind).toBe('plan');
    expect(r.calendar.cells[2].kind).toBe('gf');
    expect(r.compare).toMatchObject({ prevDays: 1, days: 2, diff: 1 });
  });
  it('지난 달은 전체, 계획만 있는 달은 목록에 없음', () => {
    expect(build('2026-06-10').calendar.activeDays).toBe(3);
    expect(listRecapMonths(data, new Date('2026-04-30T12:00:00'))).toEqual(['2026-04']);
    expect(buildMonthlyRecap(data, { ...opts('2026-04-30'), month: 5 })).toBeNull();
  });
});

describe('커플 유형', () => {
  const m = { streakWeeks: 0, activePct: 0, activeDays: 0, tripDays: 0, newPlaces: 0, planAhead: null, weekendPct: 0, events: 0, buckets: 0, topWord: '', topWordCount: 0, soloPct: 0 };
  it('기준을 가장 크게 넘긴 유형, 없으면 기본', () => {
    expect(pickCoupleType(m).key).toBe('cozy');
    expect(pickCoupleType({ ...m, streakWeeks: 35, activePct: 51, tripDays: 21, buckets: 12 }).key).toBe('steady');
    expect(pickCoupleType({ ...m, planAhead: 0 }).key).toBe('spark');
    expect(pickCoupleType({ ...m, events: 30, weekendPct: 80 }).key).toBe('weekend');
  });
  it('작년과 같으면 두 번째 유형도', () => {
    const now = { ...m, streakWeeks: 35, buckets: 12 };
    expect(buildCoupleType(now, now).secondName).toBe('버킷 도장깨기 커플');
    expect(buildCoupleType(now, m).secondName).toBeNull();
  });
});

describe('말 바꾸기', () => {
  it('percents·ratePhrase·weekLabel·josa', () => {
    expect(percents([165, 113, 168])).toEqual([37, 25, 38]);
    expect(ratePhrase(185, 365)).toBe('이틀에 한 번');
    expect(ratePhrase(1, 31)).toBe('한 달에 1번');
    expect(weekLabel('2026-05-03')).toBe('5월 첫째 주');
    expect(josa('제주', '이었', '였')).toBe('제주였');
    expect(josa('강릉', '이었', '였')).toBe('강릉이었');
  });
});
