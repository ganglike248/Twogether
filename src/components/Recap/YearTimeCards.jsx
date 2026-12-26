// src/components/Recap/YearTimeCards.jsx
// 연말 랩업 앞쪽 카드 — 얼마나 자주·언제 만났는지(표지·달력·연속 주·가장 붙어 지낸 주·요일·자주 나온 말·각자 바빴던 달)
import React from 'react';
import { WrapHead } from './wrap/WrapShared';
import { coupleLabel } from '../../services/recap/recapPhrases';
import { Egg, Heart, Svg, Txt } from './wrap/WrapArt';

export const YearCoverCard = ({ cover }) => (
  <>
    <div className="wr-head cover">
      <h1 className="wr-a">{cover.year}년<br />우리는<br />{cover.activeDays > 0 ? <>{cover.activeDays}일을<br />함께했어요</> : <>각자의 하루를<br />채웠어요</>}</h1>
      <p className="wr-sub">{coupleLabel(cover.names)}의 한 해</p>
    </div>
    <div className="wr-scene wr-bleed">
      <Svg w={390} h={360}>
        <path d="M0 210Q195 165 390 210V360H0Z" fill="var(--color-primary)" />
        <path d="M196 222Q188 150 200 88" stroke="var(--wrap-ink)" strokeWidth="2.5" fill="none" />
        <Heart x={200} y={8} s={2.5} />
        <Egg x={26} y={82} s={1.6} tone="blue" /><Egg x={204} y={82} s={1.6} tone="orange" flip />
      </Svg>
    </div>
  </>
);

// 열 하나가 한 달, 칸 하나가 하루 — 종류별로 선 하나에 모아 그림(칸 365개를 따로 만들지 않게)
const CELL = { off: 'var(--wrap-empty)', on: 'var(--wrap-rose-mid)', trip: 'var(--wrap-violet-soft)' };
const cellPath = (months, kind) => months.map((days, m) => days.map((k, d) => (k === kind ? `M${(45 + m * 27.6).toFixed(1)} ${34 + d * 15}h9` : '')).join('')).join('');

export const YearCalendarCard = ({ calendar: c }) => (
  <>
    <WrapHead q="우리는 얼마나 자주 만났을까?" a={c.phrase} sub={`${c.elapsed}일 중 ${c.activeDays}일, 한 해의 ${c.pct}%예요`} />
    <Svg w={374} h={498} className="wr-heat" label={`한 해 달력, 함께한 날 ${c.activeDays}일`}>
      {Object.entries(CELL).map(([k, color]) => <path key={k} d={cellPath(c.months, k)} stroke={color} strokeWidth="11.5" strokeLinecap="round" fill="none" />)}
      {c.months.map((_, m) => <Txt key={m} x={49.5 + m * 27.6} y={15} fontSize="14" textAnchor="middle">{m + 1}</Txt>)}
      {[1, 10, 20, 30].map(d => <Txt key={d} x={28} y={39 + (d - 1) * 15} fontSize="13" textAnchor="end" fill="var(--wrap-soft-ink)">{d}</Txt>)}
    </Svg>
    <div className="wr-legend"><span><i className="on" />함께한 날</span><span><i className="trip" />여행</span></div>
  </>
);

export const YearStreakCard = ({ streak: s }) => (
  <>
    <WrapHead q="한 주도 빠짐없이 만난 기간" a={`${s.weeks}주 연속`}
      sub={s.fromMonth === s.toMonth ? `${s.fromMonth}월 내내 매주 함께했어요` : `${s.fromMonth}월부터 ${s.toMonth}월까지 매주 함께했어요`} />
    <Svg w={342} h={Math.ceil(s.cells.length / 7) * 48} className="wr-mid" label={`${s.cells.length}주 중 ${s.weeks}주 연속으로 만남`}>
      {s.cells.map((k, i) => (
        <Heart key={i} x={30 + (i % 7) * 47} y={8 + Math.floor(i / 7) * 48}
          fill={k === 'streak' ? 'var(--color-primary)' : 'none'}
          {...(k === 'on' ? { fill: 'var(--color-primary)', fillOpacity: 0.35 } : k === 'off' ? { stroke: 'var(--wrap-pink)', strokeWidth: 2, strokeOpacity: 0.7 } : {})} />
      ))}
    </Svg>
    <p className="wr-note">하트 하나가 한 주예요.{s.gap && <><br />가장 오래 쉰 건 {s.gap.label}, {s.gap.days}일이에요.</>}</p>
  </>
);

const FLAGS = ['var(--wrap-rose-mid)', 'white', 'var(--wrap-blue)', 'white', 'var(--wrap-orange)', 'white', 'var(--color-primary)'];

