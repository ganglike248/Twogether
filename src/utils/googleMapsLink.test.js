import { describe, expect, it } from 'vitest';
import { fixGoogleMapsPreview } from './googleMapsLink';

const generic = { title: 'Google Maps', description: 'Find local businesses', imageUrl: 'https://maps.google.com/x.png', address: '' };

describe('fixGoogleMapsPreview', () => {
  it('주소에서 장소 이름만 살리고 로고·공통 문구는 버림', () => {
    expect(fixGoogleMapsPreview({ ...generic, finalUrl: 'https://www.google.com/maps/place/Tokyo+Tower/@35.6,139.7,17z' }))
      .toMatchObject({ title: 'Tokyo Tower', address: 'Tokyo Tower', description: '', imageUrl: '' });
    expect(fixGoogleMapsPreview({ ...generic, finalUrl: 'https://www.google.co.jp/maps/place/%E6%9D%B1%E4%BA%AC/data=1' }).title).toBe('東京');
  });
  it('이름이 없으면 실패, 다른 사이트는 그대로', () => {
    expect(() => fixGoogleMapsPreview({ ...generic, finalUrl: 'https://www.google.com/maps/@35.6,139.7' })).toThrow();
    const other = { title: 'A', finalUrl: 'https://m.place.naver.com/place/1/home' };
    expect(fixGoogleMapsPreview(other)).toBe(other);
  });
});
