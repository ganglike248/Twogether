// src/components/Travel/Schedule/directions.js
// 일정 사이 길찾기 — 구글 지도 길찾기 주소(순수 함수, directions.test.js). 외화를 쓰는 여행에서만 씀(국내 길찾기는 구글이 거의 지원하지 않음).
const TRAVEL_MODE = { car: 'driving', walk: 'walking', transit: 'transit' };

const clean = (text) => (text || '').trim();
// 출발할 때의 자리: 항공·교통 일정은 도착지, 그 밖엔 위치 / 도착할 자리: 항공·교통은 출발지
const leaveFrom = (schedule) => clean(schedule?.to) || clean(schedule?.location);
const arriveAt = (schedule) => clean(schedule?.from) || clean(schedule?.location);

/** 두 일정의 장소를 모두 알 때만 주소, 아니면 null. mode: 이동 수단(없으면 대중교통) */
export const getDirectionsUrl = (fromSchedule, toSchedule, mode) => {
  const origin = leaveFrom(fromSchedule);
  const destination = arriveAt(toSchedule);
  if (!origin || !destination || origin === destination) return null;
  const params = new URLSearchParams({ api: '1', origin, destination, travelmode: TRAVEL_MODE[mode] || 'transit' });
  return `https://www.google.com/maps/dir/?${params}`;
};
