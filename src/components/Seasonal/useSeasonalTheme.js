// src/components/Seasonal/useSeasonalTheme.js
// 이벤트 테마 켜고 끄기(이 기기에만 기억, 기본 켜짐) + 지금 보여 줄 테마
import { useSyncExternalStore } from 'react';
import { getActiveTheme } from './themeSchedule';

const KEY = 'twogether_event_theme_off';
const EVENT = 'twogether:event-theme';

const isEnabled = () => {
  try { return localStorage.getItem(KEY) !== '1'; } catch { return true; }
};

export const setSeasonalEnabled = (on) => {
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, '1');
  } catch { /* 저장 못 해도 이번 화면에는 반영 */ }
  window.dispatchEvent(new Event(EVENT));
};

const subscribe = (cb) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', cb);
  };
};

/** 설정 스위치 상태(기간과 무관) */
export const useSeasonalEnabled = () => useSyncExternalStore(subscribe, isEnabled, () => true);

/** 지금 보여 줄 테마 id(기간 안 + 켜짐), 아니면 null */
export const useSeasonalTheme = () => {
  const enabled = useSeasonalEnabled();
  return enabled ? getActiveTheme()?.id || null : null;
};
