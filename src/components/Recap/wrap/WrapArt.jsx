// src/components/Recap/wrap/WrapArt.jsx
// 요약·랩업 그림 부품 — 앱 아이콘의 두 캐릭터와 하트(SVG 조각). 색은 index.css의 --wrap-*.
import React from 'react';

const TONES = {
  blue: ['var(--wrap-blue)', 'var(--wrap-blue-dark)'],
  orange: ['var(--wrap-orange)', 'var(--wrap-orange-dark)'],
  blueSoft: ['var(--wrap-blue-soft)', 'var(--wrap-blue-dark)'],
  orangeSoft: ['var(--wrap-orange-soft)', 'var(--wrap-orange-dark)'],
};

/** 캐릭터 하나(원래 크기 100×118) — x·y는 왼쪽 위, flip이면 왼쪽을 봄 */
export const Egg = ({ x = 0, y = 0, s = 1, tone = 'blue', flip = false }) => {
  const [base, dark] = TONES[tone];
  return (
    <g transform={`translate(${flip ? x + 100 * s : x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M30 104v14h12v-10zM60 106v12h12v-14z" fill={dark} />
      <path d="M50 0C80 0 100 38 100 70C100 98 78 110 50 110C22 110 0 98 0 70C0 38 20 0 50 0Z" fill={base} />
      <path d="M94 46C100 58 100 64 100 70C100 98 78 110 50 110C32 110 17 105 8 95C50 108 92 92 94 46Z" fill={dark} />
      <path d="M24 26C28 18 34 13 40 11" stroke="white" strokeOpacity="0.6" strokeWidth="6" strokeLinecap="round" fill="none" />
      <circle cx="50" cy="52" r="4.5" fill="var(--wrap-ink)" />
      <circle cx="80" cy="50" r="4.5" fill="var(--wrap-ink)" />
      <path d="M59 59Q66 66 72 58" stroke="var(--wrap-ink)" strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </g>
  );
};

/** 하트(원래 크기 38×34) — x는 가운데, y는 위 */
export const Heart = ({ x = 0, y = 0, s = 1, fill = 'var(--wrap-heart)', ...rest }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 7C-5-3-19-3-19 9C-19 20-7 27 0 33C7 27 19 20 19 9C19-3 5-3 0 7Z" fill={fill} {...rest} />
);

/** 손 맞댄 둘 + 하트(가로 210 기준) */
export const Duo = ({ x = 0, y = 0, s = 1, heart = 'var(--wrap-heart)' }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Egg x={0} y={32} tone="blue" />
    <Egg x={104} y={32} tone="orange" flip />
    <Heart x={102} y={0} s={0.9} fill={heart} />
  </g>
);

/** 그림 속 글자 — 글꼴·색을 속성으로 직접 줌(CSS 클래스로 주면 저장한 이미지에서 빠짐. 지도 색도 같은 이유로 속성) */
export const Txt = ({ fill = 'var(--wrap-ink)', children, ...rest }) => <text fontFamily="var(--font-display)" fill={fill} {...rest}>{children}</text>;

export const Svg = ({ w, h, label, className = '', children }) => (
  <svg viewBox={`0 0 ${w} ${h}`} className={`wr-svg ${className}`} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>{children}</svg>
);
