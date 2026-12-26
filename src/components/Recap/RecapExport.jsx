// src/components/Recap/RecapExport.jsx
// 이미지로 저장할 장 — 저장하는 동안만 화면 밖(.rc-export-stage)에 그림. 무대의 자식 하나가 이미지 한 장(data-name은 파일 이름).
// (캡처 대상 자체에 화면 밖 위치를 주면 복제본에도 그 위치가 따라가 빈 이미지가 나옴)
import React, { forwardRef } from 'react';
import { SharePaper } from './wrap/WrapShared';

const NAMES = {
  cover: '표지', ratio: '함께와 각자', calendar: '달력', streak: '연속으로 만난 주', week: '가장 붙어 지낸 주', weekday: '많이 만난 요일', words: '자주 나온 말',
  solo: '각자 바빴던 달', scenes: '달마다 한 장면', trips: '여행', bestTrip: '좋았던 여행', map: '새로 칠한 곳', buckets: '이룬 버킷', anniversaries: '기념일',
  compare: '비교', type: '커플 유형', moments: '기억에 남을 순간', next: '다음 달',
};

const RecapExport = forwardRef(({ wanted, cards, summary }, ref) => {
  const scenes = cards.filter(c => !c.noShot && (wanted === 'all' || wanted === c.key));
  return (
    <div className="rc-export-stage" aria-hidden="true" ref={ref}>
      {scenes.map(c => (
        <div key={c.key} className={`rc-screen rc-shot tone-${c.tone}`} data-name={NAMES[c.key] || c.key}>
          <div className="rc-card">{c.node}</div>
          <span className="rc-shot-foot">우리두리</span>
        </div>
      ))}
      {(wanted === 'all' || wanted === 'summary') && (
        <div className="rc-export" data-name="한 장 요약">
          <SharePaper summary={summary} />
          <span className="rc-export-foot">우리두리</span>
        </div>
      )}
    </div>
  );
});

RecapExport.displayName = 'RecapExport';
export default RecapExport;
