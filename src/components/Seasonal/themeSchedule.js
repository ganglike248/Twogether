// src/components/Seasonal/themeSchedule.js
// 이벤트 테마 기간표(순수 함수 — 화면 코드 없음). 새 테마는 여기에 한 줄 + themeRegistry.jsx에 등록.
// 기간은 이 기기 시각 기준, 시작일 00:00부터 끝나는 날 23:59까지. 해를 넘기는 기간(예: 12/28~1/3)도 됨.

export const THEME_SCHEDULE = [
  { id: 'xmas', name: '크리스마스', start: [12, 1], end: [12, 31] },
];

const key = ([m, d]) => m * 100 + d;

const inPeriod = (today, start, end) => {
  const s = key(start);
  const e = key(end);
  return s <= e ? today >= s && today <= e : today >= s || today <= e;
};

/** 지금 적용되는 테마(없으면 null). 겹치면 표에서 먼저 적은 것 */
export const getActiveTheme = (date = new Date()) => {
  const today = key([date.getMonth() + 1, date.getDate()]);
  return THEME_SCHEDULE.find((t) => inPeriod(today, t.start, t.end)) || null;
};

/** '12월 31일까지' */
export const themeEndLabel = (theme) => `${theme.end[0]}월 ${theme.end[1]}일까지`;
