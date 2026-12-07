// src/components/Seasonal/themes/xmas/XmasDecor.jsx
// 홈 화면 크리스마스 장식 조각(모두 꾸밈용 — 화면 낭독기에는 숨김, 누르기 안 막음)
import './Xmas.css';

const BULBS = ['red', 'gold', 'green', 'pink', 'red', 'gold', 'green', 'pink', 'red', 'gold', 'green'];

// 전선이 처지는 모양: 세 번 늘어짐(viewBox 0~300)
const WIRE = 'M0 6 Q50 30 100 8 Q150 30 200 8 Q250 30 300 6';
// 전선 위 한 점의 높이(위 곡선과 같은 식)
const wireY = (x) => {
  const seg = Math.min(2, Math.floor(x / 100));
  const u = (x - seg * 100) / 100;
  const y0 = seg === 0 ? 6 : 8;
  const y1 = seg === 2 ? 6 : 8;
  return (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * 30 + u * u * y1;
};

/** 홈 맨 위 전구 줄 */
export const XmasLights = () => (
  <div className="xmas-lights" aria-hidden="true">
    <svg className="xmas-lights-wire" viewBox="0 0 300 34" preserveAspectRatio="none">
      <path d={WIRE} fill="none" vectorEffect="non-scaling-stroke" />
    </svg>
    {BULBS.map((color, i) => {
      const x = 14 + (i * (300 - 28)) / (BULBS.length - 1);
      return (
        <span
          key={i}
          className={`xmas-bulb ${color}`}
          style={{ left: `${(x / 300) * 100}%`, top: `${wireY(x)}px`, animationDelay: `${(i * 0.37) % 2.2}s` }}
        />
      );
    })}
  </div>
);

/** 카드 윗변에 쌓인 눈 */
export const SnowCap = ({ className = '' }) => (
  <svg className={`xmas-snowcap ${className}`} viewBox="0 0 200 26" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 14 C6 4 16 2 26 6 C36 0 50 0 60 5 C70 1 84 2 92 7 C104 1 118 0 128 5 C138 1 152 2 160 6 C170 1 186 2 194 7 C198 9 200 12 200 14 L200 16 C196 20 190 18 186 15 C182 22 172 22 168 15 C162 19 154 18 150 14 C146 24 134 25 130 15 C124 19 114 18 110 14 C104 20 94 19 90 14 C86 23 74 23 70 15 C64 18 56 18 52 14 C48 21 38 21 34 15 C28 19 18 19 14 14 C10 19 3 19 0 16 Z" />
  </svg>
);

/** 사진 위 테이프 자리의 호랑가시 잎 */
export const Holly = () => (
  <svg className="xmas-holly" viewBox="0 0 64 40" aria-hidden="true">
    <path className="leaf" d="M30 22 C24 14 20 16 16 9 C13 13 8 11 4 13 C7 17 4 20 6 24 C10 24 11 28 16 29 C20 26 25 28 30 22 Z" />
    <path className="leaf dark" d="M34 22 C40 14 44 16 48 9 C51 13 56 11 60 13 C57 17 60 20 58 24 C54 24 53 28 48 29 C44 26 39 28 34 22 Z" />
    <path className="vein" d="M29 22 L9 17 M35 22 L55 17" />
    <circle className="berry" cx="28" cy="25" r="5" />
    <circle className="berry" cx="37" cy="26" r="5" />
    <circle className="berry" cx="32" cy="18" r="5" />
    <circle className="shine" cx="26.5" cy="23.5" r="1.3" />
    <circle className="shine" cx="35.5" cy="24.5" r="1.3" />
    <circle className="shine" cx="30.5" cy="16.5" r="1.3" />
  </svg>
);

const Hat = ({ className }) => (
  <svg className={`xmas-hat ${className}`} viewBox="0 0 40 34" aria-hidden="true">
    <path className="cloth" d="M6 26 C8 12 18 4 30 5 C34 9 36 14 36 20 C30 14 22 18 20 26 Z" />
    <rect className="fur" x="2" y="23" width="26" height="9" rx="4.5" />
    <circle className="fur" cx="35" cy="20" r="5" />
  </svg>
);

/** 마스코트 두 캐릭터 머리 위 산타 모자(마스코트와 같은 자리에 겹침) */
export const MascotHats = () => (
  <span className="xmas-hats" aria-hidden="true">
    <Hat className="left" />
    <Hat className="right" />
  </span>
);
