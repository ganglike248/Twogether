// src/services/recap/recapPhrases.js — 요약 숫자를 읽기 쉬운 말로 바꾸는 순수 함수(월간·연말 공용)
import { josa } from '../../utils/josa';

const EVERY = { 2: '이틀에 한 번', 3: '사흘에 한 번', 4: '나흘에 한 번', 5: '닷새에 한 번', 6: '엿새에 한 번', 7: '일주일에 한 번' };

/** 함께한 날 수 → '이틀에 한 번' */
export const ratePhrase = (activeDays, elapsed) => {
  if (!activeDays) return '';
  const every = Math.round(elapsed / activeDays);
  if (every <= 1) return '거의 매일';
  if (EVERY[every]) return EVERY[every];
  if (every <= 12) return '열흘에 한 번';
  if (every <= 18) return '보름에 한 번';
  if (elapsed < 60) return `한 달에 ${activeDays}번`;
  return `한 달에 ${Math.max(1, Math.round(activeDays / (elapsed / 30.4)))}번`;
};

/** 합이 100이 되도록 비율 반올림(큰 나머지부터 1씩) */
export const percents = (counts) => {
  const total = counts.reduce((s, n) => s + n, 0);
  if (!total) return counts.map(() => 0);
  const raw = counts.map(n => (n / total) * 100);
  const out = raw.map(Math.floor);
  const order = raw.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0, left = 100 - out.reduce((s, n) => s + n, 0); k < left; k++) out[order[k][1]] += 1;
  return out;
};

/** 함께/각자 비율 — 각자 일정이 없으면 비교할 게 없어 null. solo: soloCounts() 결과 */
export const buildRatio = (togetherCount, solo) => {
  if (!solo.length) return null;
  const parts = [{ role: 'couple', name: '함께', count: togetherCount }, ...solo];
  const pct = percents(parts.map(p => p.count));
  return { total: parts.reduce((s, p) => s + p.count, 0), parts: parts.map((p, i) => ({ ...p, pct: pct[i] })).filter(p => p.count > 0), togetherPct: pct[0] };
};

/** '하나와 두리' */
export const coupleLabel = (names) => (names.length === 2 ? `${josa(names[0], '과', '와')} ${names[1]}` : names[0] || '우리');

export const nightsLabel = (nights) => (nights > 0 ? `${nights}박 ${nights + 1}일` : '당일');

const NTH = ['첫째', '둘째', '셋째', '넷째', '다섯째'];
export const weekLabel = (dateStr) => `${Number(dateStr.slice(5, 7))}월 ${NTH[Math.ceil(Number(dateStr.slice(8, 10)) / 7) - 1]} 주`;
