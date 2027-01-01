import { describe, expect, it } from 'vitest';
import { getDirectionsUrl } from './directions';

const parse = (url) => Object.fromEntries(new URL(url).searchParams);

describe('getDirectionsUrl', () => {
  it('비행기는 도착 공항에서 출발, 열차는 출발역으로', () => {
    const flight = { from: '인천', to: '나리타 공항' };
    const train = { from: '나리타 공항역', to: '우에노역' };
    const hotel = { location: '도쿄 다이토구 아사쿠사' };
    expect(parse(getDirectionsUrl(flight, train, 'walk'))).toEqual({ api: '1', origin: '나리타 공항', destination: '나리타 공항역', travelmode: 'walking' });
    expect(parse(getDirectionsUrl(train, hotel))).toMatchObject({ origin: '우에노역', destination: '도쿄 다이토구 아사쿠사', travelmode: 'transit' });
  });
  it('장소를 모르거나 같은 곳이면 없음', () => {
    expect(getDirectionsUrl({ location: '' }, { location: 'A' })).toBeNull();
    expect(getDirectionsUrl({ location: 'A' }, { location: ' A ' })).toBeNull();
  });
});
