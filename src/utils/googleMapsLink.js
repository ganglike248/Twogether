// src/utils/googleMapsLink.js
// 구글 지도 링크는 페이지에 장소 정보가 없어 제목 'Google Maps' + 공통 지도 그림만 옴 → 그대로 채우지 않고,
// 주소(…/maps/place/이름/…)에 들어 있는 장소 이름만 살림. 이름도 없으면 실패로 처리(호출부가 "가져오지 못했어요" 안내).
const GOOGLE_MAPS_RE = /^https?:\/\/((www|maps)\.)?google\.[a-z.]+\/maps|^https?:\/\/maps\.(google\.[a-z.]+|app\.goo\.gl)/i;

export const googleMapsPlaceName = (url) => {
  const match = String(url || '').match(/\/maps\/place\/([^/?#@]+)/i);
  if (!match) return '';
  try {
    return decodeURIComponent(match[1].replace(/\+/g, ' ')).trim();
  } catch {
    return '';
  }
};

export const fixGoogleMapsPreview = (preview) => {
  if (!GOOGLE_MAPS_RE.test(preview?.finalUrl || '')) return preview;
  const name = googleMapsPlaceName(preview.finalUrl);
  if (!name) throw new Error('google maps: no place name');
  return { ...preview, title: name, address: name, description: '', imageUrl: '' };
};
