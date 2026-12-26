// src/components/Recap/wrap/WrapMap.jsx — 올해 새로 칠한 곳 지도(시·도 단위로 칠하고 장소 이름표). 경계는 우리 지도와 같은 자료.
import React, { useMemo } from 'react';
import sidoData from '../../Map/data/sido.json';
import { Txt } from './WrapArt';
import { labelPoint, bounds } from '../../Map/mapGeometry';

// 섬(백령도·울릉도 등) 때문에 지도가 작아지지 않게, 시·도마다 가장 큰 땅만으로 화면 범위를 잡음
const mainland = (d) => {
  const area = (ring) => { const b = bounds([ring]); return (b.x1 - b.x0) * (b.y1 - b.y0); };
  return d.split('Z').filter(r => r.startsWith('M')).reduce((a, b) => (area(b) > area(a) ? b : a));
};

const shortName = (label) => label.replace(/^(.{2,})(시|군)$/, '$1');

const WrapMap = ({ places, beforeSidos }) => {
  const entries = useMemo(() => Object.entries(sidoData.d), []);
  const box = useMemo(() => bounds(entries.map(([, d]) => mainland(d))), [entries]);
  const bySido = {};
  places.forEach(p => { (bySido[p.sido] = bySido[p.sido] || []).push(p); });
  const before = new Set(beforeSidos);
  const pad = 8;
  return (
    <svg className="wr-map" viewBox={`${box.x0 - pad} ${box.y0 - pad} ${box.x1 - box.x0 + pad * 2} ${box.y1 - box.y0 + pad * 2}`}
      role="img" aria-label={`올해 새로 칠한 곳: ${places.map(p => p.label).join(', ')}`}>
      {entries.map(([code, d]) => <path key={code} d={d} stroke="white" strokeWidth="0.8" fill={bySido[code] ? 'var(--wrap-rose-mid)' : before.has(code) ? 'var(--color-primary)' : 'var(--wrap-empty)'} />)}
      {Object.entries(bySido).map(([code, list]) => {
        const pt = labelPoint(sidoData.d[code]);
        const text = list.length === 1 ? shortName(list[0].label) : `${list[0].sidoShort} ${list.length}곳`;
        const w = [...text].length * 9 + 10;
        return <g key={code}><rect x={pt.x - w / 2} y={pt.y - 9} width={w} height="18" rx="9" fill="var(--wrap-ink)" /><Txt fill="white" x={pt.x} y={pt.y + 3.6} fontSize="10" textAnchor="middle">{text}</Txt></g>;
      })}
    </svg>
  );
};

export default WrapMap;
