// src/components/Recap/wrap/TypeIcon.jsx — 커플 유형 아이콘(60×60). key는 services/recap/coupleType.js와 같게.
import React from 'react';
import { Heart } from './WrapArt';

const line = { stroke: 'var(--wrap-ink)', strokeWidth: 3.5, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' };
const ray = { stroke: 'var(--wrap-orange-deep)', strokeWidth: 4, strokeLinecap: 'round' };

const ICONS = {
  steady: <><Heart x={16} y={16} s={0.6} /><Heart x={44} y={16} s={0.6} /><Heart x={30} y={32} s={0.6} /></>,
  daily: <><rect x="10" y="14" width="40" height="36" rx="8" fill="var(--wrap-pink)" /><path d="M10 26V22a8 8 0 0 1 8-8h24a8 8 0 0 1 8 8v4z" fill="var(--wrap-rose-mid)" /><Heart x={30} y={31} s={0.42} fill="var(--wrap-rose-mid)" /></>,
  suitcase: <><rect x="10" y="20" width="40" height="30" rx="8" fill="var(--wrap-violet)" /><path d="M23 20v-8h14v8" {...line} /></>,
  explorer: <><path d="M30 54C16 38 13 32 13 24a17 17 0 0 1 34 0c0 8-3 14-17 30z" fill="var(--wrap-rose-mid)" /><circle cx="30" cy="24" r="7" fill="white" /></>,
  planner: <><rect x="12" y="8" width="36" height="44" rx="7" fill="var(--wrap-sky)" /><path d="M20 21l3 3l6-6M34 22h7M20 37l3 3l6-6M34 38h7" {...line} /></>,
  spark: <path d="M34 6L14 34h14l-4 20l22-30H32z" fill="var(--wrap-butter-dark)" />,
  weekend: <><circle cx="30" cy="30" r="13" fill="var(--wrap-orange-deep)" /><path d="M30 6v5M30 49v5M6 30h5M49 30h5M13 13l3 3M44 44l3 3M47 13l-3 3M16 44l-3 3" {...ray} /></>,
  weekday: <><path d="M40 40A20 20 0 1 1 28 10A16 16 0 0 0 40 40z" fill="var(--wrap-blue-deep)" /><circle cx="46" cy="16" r="3" fill="var(--wrap-blue-deep)" /></>,
  bucket: <><circle cx="30" cy="30" r="21" fill="var(--wrap-mint)" /><path d="M20 31l7 7l14-15" {...line} stroke="var(--wrap-rose-mid)" strokeWidth="6" /></>,
  regular: <><path d="M12 22h30v18a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10z" fill="var(--wrap-mint)" /><path d="M42 27h4a6 6 0 0 1 0 12h-4M22 14v-5M32 14v-5" {...line} /></>,
  both: <><circle cx="22" cy="30" r="16" fill="var(--wrap-blue)" /><circle cx="38" cy="30" r="16" fill="var(--wrap-orange)" fillOpacity="0.85" /></>,
  cozy: <>{[[30, 19], [40, 27], [36, 39], [24, 39], [20, 27]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="9" fill="var(--wrap-pink)" />)}<circle cx="30" cy="30" r="7" fill="var(--wrap-butter-dark)" /></>,
};

const TypeIcon = ({ type }) => ICONS[type] || ICONS.cozy;
export default TypeIcon;
