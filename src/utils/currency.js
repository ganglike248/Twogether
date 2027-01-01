// src/utils/currency.js
// 여행 비용 통화 — 금액 입력·표시와 환율(1단위당 원) 계산. 환율은 서버가 하루 한 번 받아 둔 값(exchangeRates/latest).
// unit: 환율을 보여주는 묶음(엔·동은 100단위), decimals: 적을 수 있는 소수 자리
export const CURRENCIES = [
  { code: 'KRW', label: '원 (한국)', symbol: '₩', unit: 1, decimals: 0, name: '원' },
  { code: 'JPY', label: '엔 (일본)', symbol: '¥', unit: 100, decimals: 0, name: '엔' },
  { code: 'USD', label: '달러 (미국)', symbol: '$', unit: 1, decimals: 2, name: '달러' },
  { code: 'EUR', label: '유로 (유럽)', symbol: '€', unit: 1, decimals: 2, name: '유로' },
  { code: 'CNY', label: '위안 (중국)', symbol: 'CN¥', unit: 1, decimals: 2, name: '위안' },
  { code: 'TWD', label: '대만 달러', symbol: 'NT$', unit: 1, decimals: 0, name: '대만 달러' },
  { code: 'HKD', label: '홍콩 달러', symbol: 'HK$', unit: 1, decimals: 2, name: '홍콩 달러' },
  { code: 'THB', label: '밧 (태국)', symbol: '฿', unit: 1, decimals: 2, name: '밧' },
  { code: 'VND', label: '동 (베트남)', symbol: '₫', unit: 100, decimals: 0, name: '동' },
  { code: 'SGD', label: '싱가포르 달러', symbol: 'S$', unit: 1, decimals: 2, name: '싱가포르 달러' },
  { code: 'PHP', label: '페소 (필리핀)', symbol: '₱', unit: 1, decimals: 2, name: '페소' },
  { code: 'GBP', label: '파운드 (영국)', symbol: '£', unit: 1, decimals: 2, name: '파운드' },
  { code: 'AUD', label: '호주 달러', symbol: 'A$', unit: 1, decimals: 2, name: '호주 달러' },
];
export const getCurrency = (code) => CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
export const isForeign = (code) => getCurrency(code).code !== 'KRW';

// 입력값 정리 — 숫자(통화에 따라 소수 2자리)만 남기고 천 단위 쉼표
export const formatAmountInput = (value, code = 'KRW') => {
  const { decimals } = getCurrency(code);
  const raw = String(value ?? '').replace(decimals ? /[^\d.]/g : /\D/g, '');
  const [int, ...rest] = raw.split('.');
  const head = int.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return rest.length ? `${head || '0'}.${rest.join('').slice(0, decimals)}` : head;
};
export const parseAmount = (text) => Number(String(text ?? '').replace(/,/g, '')) || 0;

export const formatMoney = (amount, code = 'KRW') => {
  const { symbol, decimals } = getCurrency(code);
  const text = Number(amount || 0).toLocaleString('ko-KR', { maximumFractionDigits: decimals });
  return isForeign(code) ? `${symbol}${text}` : `${text}원`;
};
export const formatWon = (amount) => `${Math.round(amount || 0).toLocaleString('ko-KR')}원`;

// 환율 글자: 1단위당 원 → '100엔 950원'
export const formatRate = (rate, code) => {
  const { unit, name } = getCurrency(code);
  return rate ? `${unit}${name} ${(rate * unit).toLocaleString('ko-KR', { maximumFractionDigits: 2 })}원` : '';
};
