import { describe, expect, it } from 'vitest';
import { getPackingList } from './packingList';

describe('getPackingList', () => {
  it('일본이면 입국 등록 항목이 추가됨', () => {
    expect(getPackingList('JPY')[0].title).toBe('Visit Japan Web 등록');
    expect(getPackingList('USD').some((i) => /Japan/.test(i.title))).toBe(false);
  });
  it('이미 있는 항목은 띄어쓰기가 달라도 표시', () => {
    const list = getPackingList('USD', [{ title: '여행자보험' }]);
    expect(list.filter((i) => i.exists).map((i) => i.title)).toEqual(['여행자 보험']);
  });
  it('이름이 겹치지 않음', () => {
    const titles = getPackingList('JPY').map((i) => i.title);
    expect(new Set(titles).size).toBe(titles.length);
  });
});
