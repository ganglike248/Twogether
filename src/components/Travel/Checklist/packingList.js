// src/components/Travel/Checklist/packingList.js
// 해외여행 준비물 — 체크리스트에 한 번에 넣는 목록(순수 함수, packingList.test.js). 나라마다 바뀌는 규정은 단정하지 않고 확인하라고만 적음.
const COMMON = [
  { title: '여권', description: '유효기간이 6개월 넘게 남았는지 확인해요', priority: 'high' },
  { title: '비자·입국 서류', description: '나라마다 달라요. 온라인으로 미리 신고하는 곳도 있으니 공식 안내를 확인해요', priority: 'high' },
  { title: '항공권·숙소 예약 내역', description: '일정에 내역서를 넣어 두면 인터넷 없이도 볼 수 있어요', priority: 'high' },
  { title: 'eSIM·유심·로밍', description: '현지에서 인터넷을 쓸 방법을 정해요', priority: 'medium' },
  { title: '환전·해외 결제 카드', description: '현금만 받는 곳도 있어요', priority: 'medium' },
  { title: '여행자 보험', description: '', priority: 'medium' },
  { title: '여행용 어댑터', description: '전압과 콘센트 모양을 확인해요', priority: 'medium' },
  { title: '보조배터리', description: '부치는 짐에 넣지 말고 들고 타요. 용량 제한은 항공사 안내를 확인해요', priority: 'medium' },
  { title: '상비약', description: '', priority: 'low' },
  { title: '여권 사본', description: '잃어버렸을 때를 대비해 여권과 따로 보관해요', priority: 'low' },
];
const BY_CURRENCY = {
  JPY: [{ title: 'Visit Japan Web 등록', description: '입국 심사와 세관 신고를 미리 적어 둘 수 있어요. 공식 사이트에서 확인해요', priority: 'high' }],
};

const normalize = (title) => (title || '').replace(/\s/g, '').toLowerCase();

/** [{ title, description, priority, exists }] — exists: 체크리스트에 이미 같은 이름이 있음 */
export const getPackingList = (currency, currentItems = []) => {
  const have = new Set(currentItems.map((i) => normalize(i.title)));
  return [...(BY_CURRENCY[currency] || []), ...COMMON].map((item) => ({ ...item, exists: have.has(normalize(item.title)) }));
};
