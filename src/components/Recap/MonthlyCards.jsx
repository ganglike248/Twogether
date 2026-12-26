// src/components/Recap/MonthlyCards.jsx
// 월간 요약 카드 — 연말 랩업과 같은 스타일(한 장에 이야기 하나). buildMonthlyRecap() 결과를 그림.
import React from 'react';
import { WrapHead, CompareCard, SaveButtons } from './wrap/WrapShared';
import { Duo, Svg } from './wrap/WrapArt';
import { formatMonthDay as md } from '../../utils/dateFormat';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const range = (a, b) => (!b || a === b ? md(a) : `${md(a)} – ${md(b)}`);

export const MonthCalendarCard = ({ calendar: c, solo }) => {
  const nameOf = (role) => solo.find(p => p.role === role)?.name;
  const has = (...kinds) => kinds.some(k => c.kinds.includes(k));
  return (
    <>
      <WrapHead q={c.activeDays > 0 ? `${c.month}월의 우리는` : `${c.month}월은`} a={c.activeDays > 0 ? `${c.activeDays}일을 함께` : '각자 바쁜 달'}
        sub={c.activeDays > 0 ? `${c.phrase} 만난 셈이에요` : '함께한 일정은 없었지만, 각자의 하루를 채웠어요'} />
      <div className="wr-month">
        <Svg w={204} h={150} className="wr-month-duo"><Duo /></Svg>
        <div className="wr-month-grid" role="img" aria-label={`${c.month}월 달력, 함께한 날 ${c.activeDays}일`}>
          {WEEKDAYS.map(w => <span key={w} className="w">{w}</span>)}
          {Array.from({ length: c.firstWeekday }, (_, i) => <span key={`b${i}`} />)}
          {c.cells.map(x => <span key={x.day} className={`d ${x.kind}`}>{x.day}</span>)}
        </div>
        <div className="wr-legend">
          {has('on') && <span><i className="on" />데이트</span>}
          {has('trip') && <span><i className="trip" />여행</span>}
          {has('ann') && <span><i className="ann" />기념일</span>}
          {has('bf', 'both') && nameOf('boyfriend') && <span><i className="bf" />{nameOf('boyfriend')}</span>}
          {has('gf', 'both') && nameOf('girlfriend') && <span><i className="gf" />{nameOf('girlfriend')}</span>}
          {has('plan') && <span><i className="plan" />남은 계획</span>}
        </div>
      </div>
    </>
  );
};

export const MonthCompareCard = ({ compare: c }) => (
  <CompareCard q={c.diff > 0 ? '지난달의 우리보다' : `${c.prevMonth}월과 ${c.month}월, 우리는`} prevLabel={`${c.prevMonth}월`} label={`${c.month}월`} unitWord={`${c.month}월`}
    prevDays={c.prevDays} days={c.days} diff={c.diff} rows={c.rows} />
);

const MOMENT_TAG = { trip: '여행', ann: '기념일', event: '긴 일정', bucket: '이룬 버킷', yearAgo: '1년 전' };

export const MonthMomentsCard = ({ moments, month }) => (
  <>
    <WrapHead q={`${month}월에 기억에 남을 순간`} a={moments.top.title} sub={`${range(moments.top.startStr, moments.top.endStr)} · ${MOMENT_TAG[moments.top.kind]}`} />
    {moments.items.length > 0 && (
      <ul className="wr-list">
        {moments.items.map(i => <li key={`${i.kind}${i.title}${i.startStr}`}><span className="tag">{MOMENT_TAG[i.kind]}</span><b>{i.title}</b><span>{md(i.startStr)}</span></li>)}
      </ul>
    )}
    <Svg w={390} h={190} className="wr-ground wr-bleed"><path d="M0 120Q195 82 390 120V190H0Z" fill="var(--wrap-violet-soft)" /><Duo x={104} y={8} s={0.88} /></Svg>
  </>
);

export const MonthNextCard = ({ next, onAddEvent, save }) => {
  const first = next.upcoming[0];
  return (
    <>
      <WrapHead q={`${next.month}월에 기다려지는 날`} a={first ? first.label : '아직 비어 있어요'}
        sub={first ? `${range(first.dateStr, first.endStr)} · ${first.dday > 0 ? `${first.dday}일 남았어요` : first.dday === 0 ? '오늘이에요' : first.kind}` : '같이 첫 약속을 정해 볼까요?'} />
      {next.upcoming.length > 1 && (
        <ul className="wr-list">
          {next.upcoming.slice(1).map(u => <li key={`${u.dateStr}${u.label}`}><span className="tag">{u.kind}</span><b>{u.label}</b><span>{u.dday > 0 ? `D-${u.dday}` : md(u.dateStr)}</span></li>)}
        </ul>
      )}
      {next.emptyWeekends > 0 && <p className="wr-more">비어 있는 주말이 {next.emptyWeekends}번 있어요. 같이 채워 볼까요?</p>}
      <div className="wr-actions-end">
        <SaveButtons save={save} />
        <div className="wr-actions"><button type="button" className="wr-btn fill" onClick={onAddEvent}>일정 추가하기</button></div>
      </div>
    </>
  );
};
