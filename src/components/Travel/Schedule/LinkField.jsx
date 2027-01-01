// src/components/Travel/Schedule/LinkField.jsx
// 일정 창의 링크 칸 — 링크가 있으면 [정보 불러오기](콜러블 fetchLinkPreview)로 빈 칸을 채움. 상태는 hooks/useLinkFill이 관리.
import React from 'react';

const progressText = (elapsed) => (
    elapsed < 3 ? '링크를 확인하고 있어요'
        : elapsed < 8 ? '페이지에서 정보를 읽고 있어요'
        : '조금 오래 걸리고 있어요 · 최대 20초'
);

const LinkField = ({ linkFill, filledText, error, onPaste, onFetch, onRemove }) => {
    const { url, status, fetching, elapsed, canFetch } = linkFill;
    const failed = status === 'failed';
    const note = error
        || (fetching ? progressText(elapsed) : failed ? '이 링크에서는 정보를 가져오지 못했어요. 링크는 그대로 저장돼요.' : status === 'filled' ? filledText : '');
    return (
        <>
            <div className={`smf-row ${note ? 'smf-row-open' : ''}`}>
                <label className="smf-label" htmlFor="schedule-url">링크</label>
                <input
                    id="schedule-url"
                    type="text"
                    inputMode="url"
                    className="smf-input"
                    value={url}
                    onChange={(e) => linkFill.changeUrl(e.target.value)}
                    onPaste={onPaste}
                    placeholder="링크나 공유 문구 붙여넣기"
                    aria-invalid={!!error}
                />
                {canFetch && !fetching && (
                    <button type="button" className="smf-chip-btn" onClick={onFetch}>정보 불러오기</button>
                )}
                {fetching && <button type="button" className="smf-text-btn" onClick={linkFill.cancel}>직접 적기</button>}
                {onRemove && <button type="button" className="smf-remove" onClick={onRemove} aria-label="링크 빼기">×</button>}
            </div>
            {note && <div className={`smf-note ${error || failed ? 'bad' : ''}`} role="status">{note}</div>}
        </>
    );
};

export default LinkField;
