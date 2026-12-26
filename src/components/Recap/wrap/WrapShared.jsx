// src/components/Recap/wrap/WrapShared.jsx — 월간 요약·연말 랩업이 같이 쓰는 조각(제목 묶음·비율 띠·기간 비교·저장용 한 장)
import React from 'react';
import { Egg, Heart, Duo, Svg } from './WrapArt';
import { josa } from '../../../utils/josa';
import { coupleLabel } from '../../../services/recap/recapPhrases';

// 글자 수에 맞춘 큰 글씨 크기(rem) — 긴 제목은 줄이고 줄바꿈 허용
const sizeOf = (text) => {
  const n = [...String(text)].length;
  if (n <= 4) return 5.1;
  if (n <= 6) return 4;
  if (n <= 8) return 3.5;
  if (n <= 11) return 2.8;
  return 2.1;
};

/** 짧은 질문 → 큰 답 → 한 줄 설명 */
export const WrapHead = ({ q, a, sub, children }) => (
  <div className="wr-head">
    {q && <p className="wr-q">{q}</p>}
    <h1 className="wr-a" style={{ '--fs': `${sizeOf(a)}rem`, '--fsw': `${sizeOf(a) * 4.1}vw` }}>{a}</h1>
    {sub && <p className="wr-sub">{sub}</p>}
    {children}
  </div>
);

const BAND_ART = {
  couple: <Svg w={196} h={150} className="wr-band-art duo"><Egg x={0} y={38} s={1.05} tone="blue" /><Egg x={91} y={38} s={1.05} tone="orange" flip /><Heart x={98} y={4} s={0.9} fill="white" /></Svg>,
  boyfriend: <Svg w={110} h={110} className="wr-band-art"><Egg x={5} y={8} tone="blueSoft" /></Svg>,
  girlfriend: <Svg w={110} h={110} className="wr-band-art"><Egg x={5} y={8} tone="orangeSoft" flip /></Svg>,
};

/** 함께 / 각자 — 일정 수만큼 나눈 색 띠 */
export const RatioCard = ({ ratio, period }) => (
  <>
    <WrapHead
      q={`${period} 우리 일정 ${ratio.total}개 중`}
      a={ratio.togetherPct > 0 ? `${ratio.togetherPct}%는 함께` : '모두 각자'}
      sub={ratio.togetherPct > 0 ? '나머지는 각자의 하루를 채웠어요' : '각자의 자리에서 바쁘게 지냈어요'}
    />
    <div className="wr-bands wr-bleed">
      {ratio.parts.map(p => (
        <div key={p.role} className={`wr-band ${p.role}`} style={{ flexGrow: p.pct }}>
          <span className="l">{p.role === 'couple' ? '함께' : `${p.name} 일정`}</span>
          <b>{p.count}개</b>
          <span>{p.pct}%</span>
          {BAND_ART[p.role]}
        </div>
      ))}
    </div>
  </>
);

/** 지난 기간 ↔ 이번 기간 — 함께한 날 기둥 두 개 + 작은 숫자 */
export const CompareCard = ({ q, prevLabel, label, prevDays, days, diff, unitWord, rows }) => {
  const max = Math.max(prevDays, days);
  const heightOf = (n) => `${Math.max(6.2, (n / max) * 15.5)}rem`;
  const a = diff > 0 ? `${diff}일 더` : diff === 0 ? '똑같이' : `${days}일`;
  const sub = diff > 0 ? `${josa(unitWord, '은', '는')} 더 자주 만났어요`
    : diff === 0 ? `함께한 날이 ${days}일로 딱 같아요` : `${prevLabel}엔 ${prevDays}일이었어요. 다음엔 더 자주 봐요`;
  return (
    <>
      <WrapHead q={q} a={a} sub={sub} />
      <div className="wr-cols" role="img" aria-label={`함께한 날, ${prevLabel} ${prevDays}일에서 ${label} ${days}일`}>
        <div className="wr-col prev" style={{ height: heightOf(prevDays) }}><b>{prevDays}일</b><span>{prevLabel}</span></div>
        <div className="wr-col now" style={{ height: heightOf(days) }}>
          <Svg w={204} h={150} className="wr-col-duo"><Duo /></Svg>
          <b>{days}일</b><span>{label}</span>
        </div>
      </div>
      <div className="wr-foot-band wr-bleed">
        {rows.map(r => <div key={r.label} className="wr-chip left"><span>{r.label}</span><b>{r.value}</b></div>)}
      </div>
    </>
  );
};

/** 마지막 장의 저장 버튼 — 한 장 요약 / 모든 장면. save: useRecapSave() */
export const SaveButtons = ({ save }) => (
  <div className="wr-actions">
    <button type="button" className="wr-btn" onClick={save.saveSummary} disabled={!!save.busy}>{save.busy === 'summary' ? '만드는 중…' : '한 장 요약 저장'}</button>
    <button type="button" className="wr-btn" onClick={save.saveAll} disabled={!!save.busy}>
      {save.busy === 'all' ? `만드는 중 ${save.progress}` : save.ready ? '준비됐어요, 저장' : '모든 장면 저장'}
    </button>
  </div>
);

/** 저장용 한 장 — 연말 마지막 장과 이미지 저장(RecapExport)에서 같이 씀 */
export const SharePaper = ({ summary }) => (
  <div className="wr-share">
    <div className="wr-share-top">
      <span className="t">{summary.title}</span>
      <b>{summary.big}</b>
      <span>{josa(coupleLabel(summary.names), '이', '가')} 함께한 날</span>
      <Svg w={298} h={134}><Egg x={40} y={18} s={0.98} tone="blue" /><Egg x={160} y={18} s={0.98} tone="orange" flip /><Heart x={149} y={6} s={0.9} /></Svg>
    </div>
    <div className="wr-share-rows">
      {summary.rows.map(r => <div key={r.label}><span>{r.label}</span><b>{r.value}</b></div>)}
    </div>
  </div>
);
