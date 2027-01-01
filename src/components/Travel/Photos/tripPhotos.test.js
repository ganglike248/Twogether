import { describe, expect, it } from 'vitest';
import { collectBookings, collectPhotos, findNextBooking, groupPhotosByDay, mergePhotos, removedPhotos } from './tripPhotos';

const doc = (id) => ({ id, url: `u/${id}`, path: `p/${id}`, type: 'doc' });
const pic = (id) => ({ id, url: `u/${id}`, path: `p/${id}`, type: 'photo' });
const docs = [
  { day: 2, schedules: [{ id: 'park', title: '놀이공원', category: 'activity', time: '09:00', bookingCode: 'PK', photos: [pic('c')] }] },
  { day: 1, schedules: [
    { id: 'hotel', title: '호텔', category: 'stay', time: '15:00' },
    { id: 'air', title: '비행기', category: 'flight', time: '09:10', bookingCode: 'K7', photos: [doc('a'), doc('b')] },
    { id: 'cafe', title: '카페', category: 'cafe', time: '17:00' },
  ] },
  { day: 9, schedules: [{ id: 'out', title: '기간 밖', bookingCode: 'X', photos: [doc('z')] }] },
];

describe('사진 모으기', () => {
  const photos = collectPhotos({ scheduleDocs: docs, extraPhotos: [{ ...pic('e1'), day: 1, memo: '야경' }, { ...pic('e2'), day: 0 }], tripDays: 3 });
  it('날짜·시간 순, 일정 없는 사진도 그 날짜에, 기간 밖은 제외', () => {
    expect(photos.map((p) => p.key)).toEqual(['p:e2', 's:air:a', 's:air:b', 'p:e1', 's:park:c']);
    expect(photos[3].title).toBe('야경');
    expect(groupPhotosByDay(photos).map((g) => [g.day, g.items.length])).toEqual([[0, 1], [1, 3], [2, 1]]);
  });
});

describe('동시 수정', () => {
  it('상대가 그 사이 추가한 사진은 남고, 내가 뺀 것만 빠짐', () => {
    const before = [pic('a'), pic('b')];
    const edited = [pic('b'), pic('mine')];
    const current = [pic('a'), pic('b'), pic('partner')];
    expect(mergePhotos(current, before, edited).map((p) => p.id)).toEqual(['b', 'partner', 'mine']);
    expect(removedPhotos(before, edited).map((p) => p.id)).toEqual(['a']);
  });
  it('상대가 지운 사진을 되살리지 않음', () => {
    expect(mergePhotos([], [pic('a')], [pic('a'), pic('mine')]).map((p) => p.id)).toEqual(['mine']);
    expect(mergePhotos(undefined, undefined, undefined)).toEqual([]);
  });
});

describe('예약만 보기', () => {
  const bookings = collectBookings(docs, 3);
  it('예약 정보가 있는 일정 + 번호 없는 숙소·항공은 예약 전', () => {
    expect(bookings.map((b) => [b.schedule.id, b.kind, b.pending])).toEqual([['air', 'flight', false], ['hotel', 'stay', true], ['park', 'ticket', false]]);
  });
  it('다음 예약 — 지난 시간은 건너뜀', () => {
    expect(findNextBooking(bookings, 0, '12:00')).toMatchObject({ when: '내일', schedule: { id: 'air' } });
    expect(findNextBooking(bookings, 1, '08:00')).toMatchObject({ when: '오늘', schedule: { id: 'air' } });
    expect(findNextBooking(bookings, 1, '10:00')).toMatchObject({ when: '내일', schedule: { id: 'park' } });
    expect(findNextBooking(bookings, 3, '10:00')).toBeNull();
  });
});
