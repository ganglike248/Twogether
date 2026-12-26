// src/components/Recap/YearStoryCards.jsx
// 연말 랩업 뒤쪽 카드 — 무엇을 함께했는지(달마다 한 장면·여행·좋았던 여행·새로 칠한 곳·버킷·기념일·작년 비교·커플 유형·한 장 요약)
import React from 'react';
import { WrapHead, CompareCard, SharePaper, SaveButtons } from './wrap/WrapShared';
import { Egg, Heart, Duo, Svg } from './wrap/WrapArt';
import TypeIcon from './wrap/TypeIcon';
import WrapMap from './wrap/WrapMap';
import { nightsLabel } from '../../services/recap/recapPhrases';
import { REGION_SOURCE } from '../../services/regions/regionData';
import { josa } from '../../utils/josa';
import { formatMonthDay as md } from '../../utils/dateFormat';

const SCENE_TAG = { trip: '여행', ann: '기념일', bucket: '이룬 버킷', event: '데이트' };

export const YearScenesCard = ({ scenes }) => (
  <>
    <WrapHead q="달마다 한 장면씩 골라 보면" a={scenes.items.length === 12 ? '열두 달의 우리' : `${scenes.items.length}달의 우리`} />
    <ol className="wr-scenes">
      {scenes.items.map(s => <li key={s.month}><span className="m">{s.month}월</span><b>{s.title}</b><span className={`tag ${s.kind}`}>{SCENE_TAG[s.kind]}</span></li>)}
    </ol>
  </>
);

export const YearTripsCard = ({ trips: t }) => (
  <>
    <WrapHead q="집을 떠나 함께 보낸 날" a={`${t.days}일`}
      sub={t.longest ? `가장 긴 여행은 ${t.longest.month}월의 ${josa(t.longest.title, '이었', '였')}어요` : `올해 ${t.count}번 같이 떠났어요`} />
    <div className="wr-case">
      <span className="handle" />
      <div className="body">
        {t.stickers.map((s, i) => <span key={s.id} className={`sticker s${i}`}><b>{s.title}</b><span>{s.month}월 · {nightsLabel(s.nights)}</span></span>)}
        {t.more > 0 && <span className="more">그리고 {t.more}번 더</span>}
      </div>
    </div>
  </>
);

export const YearBestTripCard = ({ trip: t }) => (
  <>
    <WrapHead q="올해 가장 좋았던 여행" a={t.title}
      sub={`${t.month}월의 ${nightsLabel(t.nights)}${t.bothGreat ? ', 둘 다 ‘최고’라고 남겼어요' : ' 여행이었어요'}`} />
    <div className="wr-polaroid">
      <Svg w={302} h={230}>
        <rect width="302" height="230" fill="var(--wrap-sky)" />
        <circle cx="236" cy="50" r="26" fill="var(--wrap-butter)" />
        <path d="M0 145Q70 136 112 82Q150 48 190 82Q232 134 302 142V230H0Z" fill="var(--wrap-hill)" />
        <path d="M150 62Q190 74 196 116Q214 142 302 144V230H200Z" fill="var(--wrap-hill-dark)" />
        <path d="M0 158Q150 136 302 162V230H0Z" fill="var(--wrap-blue-deep)" />
        <path d="M0 188Q90 174 180 190T302 188V230H0Z" fill="var(--wrap-sand)" />
        <Duo x={76} y={102} s={0.73} />
      </Svg>
      {t.quote && <p className="quote">“{t.quote}”</p>}
      <p className="from">{t.quote ? '여행 끝 기록에서' : '여행 끝 기록에서 가장 높은 점수를 받았어요'}</p>
    </div>
  </>
);

export const YearMapCard = ({ map }) => {
  const names = map.places.map(p => p.label);
  return (
    <>
      <WrapHead q="올해 우리 지도에 새로 칠한 곳" a={`${names.length}곳`}
        sub={names.length > 4 ? `${names.slice(0, 4).join(', ')} 외 ${names.length - 4}곳` : names.join(', ')} />
      <WrapMap places={map.places} beforeSidos={map.beforeSidos} />
      <div className="wr-legend"><span><i className="new" />올해 새로</span>{map.beforeSidos.length > 0 && <span><i className="old" />전에 간 곳</span>}</div>
      <p className="wr-source">{REGION_SOURCE}</p>
    </>
  );
};

