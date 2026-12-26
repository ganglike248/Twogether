// src/utils/josa.js — 이름·지명 뒤 조사 고르기(받침 유무). josa('제주', '이었', '였') → '제주였'
const DIGIT_BATCHIM = { 0: true, 1: true, 2: false, 3: true, 4: false, 5: false, 6: true, 7: true, 8: true, 9: false };

export const hasBatchim = (word) => {
  const ch = String(word || '').replace(/[^가-힣0-9a-zA-Z]+$/, '').slice(-1);
  if (/[0-9]/.test(ch)) return DIGIT_BATCHIM[ch];
  if (/[가-힣]/.test(ch)) return (ch.charCodeAt(0) - 0xac00) % 28 !== 0;
  return false;
};

/** 단어 + 받침에 맞는 조사 */
export const josa = (word, withBatchim, without) => `${word}${hasBatchim(word) ? withBatchim : without}`;
