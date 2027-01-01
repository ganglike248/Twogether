// src/components/Travel/Photos/tripPhotos.js
// 여행 사진·예약 모아보기 계산(순수 함수, tripPhotos.test.js).
//  일정 사진: 일정 항목의 photos [{ id, url, path, type: 'doc'|'photo' }] — doc은 내역서(기기에 자동 저장), path가 없으면 후보에서 옮겨 온 웹 사진 주소
//  직접 추가한 사진: trips/{id}/photos 문서 { url, path, type, day(0=출발 전), memo }

export const MAX_SCHEDULE_PHOTOS = 20;
export const photosOf = (schedule, type) => (schedule?.photos || []).filter((p) => !type || p.type === type);

const byTime = (a, b) => (a.time || '99:99').localeCompare(b.time || '99:99');
const orderedSchedules = (scheduleDocs, tripDays) => (scheduleDocs || [])
  .filter((d) => d.day <= tripDays)
  .sort((a, b) => a.day - b.day)
  .flatMap((d) => [...(d.schedules || [])].sort(byTime).map((schedule) => ({ day: d.day, schedule })));

// 화면용 사진 목록 — 날짜 → 일정 시간 → 직접 추가한 사진 순
export const collectPhotos = ({ scheduleDocs, extraPhotos, tripDays }) => {
  const fromSchedules = orderedSchedules(scheduleDocs, tripDays).flatMap(({ day, schedule }) => photosOf(schedule).map((p) => ({
    ...p, key: `s:${schedule.id}:${p.id}`, day, title: schedule.title, scheduleId: schedule.id, bookingCode: schedule.bookingCode || '',
  })));
  const extras = (extraPhotos || []).map((p) => ({
    ...p, key: `p:${p.id}`, day: Math.min(p.day || 0, tripDays), title: p.memo || '직접 추가한 사진', scheduleId: null, bookingCode: '',
  }));
  return [...fromSchedules, ...extras].sort((a, b) => a.day - b.day);
};

export const groupPhotosByDay = (photos) => {
  const groups = new Map();
  photos.forEach((p) => { if (!groups.has(p.day)) groups.set(p.day, []); groups.get(p.day).push(p); });
  return [...groups.entries()].map(([day, items]) => ({ day, items }));
};

// 저장할 사진 목록 — 창을 연 뒤 상대가 추가한 사진은 지키고, 내가 뺀 것만 빠지게 서버 최신 목록(current)에 변경만 적용
export const mergePhotos = (current, before, edited) => {
  const editedIds = new Set((edited || []).map((p) => p.id));
  const removed = new Set((before || []).filter((p) => !editedIds.has(p.id)).map((p) => p.id));
  const kept = (current || []).filter((p) => !removed.has(p.id));
  const keptIds = new Set(kept.map((p) => p.id));
  return [...kept, ...(edited || []).filter((p) => !keptIds.has(p.id) && !(before || []).some((b) => b.id === p.id))];
};

export const removedPhotos = (before, edited) => {
  const ids = new Set((edited || []).map((p) => p.id));
  return (before || []).filter((p) => !ids.has(p.id));
};

// ===== 예약만 보기 =====
export const BOOKING_KINDS = [['all', '전체'], ['flight', '항공'], ['stay', '숙소'], ['transit', '교통'], ['ticket', '입장권']];
const kindOf = (category) => (['flight', 'stay', 'transit'].includes(category) ? category : 'ticket');

// 예약번호·예약한 곳·내역서가 있는 일정 + 아직 번호가 없는 항공·숙소(대개 예약이 필요해서 '예약 전'으로 알려줌)
export const collectBookings = (scheduleDocs, tripDays) => orderedSchedules(scheduleDocs, tripDays)
  .filter(({ schedule: s }) => s.bookingCode || s.bookingSite || photosOf(s, 'doc').length > 0 || s.category === 'flight' || s.category === 'stay')
  .map(({ day, schedule }) => ({
    day, schedule, kind: kindOf(schedule.category),
    pending: !schedule.bookingCode && !schedule.bookingSite && photosOf(schedule, 'doc').length === 0,
  }));

// 다음 예약 — todayOffset: 오늘이 여행 며칠째인지(Day 1이 내일이면 0, 모레면 -1), nowTime 'HH:mm'
export const findNextBooking = (bookings, todayOffset, nowTime) => {
  const next = bookings.find(({ day, schedule, pending }) => !pending && !schedule.completed
    && (day > todayOffset || (day === todayOffset && (!schedule.time || schedule.time >= nowTime))));
  if (!next) return null;
  const inDays = next.day - todayOffset;
  return { ...next, when: inDays === 0 ? '오늘' : inDays === 1 ? '내일' : `${inDays}일 뒤` };
};
