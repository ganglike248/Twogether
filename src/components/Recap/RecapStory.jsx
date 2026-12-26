// src/components/Recap/RecapStory.jsx
// 스토리형 카드 뷰어 — 위쪽 진행 막대, 화면 왼쪽(30%) 탭 = 이전 / 나머지 탭·다음 버튼 = 다음, ←/→ 키도 지원. 월간 요약·연말 랩업 공용.
// cards: [{ key, tone, node, noShot }] — noShot은 장면 저장 버튼이 없는 장(한 장 요약), save는 useRecapSave().
// — tone은 장마다 바탕색(Wrap.css의 .tone-*)
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MdClose, MdFileDownload } from 'react-icons/md';
import './Recap.css';
import './wrap/Wrap.css';

const RecapStory = ({ label, cards, onClose, save }) => {
  const [index, setIndex] = useState(0);
  const screenRef = useRef(null);
  const count = cards.length;
  const current = cards[index];
  const go = useCallback((delta) => setIndex(i => Math.min(count - 1, Math.max(0, i + delta))), [count]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  // 긴 장을 내려 본 뒤 넘겨도 다음 장은 맨 위부터
  useEffect(() => { screenRef.current?.scrollIntoView({ block: 'start' }); }, [index]);

  const handleTap = (e) => {
    // 카드 안 버튼·링크 클릭은 넘기기로 처리하지 않음
    if (e.target.closest('button, a, [data-no-tap]')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    go(e.clientX - rect.left < rect.width * 0.3 ? -1 : 1);
  };

  return (
    <div ref={screenRef} className={`rc-screen tone-${current.tone}`} onClick={handleTap}>
      <div className="rc-bars" aria-hidden="true">
        {cards.map((c, i) => <span key={c.key} className={i <= index ? 'on' : ''} />)}
      </div>
      <div className="rc-top">
        <span>{label}</span>
        <span className="rc-top-btns">
          {!current.noShot && (
            <button type="button" className="rc-save" onClick={() => save.saveScene(current.key)} disabled={!!save.busy} aria-label="이 장면 이미지로 저장">
              <MdFileDownload aria-hidden="true" />{save.busy === current.key ? '만드는 중…' : '저장'}
            </button>
          )}
          <button type="button" className="rc-close" onClick={onClose} aria-label="닫기"><MdClose /></button>
        </span>
      </div>
      <div className="rc-card" key={current.key} aria-live="polite">{current.node}</div>
      {index < count - 1 && <button type="button" className="rc-next" onClick={() => go(1)} aria-label={`다음 장(${index + 1}/${count})`}>다음</button>}
    </div>
  );
};

export default RecapStory;