export const YearBucketsCard = ({ buckets: b }) => (
  <>
    <WrapHead q="올해 진짜 해낸 버킷리스트" a={`${b.count}개`} sub="하고 싶다던 것들을 하나씩 이뤘어요" />
    <ul className="wr-list">
      {b.items.map(i => (
        <li key={i.title}>
          <Svg w={40} h={40}><Heart x={20} y={4} s={0.95} fill="var(--wrap-rose-mid)" /><path d="M13 17l5 5l9-9" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>
          <b>{i.title}</b><span>{i.n > 1 ? `${i.n}번` : `${i.month}월`}</span>
        </li>
      ))}
    </ul>
    {b.more > 0 && <p className="wr-more">그리고 {b.more}개 더</p>}
    {b.longestWait && <p className="wr-note bottom">가장 오래 기다린 버킷<br /><b>{b.longestWait.title}, 담은 지 {b.longestWait.days}일 만에</b></p>}
  </>
);

export const YearAnniversaryCard = ({ anniversaries: n }) => (
  <>
    <WrapHead q="올해 함께 맞은 특별한 날" a={`${n.count}번`} sub="잊지 않고 챙긴 날들이에요" />
    <ul className="wr-list">
      {n.items.map(i => <li key={`${i.dateStr}${i.title}`}><span className="tag">{md(i.dateStr)}</span><b>{i.title}{i.note && <small>{i.note}</small>}</b></li>)}
    </ul>
    {n.more > 0 && <p className="wr-more">그리고 {n.more}번 더</p>}
    <Svg w={390} h={176} className="wr-ground wr-bleed">
      <path d="M0 112Q195 76 390 112V176H0Z" fill="var(--wrap-butter-dark)" />
      <Egg x={62} y={6} s={0.82} tone="blue" /><Egg x={246} y={6} s={0.82} tone="orange" flip />
      <path d="M156 100V74a10 10 0 0 1 10-10h58a10 10 0 0 1 10 10v26z" fill="white" />
      <path d="M156 78V74a10 10 0 0 1 10-10h58a10 10 0 0 1 10 10v6q-10 12-20 0q-9 12-19 0q-10 12-20 0q-10 12-19-2z" fill="var(--wrap-rose-mid)" />
      <path d="M195 64V46" stroke="var(--wrap-blue)" strokeWidth="6" strokeLinecap="round" /><Heart x={195} y={22} s={0.5} />
    </Svg>
  </>
);

export const YearCompareCard = ({ compare: c }) => (
  <CompareCard q={c.diff > 0 ? '작년의 우리보다' : '작년과 올해, 우리는'} prevLabel="작년" label="올해" unitWord="올해" prevDays={c.prevDays} days={c.days} diff={c.diff}
    rows={c.rows.map(r => ({ label: r.label, value: `${r.a}${r.unit} → ${r.b}${r.unit}` }))} />
);

const ARCH = Array.from({ length: 11 }, (_, k) => {
  const a = Math.PI + (k * Math.PI) / 10;
  return { x: Math.round(195 + 168 * Math.cos(a)), y: Math.round(172 + 150 * Math.sin(a)), fill: ['var(--wrap-heart)', 'var(--color-primary-medium)', 'white'][k % 3] };
});

export const YearTypeCard = ({ type }) => (
  <>
    <WrapHead q="기록으로 본 우리 커플 유형은" a={type.name} sub={type.line}>
      {type.secondName && <p className="wr-second">두 번째로는 ‘{type.secondName}’에 가까워요</p>}
    </WrapHead>
    <div className="wr-scene wr-bleed type">
      <Svg w={390} h={400}>
        {ARCH.map(h => <Heart key={h.x} x={h.x} y={h.y} s={0.95} fill={h.fill} />)}
        <path d="M0 304Q195 262 390 304V400H0Z" fill="var(--wrap-orange)" />
        <Egg x={52} y={112} s={1.42} tone="blue" /><Egg x={196} y={112} s={1.42} tone="orangeSoft" flip />
        <g transform="translate(159 58) scale(1.2)"><TypeIcon type={type.key} /></g>
      </Svg>
      {type.facts.length > 0 && <div className="wr-facts">{type.facts.map(f => <div key={f.small} className="wr-chip"><b>{f.big}</b><span>{f.small}</span></div>)}</div>}
    </div>
  </>
);

export const YearShareCard = ({ summary, onClose, save }) => (
  <>
    <SharePaper summary={summary} />
    <SaveButtons save={save} />
    <div className="wr-actions"><button type="button" className="wr-btn" onClick={onClose}>다 봤어요</button></div>
    <p className="wr-bye">내년에도 같이 채워요</p>
  </>
);