export const YearBestWeekCard = ({ week: w }) => (
  <>
    <WrapHead q="올해 가장 붙어 지낸 때는" a={w.label}
      sub={`${w.activeDays === 7 ? '일주일 내내 함께' : `일주일에 ${w.activeDays}일을 함께`}${w.times ? `, 평소의 ${w.times}배였어요` : '했어요'}`} />
    <div className="wr-scene wr-bleed">
      <Svg w={390} h={500} label={`함께한 요일: ${w.days.filter(d => d.on).map(d => d.day).join(', ')}`}>
        <path d="M-10 20Q195 120 400 20" stroke="var(--wrap-ink)" strokeWidth="3" fill="none" />
        {w.days.map((d, k) => {
          const x = 45 + k * 50; const u = (x + 10) / 410; const y = Math.round(20 + 200 * u * (1 - u));
          return (
            <g key={d.day} opacity={d.on ? 1 : 0.35}>
              <path d={`M${x - 22} ${y}h44v62l-22 20l-22-20z`} fill={FLAGS[k]} />
              <Txt x={x} y={y + 28} fontSize="17" textAnchor="middle">{d.day}</Txt>
              <Txt x={x} y={y + 55} fontSize="24" textAnchor="middle">{d.date}</Txt>
            </g>
          );
        })}
        <path d="M0 400Q195 360 390 400V500H0Z" fill="var(--wrap-butter-dark)" />
        <Egg x={44} y={242} s={1.35} tone="blue" /><Egg x={211} y={242} s={1.35} tone="orange" flip /><Heart x={195} y={200} s={1.3} />
      </Svg>
    </div>
  </>
);

export const YearWeekdayCard = ({ weekday: w }) => {
  const H = 300;
  return (
    <>
      <WrapHead q="우리가 가장 많이 만난 요일은" a={`${w.top}요일`}
        sub={`${w.top}요일에만 ${w.topCount}번, ${w.weekendPct >= 50 ? `주말이 ${w.weekendPct}%예요` : `그래도 평일이 ${100 - w.weekendPct}%예요`}`} />
      <Svg w={348} h={466} className="wr-mid" label={w.bars.map(b => `${b.day} ${b.n}번`).join(', ')}>
        {w.bars.map((b, k) => {
          const h = Math.max(b.n ? 40 : 8, (b.n / w.topCount) * H); const x = 3 + k * 49; const y = 430 - h;
          return (
            <g key={b.day}>
              {b.top && <><Egg x={Math.min(230, Math.max(0, x - 36))} y={y - 74} s={0.62} tone="blue" /><Egg x={Math.min(230, Math.max(0, x - 36)) + 54} y={y - 74} s={0.62} tone="orange" flip /><Heart x={Math.min(230, Math.max(0, x - 36)) + 58} y={y - 106} s={0.8} /></>}
              <rect x={x} y={y} width="42" height={h} rx={Math.min(12, h / 2)} fill={b.top ? 'var(--wrap-rose-mid)' : 'var(--wrap-pink)'} />
              {b.n > 0 && <Txt x={x + 21} y={y + 28} fontSize="20" textAnchor="middle" fill={b.top ? 'white' : undefined}>{b.n}</Txt>}
              <Txt x={x + 21} y={456} fontSize="20" textAnchor="middle">{b.day}</Txt>
            </g>
          );
        })}
      </Svg>
    </>
  );
};

export const YearWordsCard = ({ words }) => {
  const [first] = words.items;
  return (
    <>
      <WrapHead q="올해 우리 일정에 가장 자주 나온 말" a={`‘${first.word}’`} sub={`일정 제목에 ${first.n}번 적었어요`} />
      <ol className="wr-words">
        {words.items.map((w, i) => (
          <li key={w.word} className={`r${i}`} style={{ width: `${Math.max(52, 40 + (w.n / first.n) * 60)}%` }}>
            <span className="k">{i + 1}</span><b>{w.word}</b><span className="n">{w.n}번</span>
          </li>
        ))}
      </ol>
    </>
  );
};

export const YearSoloCard = ({ solo }) => {
  const [p, q] = solo.people;
  const same = q && p.topMonth === q.topMonth;
  const max = Math.max(...solo.people.flatMap(x => x.months));
  const cell = (person, m, side) => {
    if (!person) return <span className={`wr-solo-cell ${side}`} />;
    const n = person.months[m]; const top = m + 1 === person.topMonth;
    return (
      <span className={`wr-solo-cell ${side} ${person.role}${top ? ' top' : ''}`}>
        {n > 0 && <i style={{ width: `${(n / max) * 70}%` }} />}
        {top && <b>{n}개</b>}
      </span>
    );
  };
  const left = solo.people.find(x => x.role === 'boyfriend');
  const right = solo.people.find(x => x.role === 'girlfriend');
  return (
    <>
      <WrapHead q="각자 가장 바빴던 달은?" a={!q ? `${p.topMonth}월` : same ? `둘 다 ${p.topMonth}월` : `${p.topMonth}월과 ${q.topMonth}월`} sub="서로의 바쁜 날도 달력에 남아 있어요" />
      <div className="wr-solo-who">
        {left ? <span><Svg w={104} h={122}><Egg x={2} y={2} tone="blue" /></Svg>{left.name} {left.count}개</span> : <span />}
        {right ? <span>{right.name} {right.count}개<Svg w={104} h={122}><Egg x={2} y={2} tone="orange" flip /></Svg></span> : <span />}
      </div>
      <div className="wr-solo" role="img" aria-label={solo.people.map(x => `${x.name}, ${x.topMonth}월에 ${x.topCount}개로 가장 많음`).join('. ')}>
        {Array.from({ length: 12 }, (_, m) => (
          <div key={m} className="wr-solo-row">{cell(left, m, 'l')}<span className="m">{m + 1}월</span>{cell(right, m, 'r')}</div>
        ))}
      </div>
    </>
  );
};
