// src/components/Seasonal/Seasonal.jsx
// 화면에서 쓰는 두 가지: <SeasonalOverlay />(App 루트에 한 번) · <SeasonalSlot name="..." fallback={...} />
import { THEMES } from './themeRegistry';
import { useSeasonalTheme } from './useSeasonalTheme';

/** 모든 화면 위 효과(눈 등) */
export const SeasonalOverlay = () => {
  const Overlay = THEMES[useSeasonalTheme()]?.Overlay;
  return Overlay ? <Overlay /> : null;
};

/** 정해진 자리의 장식 — 테마가 없거나 그 자리를 안 쓰면 fallback(없으면 아무것도 안 그림) */
export const SeasonalSlot = ({ name, fallback = null }) => {
  const Slot = THEMES[useSeasonalTheme()]?.slots?.[name];
  return Slot ? <Slot /> : fallback;
};
