// src/services/recap/recapImage.js
// 요약 카드를 PNG로 — html-to-image. 한글 웹폰트(주아·고운돋움)는 통째로 넣으면 수 MB라
// 카드에 실제로 쓰인 글자만 Google Fonts `text=` 서브셋으로 받아 data URL로 넣음(실패하면 시스템 폰트로 저장).
import { toPng } from 'html-to-image';

const FONT_CSS_URL = 'https://fonts.googleapis.com/css2?family=Gowun+Dodum&family=Jua&display=block&text=';

const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = reject;
  reader.readAsDataURL(blob);
});

const buildFontEmbedCss = async (text) => {
  const chars = [...new Set(`${text}0123456789%·+-–→()`.replace(/\s/g, ''))].sort().join('');
  const res = await fetch(FONT_CSS_URL + encodeURIComponent(chars));
  if (!res.ok) throw new Error(`font css ${res.status}`);
  let css = await res.text();
  const urls = [...new Set([...css.matchAll(/url\((https:[^)]+)\)/g)].map(m => m[1]))];
  for (const url of urls) {
    const fontRes = await fetch(url);
    if (!fontRes.ok) throw new Error(`font ${fontRes.status}`);
    css = css.split(url).join(await blobToDataUrl(await fontRes.blob()));
  }
  return css;
};

/** 요소들을 PNG data URL 배열로 — 글꼴은 전체 글자를 모아 한 번만 받고, 메모리를 아끼려고 한 장씩 차례로 만듦 */
export const captureRecapImages = async (nodes, onProgress) => {
  let fontEmbedCSS = '';
  try {
    fontEmbedCSS = await buildFontEmbedCss(nodes.map(n => n.textContent || '').join(''));
  } catch {
    fontEmbedCSS = ''; // 빈 문자열이면 html-to-image가 폰트를 따로 찾지 않음 → 시스템 폰트
  }
  const out = [];
  for (const node of nodes) {
    onProgress?.(out.length + 1, nodes.length);
    const backgroundColor = getComputedStyle(node).backgroundColor || 'white'; // 장마다 바탕색 그대로
    out.push(await toPng(node, { pixelRatio: 2, backgroundColor, fontEmbedCSS, cacheBust: true }));
  }
  return out;
};
