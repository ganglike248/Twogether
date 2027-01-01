// src/services/fileSave.js (텍스트 saveTextFile · 이미지 saveImageFiles)
// 텍스트 파일(백업 JSON, 기록 HTML) 저장 — 웹은 브라우저 다운로드, 네이티브 앱은 캐시 폴더에 쓴 뒤 공유 창.
// Capacitor 웹뷰는 <a download>/Blob 다운로드를 처리하지 못해서(아무 반응 없음) 네이티브는 반드시 이 경로로.
// 공유 창에서 "파일에 저장"(iOS)·"내 파일/드라이브"(안드로이드)나 메신저 보내기를 고를 수 있음.
// 안드로이드 공유는 AndroidManifest의 FileProvider + res/xml/file_paths.xml의 cache-path가 필요(이미 있음).
import { Capacitor } from '@capacitor/core';

const downloadInBrowser = (content, fileName, mimeType) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // 클릭 직후 바로 revoke하면 일부 브라우저(Safari)에서 다운로드가 시작되기 전에 URL이 사라짐
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

/**
 * @returns {Promise<{ saved: boolean, cancelled?: boolean }>} 공유 창에서 사용자가 취소하면 cancelled
 */
export const saveTextFile = async ({ fileName, content, mimeType = 'text/plain' }) => {
  if (!Capacitor.isNativePlatform()) {
    downloadInBrowser(content, fileName, `${mimeType};charset=utf-8`);
    return { saved: true };
  }

  // 웹 번들에서는 쓰지 않으니 필요할 때만 불러옴
  const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@capacitor/share'),
  ]);
  const { uri } = await Filesystem.writeFile({
    path: fileName,
    data: content,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });
  try {
    await Share.share({ title: fileName, files: [uri] });
    return { saved: true };
  } catch (error) {
    // 공유 창을 그냥 닫으면 플러그인이 "Share canceled"로 reject함 — 오류가 아니라 취소
    if (/cancel/i.test(error?.message || '')) return { saved: false, cancelled: true };
    throw error;
  }
};

const isCancel = (error) => error?.name === 'AbortError' || /cancel/i.test(error?.message || '');

/**
 * 이미지 저장(월간 요약·연말 랩업 PNG, 여행 사진 JPEG — 한 장 또는 여러 장) — 네이티브는 캐시에 쓴 뒤 공유 창(사진에 저장/메신저 보내기),
 * 모바일 웹은 Web Share(파일 공유 지원 시), 그 외는 다운로드.
 * @param {{ fileName: string, dataUrl: string }[]} images dataUrl은 'data:image/png;base64,...'
 * @param {{ title?: string, retryOnTap?: boolean }} options retryOnTap: 이미지를 만드는 사이 '누른 직후' 시간이 지나 공유가 막히면
 *   다운로드로 넘어가지 않고 needsTap을 돌려줌(여러 장은 폰 브라우저가 연속 다운로드를 막는 일이 많아, 한 번 더 눌러 공유하게)
 * @returns {Promise<{ saved: boolean, cancelled?: boolean, needsTap?: boolean }>}
 */
export const saveImageFiles = async (images, { title = images[0].fileName, retryOnTap = false } = {}) => {
  if (Capacitor.isNativePlatform()) {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share'),
    ]);
    const files = [];
    for (const { fileName, dataUrl } of images) {
      const { uri } = await Filesystem.writeFile({ path: fileName, data: dataUrl.split(',')[1], directory: Directory.Cache });
      files.push(uri);
    }
    try {
      await Share.share({ title, files });
      return { saved: true };
    } catch (error) {
      if (isCancel(error)) return { saved: false, cancelled: true };
      throw error;
    }
  }

  const toFile = ({ fileName, dataUrl }) => {
    const bytes = Uint8Array.from(atob(dataUrl.split(',')[1]), c => c.charCodeAt(0));
    return new File([bytes], fileName, { type: dataUrl.slice(5, dataUrl.indexOf(';')) || 'image/png' });
  };
  const files = images.map(toFile); // 기다림 없이 만들어 '누른 직후' 상태로 공유 창을 염
  if (navigator.canShare?.({ files })) {
    try {
      await navigator.share({ files, title });
      return { saved: true };
    } catch (error) {
      if (isCancel(error)) return { saved: false, cancelled: true };
      if (retryOnTap && error?.name === 'NotAllowedError') return { saved: false, needsTap: true };
      // 공유가 안 되면 다운로드로 대체
    }
  }
  for (const [i, file] of files.entries()) {
    if (i) await new Promise(r => setTimeout(r, 250)); // 한꺼번에 시작하면 브라우저가 일부를 버림
    downloadInBrowser(file, file.name, file.type);
  }
  return { saved: true };
};
